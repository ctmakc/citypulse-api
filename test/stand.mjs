// The built server with its own database and a stand-in for the language models. Spends no quota and leaves nothing behind.
// Usage: npm run build && node test/stand.mjs [test names]   Needs docker. CASES=base.jsonl.gz loads earlier decisions (live-zones needs them).
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fakeModel } from './fake-model.mjs';
import { photos } from './photos.mjs';

// The server reads PDF files with a library that needs Node 22, the version of the image.
if (Number(process.versions.node.split('.')[0]) < 22) { console.error('Use Node 22 or newer'); process.exit(2); }
const ROOT = new URL('..', import.meta.url).pathname, id = `citypulse-stand-${process.pid}`, PORT = String(20000 + (process.pid % 20000));
const tests = process.argv.slice(2).length ? process.argv.slice(2) : ['live-files', 'live-paths', 'live-building', 'live-inspections', ...(process.env.CASES ? ['live-zones'] : [])];
const docker = (...a) => execFileSync('docker', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const port = (name, p) => docker('port', name, p).split('\n')[0].split(':').pop();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const model = await fakeModel();
let api, failed = 0;
const stop = () => { api?.kill(); model.close(); for (const n of ['db', 'redis']) try { docker('rm', '-f', '-v', `${id}-${n}`); } catch { /* never started */ } };
process.on('SIGINT', () => { stop(); process.exit(130); });
try {
  docker('run', '-d', '--name', `${id}-db`, '-e', 'POSTGRES_USER=stand', '-e', 'POSTGRES_PASSWORD=stand', '-e', 'POSTGRES_DB=stand', '-p', '127.0.0.1::5432', 'postgis/postgis:16-3.4-alpine');
  docker('run', '-d', '--name', `${id}-redis`, '-p', '127.0.0.1::6379', 'redis:7-alpine');
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'test', PORT, CORS_ORIGIN: 'https://citypulse-innova.vercel.app', JWT_SECRET: 'stand-only-secret-stand-only-secret', REDIS_HOST: '127.0.0.1', REDIS_PORT: port(`${id}-redis`, '6379'),
    DATABASE_URL: `postgresql://stand:stand@127.0.0.1:${port(`${id}-db`, '5432')}/stand`, GROQ_API_KEY: 'stand', NVIDIA_API_KEY: 'stand', AI_TEST_URL: model.url, AI_DAILY_LIMIT: '100000', AI_DAILY_PICTURE_LIMIT: '100000' };
  // The image restarts Postgres once after its first start: only an answer over TCP counts.
  for (let i = 0; ; i++) try { docker('exec', `${id}-db`, 'pg_isready', '-h', '127.0.0.1', '-U', 'stand'); break; } catch (e) { if (i > 60) throw e; await sleep(500); }
  execFileSync('npx', ['prisma', 'db', 'push'], { cwd: ROOT, env, stdio: 'ignore' });
  if (process.env.CASES) execFileSync('node', ['dist/src/cases/load-cases.js'], { cwd: ROOT, env, input: readFileSync(process.env.CASES), stdio: ['pipe', 'ignore', 'inherit'], maxBuffer: 1 << 28 });
  let log = '';
  api = spawn('node', ['dist/src/main'], { cwd: ROOT, env });
  api.stdout.on('data', (d) => (log += d)); api.stderr.on('data', (d) => (log += d));
  const base = `http://127.0.0.1:${PORT}/api/v1`;
  for (let i = 0; ; i++) { if (await fetch(`${base}/health`).then((r) => r.ok, () => false)) break; if (i > 80) throw new Error(`the server did not start\n${log.slice(-1500)}`); await sleep(500); }
  const run = (name) => new Promise((done) => {
    const p = spawn('node', [`test/${name}.mjs`, base], { cwd: ROOT, env: { PATH: env.PATH } }); let out = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => { if (code) failed++; console.log(`== ${name}: ${code ? 'FAILED' : 'passed'}\n${code ? out.slice(-1800) : out.trim()}`); done(); });
  });
  for (const name of tests) await run(name);
  await photos(base, model.state).then(() => console.log('== photos: passed'), (e) => { failed++; console.log(`== photos: FAILED\n${e.stack}`); });
  if (/Rear yard 4\.8|invented address/.test(log)) { failed++; console.log('FAILED: words of a file are in the server log'); }
  if (process.env.SHOW_LOG) console.log(log.slice(-4000));
} finally { stop(); }
process.exit(failed ? 1 : 0);

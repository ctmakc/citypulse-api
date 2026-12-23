import { spawn } from 'node:child_process';

const TIMEOUT_MS = 20000;
/** A picture can unpack into gigabytes: the reader dies at this size, the server does not. */
const MEMORY_KB = 1_000_000;
const MAX_WAITING = 5;

let waiting = 0;
let turn: Promise<unknown> = Promise.resolve();

/** Words of tesseract's table, line by line. Shapes taken for letters have a low confidence and stay out. */
export function linesOf(tsv: string): string {
  const lines = new Map<string, { words: string[]; best: number }>();
  for (const row of tsv.split('\n')) {
    const [level, , block, paragraph, line, , , , , , confidence, word] = row.split('\t');
    if (level !== '5' || !word?.trim()) continue;
    const key = `${block}.${paragraph}.${line}`;
    const l = lines.get(key) ?? { words: [], best: 0 };
    l.words.push(word.trim());
    if (/[a-z0-9]{2}/i.test(word)) l.best = Math.max(l.best, Number(confidence));
    lines.set(key, l);
  }
  return [...lines.values()].filter((l) => l.best >= 60).map((l) => l.words.join(' ')).join('\n');
}

function run(data: Uint8Array): Promise<string> {
  return new Promise((done, fail) => {
    const p = spawn('sh', ['-c', `ulimit -v ${MEMORY_KB}; exec nice -n 10 tesseract stdin stdout -l eng --psm 11 tsv`], {
      env: { PATH: process.env.PATH, OMP_THREAD_LIMIT: '1' },
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: TIMEOUT_MS,
      killSignal: 'SIGKILL',
    });
    const out: Buffer[] = [];
    p.stdout.on('data', (d: Buffer) => out.push(d));
    p.on('error', fail);
    p.on('close', (code) => (code === 0 ? done(linesOf(Buffer.concat(out).toString('utf8'))) : fail(new Error(`text reader stopped with ${code ?? 'a timeout'}`))));
    p.stdin.on('error', () => undefined);
    p.stdin.end(data);
  });
}

/** Printed text of a picture, read on this server without a model or a quota. One picture at a time. */
export async function readLocally(data: Uint8Array): Promise<string> {
  if (waiting >= MAX_WAITING) throw new Error('too many pictures are waiting');
  waiting++;
  const mine = turn.then(() => run(data));
  turn = mine.catch(() => undefined);
  try {
    return await mine;
  } finally {
    waiting--;
  }
}

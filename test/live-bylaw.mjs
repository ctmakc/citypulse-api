// By-law history against a running server: node test/live-bylaw.mjs https://host/api/v1
import assert from 'node:assert/strict';
const API = process.argv[2] ?? 'http://localhost:3096/api/v1';
const get = async (path) => { const r = await fetch(API + path); return { status: r.status, json: await r.json() }; };
const at = (q) => get(`/bylaw/address?q=${encodeURIComponent(q)}`);

const src = await get('/bylaw/source');
assert.equal(src.status, 200, JSON.stringify(src.json));
assert.ok(src.json.records > 60_000);
assert.ok(Date.now() - Date.parse(src.json.loadedAt.replace(' ', 'T').replace(/\+00$/, 'Z')) < 30 * 3600_000, `stale copy: ${src.json.loadedAt}`);
console.log(`ok - file of ${src.json.fileDate}, ${src.json.records} entries`);

const a = (await at('500 Dawes Road, Toronto')).json;
assert.equal(a.status, 'found'); assert.equal(a.address, '500 DAWES RD');
assert.equal(a.requests.byType.reduce((n, t) => n + t.total, 0), a.requests.total);
assert.ok(a.requests.total > 50 && a.requests.open <= a.requests.total);
console.log(`ok - 500 Dawes Rd: ${a.requests.total} requests, ${a.orders.total} orders`);

assert.equal((await at('31 Trudelle St')).json.status, 'choose');
assert.equal((await at('9999 Dawes Rd')).json.status, 'none');
assert.equal((await at('7 Nosuchstreet Ave')).json.status, 'unknown_street');
assert.equal((await at('hello')).json.status, 'not_an_address');
assert.equal((await at('x')).status, 400);
console.log('ok - unclear and unknown addresses are named as such');

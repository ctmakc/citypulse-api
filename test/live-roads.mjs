// Pothole reports at a corner against a running server: node test/live-roads.mjs https://host/api/v1
import assert from 'node:assert/strict';
const API = process.argv[2] ?? 'http://localhost:3096/api/v1';
const get = async (path) => { const r = await fetch(API + path); return { status: r.status, json: await r.json() }; };
const at = (q) => get(`/roads/corner?q=${encodeURIComponent(q)}`);

const src = await get('/roads/source');
assert.equal(src.status, 200, JSON.stringify(src.json));
assert.ok(src.json.reports > 20_000 && src.json.unplaced > 0);
assert.ok(Date.now() - Date.parse(src.json.lastReport) < 75 * 86_400_000, `old file: ${src.json.lastReport}`);
console.log(`ok - ${src.json.reports} reports, ${src.json.firstReport} to ${src.json.lastReport}`);

const c = (await at('Don Mills Road and Overlea Boulevard')).json;
assert.equal(c.status, 'found'); assert.equal(c.corner, 'Don Mills Rd at Overlea Blvd');
assert.equal(c.streets[0].name, 'Don Mills Rd'); assert.ok(c.streets[0].counts[0].perDay > 1000);
assert.ok(c.reports.length > 60); assert.ok(c.reports.every((r) => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(r.at)));
console.log(`ok - ${c.corner}: ${c.reports.length} reports`);
assert.equal((await at('Overlea Blvd at Don Mills Rd')).json.streets[0].name, 'Overlea Blvd');

assert.equal((await at('Eglinton and Yonge')).json.status, 'choose');
assert.equal((await at('Yonge and Nosuchstreet')).json.status, 'none');
assert.equal((await at('500 Dawes Rd')).json.status, 'not_a_corner');
assert.equal((await at('x')).status, 400);
console.log('ok - unclear and unknown corners are named as such');

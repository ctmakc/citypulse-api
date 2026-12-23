// Live check of the public parking history: node test/live-parking.mjs [base]
import assert from 'node:assert/strict';
const base = process.argv[2] ?? 'https://citypulse-api.finmozg.com/api/v1';
const at = async (q) => (await fetch(`${base}/parking/address?${new URLSearchParams({ q })}`)).json();
const [a, b, c, d] = await Promise.all([at('100 City Centre Dr, Mississauga'), at('Square One'), at('1 Nosuchstreet Ave'), at('3359 Mississauga Rd')]);
assert.equal(a.status, 'found');
assert.equal(a.address, '100 CITY CENTRE DR');
// The 2023 to 2025 files are closed years, so the numbers stand still.
assert.deepEqual(a.years.map((y) => y.total), [2186, 1978, 526]);
assert.equal(a.offences.reduce((n, o) => n + o.total, 0), a.total);
assert.equal(b.status, 'not_an_address');
assert.equal(c.status, 'none');
assert.equal(d.status, 'found');
assert.ok(d.choices.some((x) => x.address === '3359 MISSISSAUGA RD N'));
console.log('ok', a.total, d.total, a.source.readAt);

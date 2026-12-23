// Zones on a live server: node test/live-zones.mjs <base>/api/v1. Works in its own demo city and deletes it.
import assert from 'node:assert/strict';
import { standOnly } from './live-model.mjs';
const B = process.argv[2] ?? 'http://localhost:4000/api/v1';
standOnly(B);
let n = 0; const ok = (t) => console.log(`ok ${++n} - ${t}`);
async function call(method, path, body, token) {
  const r = await fetch(B + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  const t = await r.text(); return { status: r.status, json: t ? JSON.parse(t) : null };
}
const city = (await call('POST', '/demo/session', {})).json;
const at = (v, id) => v.check.rules.find((r) => r.id === id);
async function apply(lot, measurements, kind) {
  const sent = await call('POST', '/permits', { tenantId: city.tenantId, applicantName: 'Test applicant', address: '1 Zone Test Lane (test)', proposal: 'A test application that states no numbers in its description.', documents: [], measurements, ...(lot ? { lot } : {}), ...(kind ? { kind } : {}) });
  assert.equal(sent.status, 201, JSON.stringify(sent.json));
  for (let i = 0; i < 60; i++) { const v = (await call('GET', `/permits/track/${sent.json.reference}`)).json; if (v.checkStatus !== 'PENDING') return v; await new Promise((r) => setTimeout(r, 700)); }
  throw new Error('the check did not finish');
}
try {
  const rules = (await call('GET', '/permits/ruleset')).json;
  assert.equal(Object.keys(rules.housesByZone).length, 20); assert.equal(rules.zones.length, 26);
  assert.doesNotMatch(JSON.stringify(rules), /"quote"|\bshall\b/);
  ok(`20 zones and ${rules.zones.length} rows are open, no text of the by-law in them`);

  const bad = await call('POST', '/permits', { tenantId: city.tenantId, applicantName: 'Test applicant', address: '1 Zone Test Lane (test)', proposal: 'A test application that states no numbers in its description.', documents: [], lot: { zone: 'R9' } });
  assert.equal(bad.status, 400); ok('a zone that does not exist is refused');

  const no = { lane: 'no', corner: 'no', path: 'no', transit: 'no', exception: 'no' };
  const [r1a, semi, town, blank] = await Promise.all([
    apply({ zone: 'R1A', house: 'detached', ...no }, { rearYardM: 6.5, sideYardM: 1.5, lotCoveragePct: 41, heightM: 9.5, frontYardM: 7 }),
    apply({ zone: 'R5', house: 'semi', ...no, lane: 'yes' }, { rearYardM: 13, sideYardM: 0.7, lotCoveragePct: 50, heightM: 10 }),
    apply({ zone: 'RT1', house: 'street_townhouse', ...no, private_road: 'no' }, { rearYardM: 7.5, sideYardM: 1.2, lotCoveragePct: 50, heightM: 11, parkingSpaces: 2 }, 'addition'),
    apply({ zone: 'unknown' }, { rearYardM: 4 }),
  ]);
  assert.deepEqual(['Z-01', 'Z-02', 'Z-03', 'Z-04', 'Z-07'].map((id) => at(r1a, id).result), ['fail', 'pass', 'fail', 'pass', 'review']);
  assert.match(at(r1a, 'Z-01').clause, /Table 7-3 \(R1A\)/); assert.ok(at(r1a, 'Z-07').nearLimit); ok('R1A: rear yard 6.5 m and coverage 41% fail, a front yard 7 m of 7.5 m goes to a person');
  assert.deepEqual(['Z-01', 'Z-02', 'Z-04'].map((id) => at(semi, id).result), ['fail', 'review', 'fail']); assert.match(at(semi, 'Z-01').required, /15 m/); ok('R5 semi on a lane: rear yard 15 m, height 9.5 m above 45% coverage');
  assert.ok(['Z-01', 'Z-02', 'Z-03', 'Z-04', 'Z-05'].every((id) => at(town, id).result === 'pass')); ok('RT1 townhouse passes at every limit');
  assert.deepEqual(blank.check.rules, []); assert.equal(blank.check.zone.code, null); ok('without a zone nothing is compared');

  const row = (await call('GET', '/permits', null, city.access_token)).json.find((p) => p.reference === blank.reference);
  const set = await call('POST', `/permits/${row.id}/confirm`, { lot: { zone: 'R2', house: 'detached', ...no } }, city.access_token);
  assert.equal(set.status, 200); assert.equal(at(set.json, 'Z-01').result, 'fail'); assert.equal(set.json.check.zone.code, 'R2'); ok('a clerk sets the zone and the comparison runs');
  const similar = await call('GET', `/cases/for-permit/${row.id}`, null, city.access_token);
  assert.equal(similar.status, 200); assert.equal(similar.json.variances[0]?.kind, 'rear_yard'); ok('similar decisions follow the new zone');
} finally {
  const gone = await call('DELETE', '/demo/session', undefined, city.access_token); console.log(gone.status === 204 ? 'the demo city is deleted' : `NOT deleted: ${gone.status}`);
}

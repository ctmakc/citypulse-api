// Descriptions with feet, centimetres and "percent", then every report of a demo city.
// Usage: node test/live-units-reports.mjs https://host/api/v1 [outDir]   (removes its data at the end)
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const API = process.argv[2] ?? 'http://localhost:3096/api/v1', OUT = process.argv[3];
const call = (method, path, token, body) => fetch(API + path, { method, body: body && JSON.stringify(body),
  headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) } });
const json = async (r) => { assert.ok(r.ok, `${r.status} ${r.url}`); return r.json(); };
const D = ['D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06', 'D-07', 'D-08'];
const CASES = [
  [`We want to extend the kitchen (test). The back yard will be 18'6" deep, the smaller side yard is 115 cm. The house goes up to thirty-one feet six inches and covers fifty-two percent of the lot. There is room for two cars. Forty-five percent of the front yard is lawn.`,
    [`5.64 m (18'6") review`, '1.15 m (115 cm) review', '52% fail', '9.6 m (thirty-one feet six inches) fail', '2 spaces pass', '45% fail']],
  ['Rear addition (test). After the work the rear yard is 520 cm, the side yard is 1.3 metres, the house is 8.9 m high, two parking spaces stay, lot coverage is 41%, and 55 percent of the front yard stays landscaped.',
    ['5.2 m (520 cm) fail', '1.3 m pass', '41% pass', '8.9 m pass', '2 spaces pass', '55% pass']],
  ['Next to our house stands a garden shed that is 3 m tall (test). We are not changing the house itself. The lot is 15 m wide.',
    Array(6).fill('not stated review')],
];
const s = await json(await call('POST', '/demo/session'));
let bad = 0;
try {
  await Promise.all(CASES.map(async ([proposal, want]) => {
    const { reference } = await json(await call('POST', '/permits', null, { tenantId: s.tenantId, applicantName: 'test applicant', address: '1 Test Street (test)', proposal, documents: D, measurements: {} }));
    let v; const t0 = Date.now();
    do { await new Promise((r) => setTimeout(r, 2000)); v = await json(await call('GET', `/permits/track/${reference}`)); } while (v.checkStatus === 'PENDING' && Date.now() - t0 < 70000);
    const got = v.check.rules.map((r) => `${r.proposed} ${r.result}`);
    const same = JSON.stringify(got) === JSON.stringify(want); if (!same) bad++;
    console.log(same ? 'ok  ' : 'FAIL', v.checkStatus, got.join(' | '));
  }));
  for (const type of ['council-briefing', 'grant', 'climate', 'emergency-event', 'public-transparency', 'department', 'infrastructure-condition']) {
    const r = await call('POST', `/reports/${type}/generate`, s.access_token, {});
    if (!r.ok) { bad++; console.log('FAIL', type, r.status, (await r.text()).slice(0, 200)); continue; }
    let job = await r.json(); const { jobId } = job; const t0 = Date.now();
    while (job.state !== 'completed' && Date.now() - t0 < 40000) { await new Promise((ok) => setTimeout(ok, 700)); job = await json(await call('GET', `/reports/${encodeURIComponent(jobId)}/status`, s.access_token)); }
    if (job.state !== 'completed') { bad++; console.log('FAIL', type, job.state); continue; }
    for (const url of job.files ?? [job.url]) {
      const d = await fetch(new URL(url, API), { headers: { authorization: `Bearer ${s.access_token}` } });
      const b = Buffer.from(await d.arrayBuffer()); if (!d.ok || b.length < 1000) bad++;
      console.log(d.ok ? 'ok  ' : 'FAIL', url.split('/').pop(), b.length); if (OUT) writeFileSync(`${OUT}/${type}.${url.split('.').pop()}`, b);
    }
  }
} finally { console.log('demo city removed:', (await call('DELETE', '/demo/session', s.access_token)).status); }
process.exit(bad ? 1 : 0);

// Files of a permit application against a running server: reading, doubts, versions, isolation, deletion.
// Usage: node test/live-files.mjs https://host/api/v1   (removes its data at the end)
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { standOnly } from './live-model.mjs';
const API = process.argv[2] ?? 'http://localhost:3096/api/v1';
standOnly(API);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bytes = (n) => readFileSync(new URL(`./files/${n}`, import.meta.url));
let n = 0;
const ok = (name) => console.log(`ok ${++n} - ${name}`);

async function call(method, path, { token, body, form } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(form ? {} : { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) },
    body: form ?? (body && JSON.stringify(body)),
  });
  const buf = Buffer.from(await res.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString()); } catch { /* a file or nothing */ }
  return { status: res.status, json, buf, headers: res.headers };
}
const send = (tenantId, batch, name, data) => {
  const form = new FormData();
  form.set('tenantId', tenantId); form.set('batch', batch); form.set('file', new Blob([data]), name);
  return call('POST', '/permits/files', { form });
};
async function until(what, done, limit = 90_000) {
  const t = Date.now();
  for (;;) {
    const r = await what();
    if (done(r)) return r;
    assert.ok(Date.now() - t < limit, `timed out: ${JSON.stringify(r).slice(0, 600)}`);
    await sleep(800);
  }
}

const [a, b] = (await Promise.all([call('POST', '/demo/session'), call('POST', '/demo/session')])).map((r) => { assert.equal(r.status, 201); return r.json; });
const A = { token: a.access_token }, B = { token: b.access_token };
let batch = randomUUID();
try {
  assert.equal((await send(a.tenantId, batch, 'x.pdf', Buffer.from('<script>alert(1)</script>'))).status, 400);
  assert.equal((await send(a.tenantId, batch, 'x.pdf', Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(4.1 * 1024 * 1024)]))).status, 413);
  assert.equal((await send(randomUUID(), batch, 'x.pdf', bytes('site-plan.pdf'))).status, 404);
  ok('a page pretending to be a PDF, a large file and an unknown city are refused');

  const up = await Promise.all([send(a.tenantId, batch, 'site-plan.pdf', bytes('site-plan.pdf')), send(a.tenantId, batch, 'phone.pdf', bytes('scan.pdf')), send(a.tenantId, batch, 'broken.pdf', Buffer.from('%PDF-1.7 broken'))]);
  for (const u of up) assert.equal(u.status, 201, JSON.stringify(u.json));
  const t = Date.now();
  const files = (await until(() => call('GET', `/permits/files/${batch}`), (r) => r.json.every((f) => f.status !== 'READING'))).json;
  const [plan, scan, broken] = up.map((u) => files.find((f) => f.id === u.json.id));
  const num = (f) => Object.fromEntries(f.numbers.map((x) => [x.key, x.value]));
  assert.equal(plan.docId, 'D-08'); assert.equal(plan.doubt, null);
  assert.deepEqual(num(plan), { rearYardM: 4.8, sideYardM: 1.25, lotCoveragePct: 43.9, heightM: 8.6, parkingSpaces: 2 }); assert.ok(plan.numbers.every((x) => x.sure), `values are right, waiting for a person: ${plan.numbers.filter((x) => !x.sure).map((x) => x.key)} (${plan.model ?? "model unknown"})`);
  ok(`a drawing is recognised and read in ${((Date.now() - t) / 1000).toFixed(1)} s: ${JSON.stringify(num(plan))}`);
  assert.equal(scan.docId, 'D-08', JSON.stringify(scan)); assert.equal(num(scan).rearYardM, 4.8); assert.ok(scan.numbers.every((x) => !x.sure));
  ok(`a scan is read from the picture and left to a person: ${JSON.stringify(num(scan))}`);
  assert.equal(broken.status, 'UNREAD'); assert.ok(broken.doubt); ok('a broken file is kept and marked as not read');

  assert.equal((await call('DELETE', `/permits/files/${batch}/${scan.id}`)).status, 204);
  assert.equal((await call('DELETE', `/permits/files/${randomUUID()}/${plan.id}`)).status, 404);
  const sent = await call('POST', '/permits', { body: {
    tenantId: a.tenantId, applicantName: 'test applicant', address: '2 Test Street (test)', proposal: 'test. One-storey rear addition to a detached house with a new kitchen.',
    documents: ['D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06'], measurements: { rearYardM: 5.5 }, batch, files: [{ id: plan.id }, { id: broken.id }] } });
  assert.equal(sent.status, 201, JSON.stringify(sent.json));
  const ref = sent.json.reference;
  const track = () => call('GET', `/permits/track/${ref}`);
  let view = (await until(track, (r) => r.json.checkStatus !== 'PENDING')).json;
  const rule = (id) => view.check.rules.find((r) => r.id === id), doc = (id) => view.check.documents.find((d) => d.id === id);
  assert.equal(rule('Z-01').result, 'review'); assert.match(rule('Z-01').proposed, /form 5\.5 m, site-plan\.pdf 4\.8 m/);
  assert.equal(rule('Z-04').result, 'pass'); assert.equal(rule('Z-04').valueFrom, 'file');
  assert.equal(doc('D-08').files[0].name, 'site-plan.pdf'); assert.equal(doc('D-07').result, 'missing'); assert.equal(view.check.unsorted[0].name, 'broken.pdf');
  ok('the form says 5.5 m, the drawing 4.8 m: a person decides; the height comes from the drawing');

  const mine = (await call('GET', '/permits', A)).json.find((p) => p.reference === ref);
  assert.equal((await call('GET', `/permits/${mine.id}/files/${plan.id}`)).status, 401);
  assert.equal((await call('GET', `/permits/${mine.id}/files/${plan.id}`, B)).status, 404);
  const own = await call('GET', `/permits/${mine.id}/files/${plan.id}`, A);
  assert.equal(own.status, 200); assert.equal(own.headers.get('content-type'), 'application/pdf'); assert.ok(own.buf.equals(bytes('site-plan.pdf')));
  ok('only staff of the same city can open the file, byte for byte the same');

  assert.equal((await call('POST', `/permits/${mine.id}/confirm`, { ...B, body: { measurements: { rearYardM: 9 } } })).status, 404);
  const set = await call('POST', `/permits/${mine.id}/confirm`, { ...A, body: { measurements: { rearYardM: 4.8 }, files: [{ id: broken.id, docId: 'D-04' }] } });
  assert.equal(set.status, 200, JSON.stringify(set.json));
  view = set.json; assert.equal(rule('Z-01').result, 'fail'); assert.equal(rule('Z-01').valueFrom, 'staff'); assert.equal(view.check.unsorted.length, 0); assert.equal(doc('D-04').files[0].doubt, null);
  ok('a clerk settles the number and the unreadable file');

  assert.equal((await call('POST', `/permits/${mine.id}/decision`, { ...A, body: { decision: 'INFO_REQUESTED', note: 'test: send the tree form and a new plan' } })).status, 200);
  batch = randomUUID();
  const more = [await send(a.tenantId, batch, 'tree.pdf', bytes('tree-declaration.pdf')), await send(a.tenantId, batch, 'site-plan-2.pdf', bytes('site-plan.pdf'))];
  assert.equal((await call('POST', `/permits/track/${ref}/respond`, { body: { message: 'test: here they are', batch, files: more.map((m) => ({ id: m.json.id })) } })).status, 200);
  view = (await until(track, (r) => r.json.checkStatus !== 'PENDING')).json;
  assert.equal(doc('D-07').result, 'provided'); assert.equal(doc('D-07').files[0].doubt, null); assert.equal(doc('D-08').files.length, 1); assert.equal(doc('D-08').files[0].version, 2);
  assert.equal(view.files.find((f) => f.id === plan.id).replaced, true);
  assert.ok(!JSON.stringify(view).includes('test applicant'));
  ok('the answer brings the missing form, the new plan becomes version 2 and the old one stays');

  assert.equal((await call('GET', `/permits/track/${ref}/decision.pdf`)).status, 404);
  assert.equal((await call('POST', `/permits/${mine.id}/decision`, { ...A, body: { decision: 'APPROVED', note: 'test: the rear yard of 4.8 m is granted' } })).status, 200);
  const letters = (await track()).json.events.flatMap((e) => (e.letter ? [e.letter] : []));
  assert.deepEqual(letters.map((l) => l.subject.replace(ref, 'N')), ['We received your application N', 'We need more information for N', 'We received your answer for N', 'Your application N is approved']);
  assert.match(letters[1].body, /send the tree form and a new plan/); assert.match(letters[2].body, /tree\.pdf, site-plan-2\.pdf/); assert.match(letters[3].body, /4\.8 m is granted/);
  assert.ok(!JSON.stringify(letters).includes('test applicant'));
  const pdf = await call('GET', `/permits/track/${ref}/decision.pdf`);
  assert.equal(pdf.status, 200); assert.equal(pdf.headers.get('content-type'), 'application/pdf'); assert.equal(pdf.buf.subarray(0, 5).toString(), '%PDF-');
  ok('four letters, word for word, and the decision as a PDF');
} finally {
  assert.equal((await call('DELETE', '/demo/session', A)).status, 204);
  assert.equal((await call('DELETE', '/demo/session', B)).status, 204);
  assert.equal((await call('GET', `/permits/files/${batch}`)).json.length, 0);
  console.log('both demo cities and their files are deleted');
}

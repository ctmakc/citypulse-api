// Building permits against a running server: every kind, answers, completeness, the last day for the decision.
// Usage: node test/live-building.mjs https://host/api/v1   (removes its data at the end)
import assert from 'node:assert/strict';
import { standOnly } from './live-model.mjs';
const API = process.argv[2] ?? 'http://localhost:3096/api/v1';
standOnly(API);
let n = 0;
const ok = (name) => console.log(`ok ${++n} - ${name}`);
async function call(method, path, token, body) {
  const res = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const buf = Buffer.from(await res.arrayBuffer());
  let json = null;
  try { json = JSON.parse(buf.toString()); } catch { /* a file or nothing */ }
  return { status: res.status, json, buf };
}
async function checked(token, id) {
  for (let i = 0; i < 100; i++) {
    const r = (await call('GET', `/permits/${id}`, token)).json;
    if (r.checkStatus !== 'PENDING') return r;
    await new Promise((x) => setTimeout(x, 600));
  }
  throw new Error(`the check of ${id} did not finish`);
}
const results = (r) => Object.fromEntries(r.check.documents.map((d) => [d.id, d.result]));

const [a, b] = (await Promise.all([call('POST', '/demo/session'), call('POST', '/demo/session')])).map((r) => { assert.equal(r.status, 201); return r.json; });
const T = a.access_token;
const apply = (body) => call('POST', '/permits', null, { tenantId: a.tenantId, applicantName: 'TEST AGENT', address: '1 Test St', proposal: 'test: work on a detached house, nothing more to add', documents: [], ...body });
const row = async (reference) => (await call('GET', '/permits', T)).json.find((p) => p.reference === reference);
try {
  const rules = (await call('GET', '/permits/ruleset')).json;
  assert.deepEqual(rules.building.map((k) => k.kind), ['new_house', 'addition', 'deck', 'secondary_unit', 'demolition']);
  assert.ok(rules.building.every((k) => k.documents.every((d) => d.sourceUrl.startsWith('https://') && !('quote' in d))));
  ok(`the list is open: ${rules.building.map((k) => `${k.kind} ${k.documents.length}`).join(', ')}`);

  assert.equal((await apply({ kind: 'bridge' })).status, 400);
  assert.equal((await apply({ kind: 'deck', documents: ['no_such_paper'] })).status, 400);
  ok('an unknown kind and an unknown document are refused');

  const sent = await Promise.all(rules.building.map(({ kind }) => apply({ kind, answers: { agent: 'yes', trees: 'no', hack: 'yes' }, measurements: kind === 'addition' ? { rearYardM: 4.8 } : {} })));
  for (const s of sent) { assert.equal(s.status, 201, JSON.stringify(s.json)); assert.match(s.json.reference, /^BP-/); }
  const done = await Promise.all(sent.map(async (s) => checked(T, (await row(s.json.reference)).id)));
  for (const r of done) {
    const d = results(r);
    assert.equal(d.applicant_authorization, 'missing'); assert.equal(d.tree_permit, 'not-required'); assert.equal(r.answers.hack, undefined);
    assert.equal(r.check.review.days, r.kind === 'secondary_unit' ? 15 : 10);
  }
  const addition = done.find((r) => r.kind === 'addition');
  assert.equal(addition.check.rules[0].result, 'fail'); assert.equal(results(addition).minor_variance, 'missing');
  assert.deepEqual(done.find((r) => r.kind === 'deck').check.rules, []);
  ok(`five kinds are checked: ${done.map((r) => `${r.kind} missing ${r.check.totals.missing}, to ask ${r.check.totals.ask}`).join('; ')}`);

  const early = await call('POST', `/permits/${addition.id}/complete`, T);
  assert.equal(early.status, 409);
  assert.equal((await call('POST', `/permits/${addition.id}/complete`, b.access_token)).status, 404);
  assert.equal((await call('POST', `/permits/${addition.id}/complete`)).status, 401);
  ok('nobody can call an application complete while documents are missing, and no other city can touch it');

  const deckDocs = rules.building.find((k) => k.kind === 'deck').documents.filter((d) => d.when === 'always').map((d) => d.id);
  const full = await apply({ kind: 'deck', answers: { agent: 'no', professional: 'yes', trees: 'no', conservation: 'no', heritage: 'no', variance: 'no', guards: 'no' }, documents: deckDocs });
  const deck = await checked(T, (await row(full.json.reference)).id);
  assert.equal(deck.check.totals.missing, 0);
  const complete = await call('POST', `/permits/${deck.id}/complete`, T);
  assert.equal(complete.status, 200, JSON.stringify(complete.json)); assert.match(complete.json.dueOn, /^\d{4}-\d\d-\d\d$/);
  assert.equal((await call('POST', `/permits/${deck.id}/complete`, T)).status, 409);
  const seen = (await call('GET', `/permits/track/${full.json.reference}`)).json;
  assert.equal(seen.dueOn, complete.json.dueOn); assert.equal(seen.kind, 'deck');
  assert.ok(seen.events.some((e) => e.letter?.subject.endsWith('is complete') && /within 10 business days/.test(e.letter.body)));
  ok(`a complete deck application gets its last day: ${seen.dueOn}, and the applicant gets a letter`);

  assert.equal((await call('POST', `/permits/${deck.id}/decision`, T, { decision: 'APPROVED', note: 'test: all documents are there' })).status, 200);
  const pdf = await call('GET', `/permits/track/${full.json.reference}/decision.pdf`);
  assert.equal(pdf.status, 200); assert.equal(pdf.buf.subarray(0, 5).toString(), '%PDF-');
  ok('the decision opens as a PDF');
} finally {
  await Promise.all([a, b].map((s) => call('DELETE', '/demo/session', s.access_token)));
  assert.equal((await call('GET', `/permits`, T)).status === 200 && (await call('GET', '/permits', T)).json.length > 0, false);
  console.log('both demo cities are deleted');
}

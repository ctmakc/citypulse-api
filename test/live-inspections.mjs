// Inspections and department requests on a live server: node test/live-inspections.mjs <base>/api/v1. Deletes its demo cities.
import assert from 'node:assert/strict';
import { standOnly } from './live-model.mjs';
const B = process.argv[2] ?? 'http://localhost:4000/api/v1';
standOnly(B);
let n = 0; const ok = (t) => console.log(`ok ${++n} - ${t}`);
async function call(method, path, body, token) {
  const r = await fetch(B + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  const t = await r.text(); return { status: r.status, json: t ? JSON.parse(t) : null };
}
const [a, b] = (await Promise.all([call('POST', '/demo/session', {}), call('POST', '/demo/session', {})])).map((r) => r.json);
const T = a.access_token;
const staff = (path, body, token = T) => call('POST', `/permits/${path}`, body, token);
const row = async (reference) => (await call('GET', '/permits', null, T)).json.find((p) => p.reference === reference);
const apply = async (kind) => {
  const sent = await call('POST', '/permits', { tenantId: a.tenantId, kind, applicantName: 'TEST AGENT', address: '1 Test St', proposal: 'test: work on a detached house, nothing more to add', documents: [], answers: { septic: 'no' } });
  assert.equal(sent.status, 201, JSON.stringify(sent.json)); return { ref: sent.json.reference, id: (await row(sent.json.reference)).id };
};
try {
  const [deck, variance] = await Promise.all([apply('deck'), apply('minor_variance')]);
  const ask = (ref, body) => call('POST', `/permits/track/${ref}/inspections`, body);
  assert.equal((await ask(deck.ref, { stage: 'footing', day: '2026-12-24' })).status, 409); ok('no inspection before the permit is approved');

  const due = (await call('GET', '/permits/ruleset')).json; assert.equal(due.departments.length, 7);
  const later = new Date(Date.now() + 14 * 86400000); while ([0, 6].includes(later.getUTCDay())) later.setUTCDate(later.getUTCDate() + 1);
  const day = later.toISOString().slice(0, 10);
  let r = await staff(`${deck.id}/reviews`, { department: 'Engineering', question: 'test: does the deck change the drainage?', dueOn: day });
  assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.reviews.length, 1);
  assert.equal((await staff(`${deck.id}/reviews`, { department: 'Engineering', question: 'test: the same again', dueOn: day })).status, 409);
  const rid = r.json.reviews[0].id;
  assert.equal((await staff(`${deck.id}/reviews/${rid}/answer`, { opinion: 'CONDITIONS' })).status, 400);
  r = await staff(`${deck.id}/reviews/${rid}/answer`, { opinion: 'CONDITIONS', comment: 'test: keep the swale open' });
  assert.equal(r.json.reviews[0].opinion, 'CONDITIONS'); assert.equal((await staff(`${deck.id}/reviews/${rid}/answer`, { opinion: 'NO_OBJECTION' })).status, 409);
  assert.doesNotMatch(JSON.stringify((await call('GET', `/permits/track/${deck.ref}`)).json), /swale|drainage/); ok('a department is asked and answers once; the applicant does not see the text');

  for (const x of [deck, variance]) assert.equal((await staff(`${x.id}/decision`, { decision: 'APPROVED', note: 'test: approved' })).status, 200);
  const open = (await call('GET', `/permits/track/${deck.ref}`)).json;
  assert.deepEqual(open.stages.map((s) => s.id), ['footing', 'framing', 'final']); assert.equal(open.stages[0].choose.length, 2);
  assert.deepEqual((await call('GET', `/permits/track/${variance.ref}`)).json.stages, []); assert.equal((await ask(variance.ref, { stage: 'final', day })).status, 400); ok('stages open with the approval, a variance has none');

  assert.equal((await ask(deck.ref, { stage: 'footing', day: '2026-12-25' })).status, 400);
  const two = await Promise.all([0, 1].map(() => ask(deck.ref, { stage: 'footing', day: open.stages[0].choose[0] })));
  assert.deepEqual(two.map((x) => x.status).sort(), [200, 409]); ok('a holiday is refused, two clicks make one request');

  assert.deepEqual((await row(deck.ref)).inspections, [{ status: 'REQUESTED', day: null }]); ok('the queue shows the request');
  const one = (await call('GET', `/permits/${deck.id}`, null, T)).json.inspections[0]; assert.equal(one.dueOn, open.stages[0].choose[1]);
  assert.equal((await staff(`${deck.id}/inspections/${one.id}/result`, { marks: ['yes', 'yes', 'yes'] })).status, 409);
  const plan = { day: one.askedFor, slot: 'morning', inspector: 'Test Inspector' };
  for (const [path, body] of [[`${deck.id}/inspections/${one.id}/schedule`, plan], [`${deck.id}/inspections/${one.id}/result`, { marks: ['yes', 'yes', 'yes'] }], [`${deck.id}/reviews`, { department: 'Heritage', question: 'test: not yours', dueOn: day }]]) assert.equal((await staff(path, body, b.access_token)).status, 404);
  assert.equal((await call('POST', `/permits/${deck.id}/inspections/${one.id}/schedule`, plan)).status, 401); ok('another city and a visitor cannot touch it');
  r = await staff(`${deck.id}/inspections/${one.id}/schedule`, plan); assert.equal(r.json.inspections[0].status, 'SCHEDULED');
  assert.match(r.json.events.at(-1).letter.body, /Test Inspector comes to 1 Test St/); ok('the visit is scheduled and the letter is written');

  const fin = (id, body) => staff(`${deck.id}/inspections/${id}/result`, body);
  assert.equal((await fin(one.id, { marks: ['yes'] })).status, 400); assert.equal((await fin(one.id, { marks: ['yes', 'no', 'yes'] })).status, 400);
  r = await fin(one.id, { marks: ['yes', 'no', 'yes'], note: 'test: the forms moved' }); assert.equal(r.json.inspections[0].status, 'FAILED');
  assert.match(r.json.events.at(-1).letter.body, /undisturbed ground[\s\S]*the forms moved/); assert.equal((await fin(one.id, { marks: ['yes', 'yes', 'yes'] })).status, 409); ok('one line fails the visit, a reason is required, the result is final');

  r = await staff(`${deck.id}/inspections`, { stage: 'footing', ...plan }); assert.equal(r.status, 200, JSON.stringify(r.json));
  r = await fin(r.json.inspections[1].id, { marks: ['yes', 'yes', 'na'] }); assert.equal(r.json.inspections[1].status, 'PASSED');
  assert.equal((await ask(deck.ref, { stage: 'footing', day: open.stages[0].choose[0] })).status, 409); ok('the second visit passes and the stage is closed');
} finally {
  for (const c of [a, b]) { const g = await call('DELETE', '/demo/session', undefined, c.access_token); console.log(g.status === 204 ? 'demo city deleted' : `NOT deleted: ${g.status}`); }
}

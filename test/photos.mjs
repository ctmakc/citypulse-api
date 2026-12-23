// A photo of a drawing when models refuse, against the stand (test/stand.mjs).
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

const PHOTO = readFileSync(new URL('./files/plan-photo.jpg', import.meta.url)), BLURRED = readFileSync(new URL('./files/plan-blurred.jpg', import.meta.url));
const GROQ = 'qwen/qwen3.8-27b', NVIDIA = 'nvidia/nemotron-3.5-super-vl-120b-a12b';
const VALUES = { rearYardM: 4.8, sideYardM: 1.25, lotCoveragePct: 43.9, heightM: 8.6, parkingSpaces: 2 };

export async function photos(api, model) {
  const json = async (method, path, body, token) => { const r = await fetch(api + path, { method, headers: { ...(body instanceof FormData ? {} : { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body instanceof FormData ? body : body && JSON.stringify(body) }); const t = await r.text(); return { status: r.status, json: t ? JSON.parse(t) : null }; };
  const city = (await json('POST', '/demo/session')).json;
  const read = async (photo = PHOTO, batch = randomUUID()) => {
    const form = new FormData(); form.set('tenantId', city.tenantId); form.set('batch', batch); form.set('file', new Blob([photo]), 'IMG_2041.jpg');
    const sent = await json('POST', '/permits/files', form); assert.equal(sent.status, 201, JSON.stringify(sent.json));
    for (let i = 0; i < 80; i++) { const [f] = (await json('GET', `/permits/files/${batch}`)).json; if (f.status !== 'READING') return { ...f, batch }; await new Promise((r) => setTimeout(r, 250)); }
    throw new Error('the photo was not read in time');
  };
  const good = (f, by) => { assert.equal(f.status, 'READ', JSON.stringify(f)); assert.equal(f.docId, 'D-08'); assert.deepEqual(Object.fromEntries(f.numbers.map((x) => [x.key, x.value])), VALUES); assert.ok(f.numbers.every((x) => !x.sure), 'every number of a photo waits for a person'); console.log(`ok - ${by}`); };
  try {
    for (const [refuse, by] of [[{}, 'the first model reads the photo'], [{ [GROQ]: 429 }, 'after a 429 the next model reads it'], [{ [GROQ]: 429, [NVIDIA]: 503 }, 'after a 429 and a 503 the server reads it itself'], [{ [GROQ]: 'text' }, 'after a reply that is not JSON the next model reads it']]) { model.refuse = refuse; good(await read(), by); }
    model.refuse = { '*': 429 };
    good(await read(), 'with every model refusing, also for texts, the photo is still read');
    const lost = await read(BLURRED);
    assert.equal(lost.status, 'UNREAD'); assert.equal(lost.doubt, 'The file could not be read automatically.');
    const sent = await json('POST', '/permits', { tenantId: city.tenantId, applicantName: 'test applicant', address: '3 Test Street (test)', proposal: 'test. One-storey rear addition to a detached house with a new kitchen.', documents: [], measurements: {}, batch: lost.batch, files: [{ id: lost.id }] });
    assert.equal(sent.status, 201, JSON.stringify(sent.json)); console.log('ok - when nothing can read the photo, the file says so and the application is accepted');
    assert.equal(model.asked.filter((q) => q.model === GROQ && !q.picture).length, 0); console.log('ok - the photo model was never asked about a text');
  } finally { model.refuse = {}; assert.equal((await json('DELETE', '/demo/session', null, city.access_token)).status, 204); }
}

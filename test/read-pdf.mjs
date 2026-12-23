// The built PDF reader on real files. Usage, after `npm run build`: node test/read-pdf.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// DIST points at a build unpacked elsewhere. Needs Node 22, like the server.
const { readPdf } = require(`${process.env.DIST ?? '../dist'}/src/permits/files/pdf.js`);
const file = (n) => new Uint8Array(readFileSync(new URL(`./files/${n}`, import.meta.url)));

const plan = await readPdf(file('site-plan.pdf'));
assert.equal(plan.pages, 1);
assert.equal(plan.picture, null);
const lines = plan.text.split('\n');
for (const l of ['Site Plan', 'Rear yard 4.8 m', 'Side yard 1.25 m', 'Building height 8.6 m', 'Lot coverage 43.9%', 'Parking: 2 spaces']) assert.ok(lines.includes(l), `${l}\n---\n${plan.text}`);
console.log('ok 1 - text of a drawing, one label per line');

const scan = await readPdf(file('scan.pdf'));
assert.equal(scan.text, '');
assert.equal(Buffer.from(scan.picture.subarray(1, 4)).toString(), 'PNG');
console.log(`ok 2 - a scan is handed over as a picture (${Math.round(scan.picture.length / 1024)} KB)`);

await assert.rejects(readPdf(Buffer.from('%PDF-1.7 broken')));
assert.equal((await readPdf(file('site-plan.pdf'))).pages, 1);
console.log('ok 3 - a broken file fails alone, the next one is read');

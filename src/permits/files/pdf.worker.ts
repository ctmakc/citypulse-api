import { parentPort, workerData } from 'worker_threads';
import { deflateSync } from 'zlib';

/**
 * Reads one PDF in its own thread: the file comes from a stranger, so a broken or
 * hostile one may cost this thread and nothing else (see pdf.ts for the limits).
 */
const MAX_PAGES = 20;
const MAX_TEXT = 30_000;
const SIDE = 1500;

interface Item { str: string; transform: number[]; width: number; height: number }
interface Segment { x0: number; x1: number; y: number; h: number; s: string }
/** Red, green, blue and opacity, four bytes per pixel. */
interface Picture { data: Uint8Array; width: number; height: number }
/** A larger picture would need hundreds of megabytes once unpacked. */
const MAX_PIXELS = 30_000_000;

const ONLY_NUMBER = /^[~≈]?\d[\d.,'" /-]*(?: ?(?:m|mm|cm|ft|in|%|metres|meters|feet|spaces?|cars?))?\.?$/i;

/** Text as it is seen on the page: labels side by side stay apart, a number under its label joins it. */
export function linesOf(items: Item[]): string[] {
  const done: Segment[] = [];
  const flat: Segment[] = [];
  for (const i of items) {
    if (!i.str.trim()) continue;
    const [a, b, , , x, y] = i.transform;
    const h = i.height || Math.hypot(a, b) || 1;
    const seg = { x0: x, x1: x + i.width, y, h, s: i.str.trim() };
    if (Math.abs(b) > Math.abs(a)) done.push(seg);
    else flat.push(seg);
  }
  flat.sort((p, q) => q.y - p.y || p.x0 - q.x0);
  const rows: Segment[][] = [];
  for (const s of flat) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - s.y) < 0.5 * Math.max(row[0].h, s.h)) row.push(s);
    else rows.push([s]);
  }
  const parts: Segment[] = [];
  for (const row of rows) {
    row.sort((p, q) => p.x0 - q.x0);
    let cur: Segment | null = null;
    for (const s of row) {
      if (cur && s.x0 - cur.x1 < 1.6 * Math.max(cur.h, s.h)) {
        cur.s += (s.x0 - cur.x1 > 0.12 * s.h ? ' ' : '') + s.s;
        cur.x1 = Math.max(cur.x1, s.x1);
      } else parts.push((cur = { ...s }));
    }
  }
  for (const s of parts) {
    const above = ONLY_NUMBER.test(s.s)
      ? done.find((p) => !ONLY_NUMBER.test(p.s) && p.y > s.y && p.y - s.y < 2.2 * p.h && Math.min(p.x1, s.x1) - Math.max(p.x0, s.x0) > 0)
      : undefined;
    if (above) Object.assign(above, { s: `${above.s} ${s.s}`, y: s.y });
    else done.push(s);
  }
  return done.map((s) => s.s.replace(/\s+/g, ' '));
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  let c = 0xffffffff;
  for (const b of body) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}

/** A scanned page as a grey PNG, at most 1500 px on its long side. */
export function toPng(p: Picture): Buffer {
  const k = Math.max(1, Math.max(p.width, p.height) / SIDE);
  const w = Math.floor(p.width / k);
  const h = Math.floor(p.height / k);
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * k);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * k));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * k);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * k));
      let sum = 0;
      for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) for (let c = 0; c < 3; c++) sum += p.data[(v * p.width + u) * 4 + c];
      raw[y * (w + 1) + 1 + x] = sum / ((y1 - y0) * (x1 - x0) * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function main() {
  const { getDocumentProxy, extractImages } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(workerData as Uint8Array), { maxImageSize: MAX_PIXELS });
  const lines: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
    const content = await (await pdf.getPage(n)).getTextContent();
    lines.push(...linesOf(content.items as unknown as Item[]));
  }
  const text = lines.join('\n').slice(0, MAX_TEXT);
  let picture: Buffer | null = null;
  // Almost no letters: a scan. The biggest picture of the first page is the page itself.
  if (text.replace(/[^a-z]/gi, '').length < 40) {
    const found = await extractImages(pdf, 1);
    const biggest: Picture | undefined = found.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    if (biggest && biggest.width >= 400 && biggest.height >= 400) picture = toPng(biggest);
  }
  parentPort!.postMessage({ pages: pdf.numPages, text, picture });
}

if (parentPort) void main();

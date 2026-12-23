import { Readable } from 'node:stream';
import { createInflateRaw } from 'node:zlib';

/** The City packs each year as a zip with one CSV in it, so the first entry is all there is to read. */
export function firstEntry(zip: Buffer): Readable {
  if (zip.length < 30 || zip.readUInt32LE(0) !== 0x04034b50)
    throw new Error('not a zip file');
  const method = zip.readUInt16LE(8);
  if (method !== 8) throw new Error(`zip method ${method} is not supported`);
  const start = 30 + zip.readUInt16LE(26) + zip.readUInt16LE(28);
  return Readable.from([zip.subarray(start)]).pipe(createInflateRaw());
}

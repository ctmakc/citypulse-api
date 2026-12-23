export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export type FileMime = 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';

/** Judges a file by its first bytes. The name and the type sent by a browser prove nothing. */
export function kindOf(b: Uint8Array): FileMime | null {
  const at = (from: number, text: string) => Buffer.from(b.subarray(from, from + text.length)).toString('latin1') === text;
  if (at(0, '%PDF-')) return 'application/pdf';
  if (at(0, '\x89PNG\r\n\x1a\n')) return 'image/png';
  if (at(0, '\xff\xd8\xff')) return 'image/jpeg';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  return null;
}

/** A name that is safe to show and to put into a header. */
export function cleanName(name: string): string {
  // Multer reads names as latin1.
  const utf = Buffer.from(name, 'latin1').toString('utf8');
  const text = (utf.includes('\ufffd') ? name : utf).replace(/[\u0000-\u001f\u007f"\\/<>|:*?]/g, ' ').replace(/\s+/g, ' ').trim();
  return text.slice(-120) || 'file';
}

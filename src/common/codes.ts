import { randomInt } from 'crypto';

// No 0/O, 1/I/L, U: codes are read aloud and typed from paper.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** `PREFIX-XXXX-XXXX-XXXX` from a CSPRNG (12 chars, ~59 bits). The code is the
 *  only secret protecting a public lookup, so it must not be guessable. */
export function publicCode(prefix: string): string {
  const group = () =>
    Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${prefix}-${group()}-${group()}-${group()}`;
}

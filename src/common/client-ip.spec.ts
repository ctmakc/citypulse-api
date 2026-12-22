import { clientIp } from './client-ip';

const req = (key?: string) => ({ ip: '10.0.0.1', headers: { 'x-client-ip': '203.0.113.7', 'x-proxy-key': key } });

describe('visitor address', () => {
  it('comes from the site when the key matches', () => {
    expect(clientIp(req('secret-key'), 'secret-key')).toBe('203.0.113.7');
  });
  it.each([
    ['the key is wrong', 'other-key1', 'secret-key'],
    ['the key is missing', undefined, 'secret-key'],
    ['the server has no key', 'secret-key', undefined],
    ['both are empty', '', ''],
  ])('is the connection itself when %s', (_n, given, key) => {
    expect(clientIp(req(given), key)).toBe('10.0.0.1');
  });
});

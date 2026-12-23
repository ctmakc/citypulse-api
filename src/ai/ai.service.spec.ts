import type { PrismaService } from '../prisma/prisma.service';
import { AiLimitError, AiService, AiUnavailableError, PICTURE_PROVIDERS, TEXT_PROVIDERS } from './ai.service';
import { readLocally } from './local-reader';

jest.mock('./local-reader');
const local = jest.mocked(readLocally);

const reply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
const refuse = (status: number) => new Response('SECRET WORDS OF A FILE', { status });
const timeout = () => Promise.reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
const PICTURE = new Uint8Array([1, 2, 3]);

describe('AiService', () => {
  const env = { ...process.env };
  const fetchMock = jest.fn();
  let used: Record<string, number>;
  let log: jest.SpyInstance;
  let ai: AiService;
  const asked = () => fetchMock.mock.calls.map(([, init]) => (JSON.parse((init as { body: string }).body) as { model: string }).model);

  beforeEach(() => {
    process.env = { ...env, GROQ_API_KEY: 'g', NVIDIA_API_KEY: 'n' };
    delete process.env.AI_TEST_URL;
    global.fetch = fetchMock.mockReset();
    local.mockReset().mockResolvedValue('');
    used = {};
    const upsert = ({ where: { day } }: { where: { day: string } }) => Promise.resolve({ day, count: (used[day] = (used[day] ?? 0) + 1) });
    ai = new AiService({ aiUsage: { upsert } } as unknown as PrismaService);
    log = jest.spyOn((ai as unknown as { logger: { warn: () => void } }).logger, 'warn').mockImplementation(() => undefined);
  });
  afterEach(() => { process.env = env; });

  it('never asks a Groq model that reads pictures about a text', () => {
    const groq = (list: typeof TEXT_PROVIDERS) => list.filter((p) => p.keyEnv === 'GROQ_API_KEY').map((p) => p.model);
    expect(groq(TEXT_PROVIDERS).filter((m) => groq(PICTURE_PROVIDERS).includes(m))).toEqual([]);
    expect(PICTURE_PROVIDERS.length).toBeGreaterThanOrEqual(2);
  });

  it('answers about a picture within a minute even when every model is silent', () => {
    expect(PICTURE_PROVIDERS.reduce((sum, p) => sum + p.timeoutMs, 0)).toBeLessThanOrEqual(60000);
  });

  it.each([
    ['429', () => Promise.resolve(refuse(429))],
    ['503', () => Promise.resolve(refuse(503))],
    ['a reply that is not JSON', () => Promise.resolve(new Response('<html>SECRET WORDS OF A FILE'))],
    ['an empty reply', () => Promise.resolve(reply(' '))],
    ['a timeout', timeout],
  ])('gives the picture to the next model after %s, and the log has no word of the file', async (_, fail) => {
    fetchMock.mockImplementationOnce(fail).mockResolvedValueOnce(reply('SITE PLAN\nRear yard 4.8 m'));
    const seen = await ai.readPicture('copy', 'image/jpeg', PICTURE);
    expect(seen).toEqual({ text: 'SITE PLAN\nRear yard 4.8 m', provider: PICTURE_PROVIDERS[1].name, model: PICTURE_PROVIDERS[1].model });
    expect(asked()).toEqual(PICTURE_PROVIDERS.slice(0, 2).map((p) => p.model));
    expect(log).toHaveBeenCalledTimes(1);
    expect(local).not.toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/SECRET|Rear yard/);
  });

  it.each([
    ['429', () => Promise.resolve(refuse(429))],
    ['503', () => Promise.resolve(refuse(503))],
    ['a reply without an object', () => Promise.resolve(reply('SECRET WORDS OF A FILE'))],
    ['a timeout', timeout],
  ])('gives the text to the next model after %s', async (_, fail) => {
    fetchMock.mockImplementationOnce(fail).mockResolvedValueOnce(reply('{"numbers":[]}'));
    expect(await ai.completeJson('sort', 'text')).toMatchObject({ json: { numbers: [] }, provider: TEXT_PROVIDERS[1].name });
    expect(JSON.stringify(log.mock.calls)).not.toContain('SECRET');
  });

  it.each([['refuses', '200'], ['is over its daily count', '0']])('reads the picture on this server when every model %s', async (_, limit) => {
    process.env.AI_DAILY_PICTURE_LIMIT = limit;
    fetchMock.mockImplementation(() => Promise.resolve(refuse(503)));
    local.mockResolvedValue('Rear yard 4.8 m');
    await expect(ai.readPicture('copy', 'image/png', PICTURE)).resolves.toEqual({ text: 'Rear yard 4.8 m', provider: 'this server', model: 'tesseract' });
  });

  it('gives up on a picture when the reader on this server fails too', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(refuse(503)));
    local.mockRejectedValue(new Error('spawn tesseract ENOENT'));
    await expect(ai.readPicture('copy', 'image/png', PICTURE)).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('says that no model answered only after every one refused', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(refuse(429)));
    await expect(ai.readPicture('copy', 'image/png', PICTURE)).rejects.toBeInstanceOf(AiUnavailableError);
    expect(asked()).toEqual(PICTURE_PROVIDERS.map((p) => p.model));
    await expect(ai.completeJson('sort', 'text')).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('counts texts and pictures apart: texts at their limit leave pictures readable', async () => {
    process.env.AI_DAILY_LIMIT = '1';
    fetchMock.mockImplementation(() => Promise.resolve(reply('{"a":1}')));
    await ai.completeJson('sort', 'text');
    await expect(ai.completeJson('sort', 'text')).rejects.toBeInstanceOf(AiLimitError);
    await expect(ai.readPicture('copy', 'image/png', PICTURE)).resolves.toMatchObject({ provider: PICTURE_PROVIDERS[0].name });
    expect(Object.keys(used)).toHaveLength(2);
  });

  it('asks a second question to another model first', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(reply('{"a":1}')));
    expect((await ai.completeJson('sort', 'text', TEXT_PROVIDERS[0].name)).provider).toBe(TEXT_PROVIDERS[1].name);
  });

  it('goes to the test address only outside production', async () => {
    process.env.AI_TEST_URL = 'http://stand/';
    fetchMock.mockImplementation(() => Promise.resolve(reply('{"a":1}')));
    await ai.completeJson('sort', 'text');
    process.env.NODE_ENV = 'production';
    await ai.completeJson('sort', 'text');
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['http://stand/', TEXT_PROVIDERS[0].url]);
  });
});

import { Injectable, Logger } from '@nestjs/common';
import { readLocally } from './local-reader';
import { PrismaService } from '../prisma/prisma.service';

export class AiLimitError extends Error {}
export class AiUnavailableError extends Error {}

interface Provider {
  name: string;
  url: string;
  model: string;
  keyEnv: string;
  extra?: Record<string, unknown>;
  timeoutMs: number;
}

const GROQ = { url: 'https://api.groq.com/openai/v1/chat/completions', keyEnv: 'GROQ_API_KEY' };
const NVIDIA = { url: 'https://integrate.api.nvidia.com/v1/chat/completions', keyEnv: 'NVIDIA_API_KEY' };

/**
 * OpenAI-compatible providers, tried in order. Free quotas: see README. Groq counts 100 requests a day for each model apart,
 * so the model that reads pictures is never asked about a text.
 */
export const TEXT_PROVIDERS: Provider[] = [
  { ...GROQ, name: 'Groq', model: 'openai/gpt-oss-120b', extra: { reasoning_effort: 'low' }, timeoutMs: 15000 },
  { ...GROQ, name: 'Groq small', model: 'openai/gpt-oss-20b', extra: { reasoning_effort: 'low' }, timeoutMs: 15000 },
  { ...NVIDIA, name: 'NVIDIA', model: 'nvidia/nemotron-3.5-super-vl-120b-a12b', timeoutMs: 45000 },
];

/**
 * The applicant watches the form while a picture is read: 20 seconds each, and the reader on this server comes last (local-reader.ts).
 * Other NVIDIA models that see pictures are closed to this key or answer after a minute (measured 23 December 2026).
 */
export const PICTURE_PROVIDERS: Provider[] = [
  { ...GROQ, name: 'Groq Qwen', model: 'qwen/qwen3.8-27b', extra: { reasoning_effort: 'none' }, timeoutMs: 20000 },
  { ...NVIDIA, name: 'NVIDIA', model: 'nvidia/nemotron-3.5-super-vl-120b-a12b', timeoutMs: 20000 },
];

/** Tests answer for the models themselves: test/stand.mjs. Never in production. */
const testUrl = () => (process.env.NODE_ENV === 'production' ? undefined : process.env.AI_TEST_URL);

type Kind = 'text' | 'picture';

export interface AiJson {
  json: Record<string, unknown>;
  provider: string;
  model: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private prisma: PrismaService) {}

  /** Pictures have a count of their own: a day full of texts leaves it untouched. */
  private limitOf(kind: Kind): number {
    return kind === 'picture' ? Number(process.env.AI_DAILY_PICTURE_LIMIT ?? 200) : Number(process.env.AI_DAILY_LIMIT ?? 200);
  }

  /** Count the call first, so parallel requests cannot overshoot the cap. */
  private async takeQuota(kind: Kind): Promise<void> {
    const date = new Date().toISOString().slice(0, 10);
    const day = kind === 'picture' ? `${date} pictures` : date;
    const row = await this.prisma.aiUsage.upsert({
      where: { day },
      create: { day, count: 1 },
      update: { count: { increment: 1 } },
    });
    const limit = this.limitOf(kind);
    if (row.count > limit) throw new AiLimitError(`Daily limit of ${limit} model calls for a ${kind} reached`);
  }

  /** `last` moves one provider to the end: a second question goes to another model first. */
  async completeJson(system: string, user: string, last?: string): Promise<AiJson> {
    const providers = TEXT_PROVIDERS.filter((p) => process.env[p.keyEnv]).sort((a, b) => Number(a.name === last) - Number(b.name === last));
    const { result, provider } = await this.ask('text', providers, system, user, (text) => {
      const json = parseJsonObject(text);
      if (!json) throw new Error('reply is not a JSON object');
      return json;
    });
    return { json: result, provider: provider.name, model: provider.model };
  }

  /** The text of a picture. When one model refuses, the picture goes to the next, and in the end to the reader on this server. */
  async readPicture(system: string, mime: string, data: Uint8Array): Promise<{ text: string; provider: string; model: string }> {
    const providers = PICTURE_PROVIDERS.filter((p) => process.env[p.keyEnv]);
    const url = `data:${mime};base64,${Buffer.from(data).toString('base64')}`;
    try {
      const { result, provider } = await this.ask('picture', providers, system, [{ type: 'image_url', image_url: { url } }], (text) => {
        // A picture without text is answered with NONE. An empty reply is a failure, and the next model gets the picture.
        if (!text.trim()) throw new Error('empty reply');
        return text.trim();
      });
      return { text: result, provider: provider.name, model: provider.model };
    } catch (refused) {
      const text = await readLocally(data).catch((err: Error) => {
        this.logger.warn(`The reader on this server failed on a picture: ${err.message}`);
        return '';
      });
      if (!text) throw refused;
      return { text, provider: 'this server', model: 'tesseract' };
    }
  }

  private async ask<T>(kind: Kind, providers: Provider[], system: string, content: unknown, parse: (text: string) => T): Promise<{ result: T; provider: Provider }> {
    if (!providers.length) throw new AiUnavailableError('No model key configured');
    await this.takeQuota(kind);
    for (const p of providers) {
      try {
        const res = await fetch(testUrl() ?? p.url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env[p.keyEnv]}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: p.model,
            temperature: 0,
            max_tokens: 2500,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content },
            ],
            ...p.extra,
          }),
          signal: AbortSignal.timeout(p.timeoutMs),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        // The parser's own message quotes the reply, and replies stay out of the log.
        const data = (await res.json().catch(() => {
          throw new Error('reply is not JSON');
        })) as { choices?: { message?: { content?: string } }[] } | null;
        return { result: parse(data?.choices?.[0]?.message?.content ?? ''), provider: p };
      } catch (err) {
        this.logger.warn(`${p.name} failed on a ${kind}: ${(err as Error).message}`);
      }
    }
    throw new AiUnavailableError('All model providers failed');
  }
}

export function parseJsonObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const v: unknown = JSON.parse(text.slice(start, end + 1));
    return v && typeof v === 'object' && !Array.isArray(v)
      ? (v as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

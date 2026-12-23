import { Injectable, Logger } from '@nestjs/common';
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
  /** Reads pictures too. */
  sees?: boolean;
}

/** OpenAI-compatible providers, tried in order. Free quotas: see README. */
const PROVIDERS: Provider[] = [
  {
    name: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'openai/gpt-oss-120b',
    keyEnv: 'GROQ_API_KEY',
    extra: { reasoning_effort: 'low' },
    timeoutMs: 15000,
  },
  {
    // Its free daily quota is counted apart from the first model's.
    name: 'Groq Qwen',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'qwen/qwen3.8-27b',
    keyEnv: 'GROQ_API_KEY',
    extra: { reasoning_effort: 'none' },
    timeoutMs: 20000,
    sees: true,
  },
  {
    name: 'NVIDIA',
    url: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    keyEnv: 'NVIDIA_API_KEY',
    timeoutMs: 45000,
    sees: true,
  },
];

export interface AiJson {
  json: Record<string, unknown>;
  provider: string;
  model: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private prisma: PrismaService) {}

  private get dailyLimit(): number {
    return Number(process.env.AI_DAILY_LIMIT ?? 200);
  }

  /** Count the call first, so parallel requests cannot overshoot the cap. */
  private async takeQuota(): Promise<void> {
    const day = new Date().toISOString().slice(0, 10);
    const row = await this.prisma.aiUsage.upsert({
      where: { day },
      create: { day, count: 1 },
      update: { count: { increment: 1 } },
    });
    if (row.count > this.dailyLimit) {
      throw new AiLimitError(`Daily model limit of ${this.dailyLimit} reached`);
    }
  }

  /** `last` moves one provider to the end: a second question goes to another model first. */
  async completeJson(system: string, user: string, last?: string): Promise<AiJson> {
    const providers = PROVIDERS.filter((p) => process.env[p.keyEnv]).sort((a, b) => Number(a.name === last) - Number(b.name === last));
    const { result, provider } = await this.ask(providers, system, user, (text) => {
      const json = parseJsonObject(text);
      if (!json) throw new Error('reply is not a JSON object');
      return json;
    });
    return { json: result, provider: provider.name, model: provider.model };
  }

  /** The text a model sees in a picture. */
  async readPicture(system: string, mime: string, data: Uint8Array): Promise<{ text: string; provider: string; model: string }> {
    const providers = PROVIDERS.filter((p) => p.sees && process.env[p.keyEnv]);
    const url = `data:${mime};base64,${Buffer.from(data).toString('base64')}`;
    const { result, provider } = await this.ask(providers, system, [{ type: 'image_url', image_url: { url } }], (text) => text.trim());
    return { text: result, provider: provider.name, model: provider.model };
  }

  private async ask<T>(providers: Provider[], system: string, content: unknown, parse: (text: string) => T): Promise<{ result: T; provider: Provider }> {
    if (!providers.length) throw new AiUnavailableError('No model key configured');
    await this.takeQuota();
    for (const p of providers) {
      try {
        const res = await fetch(p.url, {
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
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        return { result: parse(data.choices?.[0]?.message?.content ?? ''), provider: p };
      } catch (err) {
        this.logger.warn(`${p.name} failed: ${(err as Error).message}`);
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

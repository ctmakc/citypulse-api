import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  const adapter = new PrismaPg({ connectionString: url });
  return new PrismaClient({ adapter } as any);
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    const adapter = new PrismaPg({ connectionString: url });
    // Creating or deleting a demo city touches 14 tables: 5 s is too tight on a busy server.
    super({ adapter, transactionOptions: { maxWait: 10_000, timeout: 20_000 } } as any);
  }

  async onModuleInit() {
    await this.$connect();
  }
}

// keep unused import happy in ESLint
void createPrismaClient;

// Loads the by-law investigation file by hand: npx ts-node scripts/load-bylaw.ts   (DATABASE_URL required)
import { BylawLoader } from '../src/bylaw/bylaw.loader';
import { PrismaService } from '../src/prisma/prisma.service';

async function main() {
  const prisma = new PrismaService();
  console.log(await new BylawLoader(prisma).load(), 'entries');
  await prisma.$disconnect();
}
void main();

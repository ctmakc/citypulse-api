// Loads the pothole reports, corners and traffic counts by hand: npx ts-node scripts/load-roads.ts   (DATABASE_URL required)
import { RoadsLoader } from '../src/roads/roads.loader';
import { PrismaService } from '../src/prisma/prisma.service';

async function main() {
  const prisma = new PrismaService();
  console.log(await new RoadsLoader(prisma).load(), 'reports');
  await prisma.$disconnect();
}
void main();

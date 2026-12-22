import { GoneException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';

/** Public submissions name their city; refuse unknown and expired ones. */
export async function assertOpenTenant(prisma: PrismaService, tenantId: string): Promise<void> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { expiresAt: true },
  });
  if (!tenant) throw new NotFoundException('City not found');
  if (tenant.expiresAt && tenant.expiresAt < new Date()) {
    throw new GoneException('This demo city has expired');
  }
}

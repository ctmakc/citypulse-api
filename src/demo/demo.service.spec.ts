import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../prisma/prisma.service';
import { DemoService } from './demo.service';

describe('DemoService.purge', () => {
  it('never deletes a tenant that is not a demo', async () => {
    const prisma = {
      tenant: { findFirst: jest.fn().mockResolvedValue(null), delete: jest.fn() },
      $transaction: jest.fn(),
    };
    const service = new DemoService(prisma as unknown as PrismaService, {} as JwtService);
    await service.purge('meridian-tenant-id');
    expect(prisma.tenant.findFirst).toHaveBeenCalledWith({ where: { id: 'meridian-tenant-id', demo: true } });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.tenant.delete).not.toHaveBeenCalled();
  });
});

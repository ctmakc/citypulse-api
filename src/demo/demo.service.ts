import { randomBytes, randomUUID } from 'crypto';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Cron } from '@nestjs/schedule';
import { Prisma, UserRole } from '@prisma/client';
import { publicCode } from '../common/codes';
import { letter } from '../permits/letters';
import { runCheck } from '../permits/permit-check';
import { PrismaService } from '../prisma/prisma.service';
import { ALERTS, ASSETS, PERMITS, PROJECTS, REPORTS, WORK_ORDERS } from './demo-data';

const HOUR = 3_600_000;
const LIFETIME_HOURS = 24;
const MAX_LIVE = 500;
const CITY = 'City of Meridian (demo)';

/** Every visitor gets their own demo city, so tenant isolation keeps visitors
 *  out of each other's data. Expired cities are deleted hourly. */
@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async createSession() {
    const live = await this.prisma.tenant.count({ where: { demo: true } });
    if (live >= MAX_LIVE) {
      throw new ServiceUnavailableException('The demo is busy. Please try again in an hour.');
    }
    const tenantId = randomUUID();
    const userId = randomUUID();
    const expiresAt = new Date(Date.now() + LIFETIME_HOURS * HOUR);
    const user = {
      id: userId,
      email: `clerk@${tenantId.slice(0, 8)}.demo.invalid`,
      name: 'Demo clerk',
      role: UserRole.CITY_MANAGER,
    };
    const ago = (h: number) => new Date(Date.now() - h * HOUR);
    const target = (hoursAgo: number) => new Date(Date.now() + (96 - hoursAgo) * HOUR);
    const reportIds = REPORTS.map(() => randomUUID());

    await this.prisma.$transaction([
      this.prisma.tenant.create({
        data: { id: tenantId, name: CITY, demo: true, expiresAt },
      }),
      this.prisma.user.create({
        // Not a bcrypt hash: password login to a demo account is impossible.
        data: { ...user, tenantId, department: 'Planning', passwordHash: `!${randomBytes(16).toString('hex')}` },
      }),
      this.prisma.asset.createMany({
        data: ASSETS.map(([externalId, type, name, district, department, condition, riskLevel, lat, lng]) => ({
          id: `${externalId}-${tenantId}`, tenantId, externalId, type, name, district, department,
          condition, riskLevel, locationLat: lat, locationLng: lng,
        })),
      }),
      this.prisma.alert.createMany({ data: ALERTS.map((a) => ({ ...a, tenantId })) }),
      this.prisma.capitalProject.createMany({ data: PROJECTS.map((p) => ({ ...p, tenantId })) }),
      this.prisma.report311.createMany({
        data: REPORTS.map(({ hoursAgo, ...r }, i) => ({
          ...r, id: reportIds[i], tenantId, trackingCode: publicCode('311'),
          createdAt: ago(hoursAgo), slaDeadline: target(hoursAgo),
        })),
      }),
      this.prisma.workOrder.createMany({
        data: WORK_ORDERS.map(({ asset, report, dueInDays = 0, ...w }) => {
          const at = REPORTS.findIndex((r) => r.category === report);
          return {
            ...w, tenantId,
            assetId: asset ? `${asset}-${tenantId}` : null,
            reportId: at < 0 ? null : reportIds[at],
            dueDate: at < 0 ? new Date(Date.now() + dueInDays * 24 * HOUR) : target(REPORTS[at].hoursAgo),
          };
        }),
      }),
      ...PERMITS.map(({ hoursAgo, ...p }) => {
        const reference = publicCode(p.kind ? 'BP' : 'MV');
        return this.prisma.permitApplication.create({
          data: {
            ...p, tenantId, sample: true, reference, checkStatus: 'SAMPLE',
            createdAt: ago(hoursAgo),
            measurements: p.measurements as Prisma.InputJsonValue,
            check: runCheck({ ...p, septic: false, condo: false }) as unknown as Prisma.InputJsonValue,
            events: { create: { type: 'SUBMITTED', actor: 'Applicant', createdAt: ago(hoursAgo), letter: letter('RECEIVED', { reference, address: p.address, createdAt: ago(hoursAgo), kind: p.kind }, CITY) as unknown as Prisma.InputJsonValue } },
          },
        });
      }),
    ]);

    return {
      access_token: this.jwt.sign(
        { sub: userId, tenantId, email: user.email, role: user.role },
        { expiresIn: `${LIFETIME_HOURS}h` },
      ),
      tenantId,
      expiresAt,
      user,
    };
  }

  @Cron('0 7 * * * *')
  async purgeExpired(): Promise<number> {
    const expired = await this.prisma.tenant.findMany({
      where: { demo: true, expiresAt: { lt: new Date() } },
      select: { id: true },
      take: 200,
    });
    for (const { id } of expired) await this.purge(id);
    if (expired.length) this.logger.log(`Deleted ${expired.length} expired demo cities`);
    return expired.length;
  }

  /** Deletes one demo city. The `demo: true` filter protects real tenants. */
  async purge(tenantId: string): Promise<void> {
    const tenant = await this.prisma.tenant.findFirst({ where: { id: tenantId, demo: true } });
    if (!tenant) return;
    const where = { tenantId };
    await this.prisma.$transaction([
      this.prisma.workOrder.deleteMany({ where }),
      this.prisma.report311.deleteMany({ where }),
      this.prisma.permitFile.deleteMany({ where }),
      this.prisma.permitApplication.deleteMany({ where }),
      this.prisma.inspection.deleteMany({ where }),
      this.prisma.incident.deleteMany({ where }),
      this.prisma.asset.deleteMany({ where }),
      this.prisma.alert.deleteMany({ where }),
      this.prisma.capitalProject.deleteMany({ where }),
      this.prisma.agentRun.deleteMany({ where }),
      this.prisma.environmentalReading.deleteMany({ where }),
      this.prisma.trafficReading.deleteMany({ where }),
      this.prisma.auditLog.deleteMany({ where }),
      this.prisma.user.deleteMany({ where }),
      this.prisma.tenant.delete({ where: { id: tenantId } }),
    ]);
  }
}

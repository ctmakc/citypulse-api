import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtPayload } from '../decorators/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: {
    sub: string;
    tenantId: string;
    email: string;
    role: string;
  }): Promise<JwtPayload> {
    // Role and tenant come from the database, so a changed role, a deleted user
    // or an expired demo city takes effect at once.
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { role: true, email: true, tenantId: true, tenant: { select: { expiresAt: true } } },
    });
    if (!user || (user.tenant.expiresAt && user.tenant.expiresAt < new Date())) {
      throw new UnauthorizedException('Session has ended');
    }
    return {
      userId: payload.sub,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    };
  }
}

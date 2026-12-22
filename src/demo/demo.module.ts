import { Controller, Delete, HttpCode, Module, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthModule } from '../auth/auth.module';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DemoService } from './demo.service';

@ApiTags('demo')
@Controller('demo')
export class DemoController {
  constructor(private service: DemoService) {}

  @Post('session')
  @Throttle({ default: { ttl: 3_600_000, limit: 40 } })
  @ApiOperation({ summary: 'Create a private demo city for 24 hours (public)' })
  create() {
    return this.service.createSession();
  }

  @Delete('session')
  @HttpCode(204)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Delete my demo city now' })
  remove(@Request() req: { user: JwtPayload }) {
    return this.service.purge(req.user.tenantId);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [DemoController],
  providers: [DemoService],
})
export class DemoModule {}

import { Body, Controller, Get, HttpCode, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CasesService } from './cases.service';
import { SimilarDto } from './dto/similar.dto';

@ApiTags('cases')
@Controller('cases')
export class CasesController {
  constructor(private service: CasesService) {}

  @Get('sources')
  @ApiOperation({ summary: 'Where the decisions come from: licence, count, date (public)' })
  sources() {
    return this.service.sources();
  }

  @Post('similar')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({ summary: 'Past decisions close to the requested variances (public)' })
  similar(@Body() dto: SimilarDto) {
    return this.service.similar(dto);
  }

  @Get('for-permit/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Past decisions for the standards an application does not meet (city staff)' })
  forPermit(@Request() req: { user: JwtPayload }, @Param('id') id: string) {
    return this.service.forPermit(req.user.tenantId, id);
  }
}

import { Body, Controller, Get, HttpCode, Param, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CasesService } from './cases.service';
import { FindStandardDto, SimilarDto, StandardsDto } from './dto/similar.dto';

@ApiTags('cases')
@Controller('cases')
export class CasesController {
  constructor(private service: CasesService) {}

  @Get('sources')
  @ApiOperation({ summary: 'Where the decisions come from: licence, count, date (public)' })
  sources() {
    return this.service.sources();
  }

  @Get('standards')
  @ApiOperation({ summary: 'Standards named in earlier files of a city, with the number of files (public)' })
  standards(@Query() dto: StandardsDto) {
    return this.service.standards(dto);
  }

  @Post('standards/find')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({ summary: 'The standard behind each requested number, or "not found" when earlier files do not settle it (public)' })
  findStandards(@Body() dto: FindStandardDto) {
    return this.service.findStandards(dto);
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

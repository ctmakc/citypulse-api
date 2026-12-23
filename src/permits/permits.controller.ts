import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Request,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ConfirmDto, CreatePermitDto, DecisionDto, ReferenceParam, RespondDto } from './dto/permit.dto';
import { BUILDING_KINDS, CONDITIONS, KIND_NAME, QUESTIONS, documentsOf, reviewTime } from './building';
import { DEPARTMENTS, STAGES } from './inspections';
import { DOCUMENT_RULES, RULESET, zoningRules } from './permit-rules';
import { FIRST_LOT, HOUSE_NAME, LOT_QUESTION_TEXT, ZONES, housesOf, ZONE_CODES } from './zones';
import { PermitsService } from './permits.service';

const HOUR = 3_600_000;
type Req = { user: JwtPayload };

@ApiTags('permits')
@Controller('permits')
export class PermitsController {
  constructor(private service: PermitsService) {}

  @Get('ruleset')
  @ApiOperation({ summary: 'Rules and documents the check uses (public)' })
  ruleset() {
    return {
      ...RULESET, zoning: zoningRules(FIRST_LOT).rules.map(({ relaxed: _relaxed, strict: _strict, ...r }) => r),
      zones: ZONES, houses: HOUSE_NAME, housesByZone: Object.fromEntries(ZONE_CODES.map((z) => [z, housesOf(z)])), lotQuestions: LOT_QUESTION_TEXT, documents: DOCUMENT_RULES, questions: QUESTIONS, inspections: STAGES, departments: DEPARTMENTS,
      building: BUILDING_KINDS.map((kind) => ({ kind, name: KIND_NAME[kind], review: reviewTime(kind), documents: documentsOf(kind).map(({ titles: _titles, ...d }) => ({ ...d, whenText: CONDITIONS[d.when] })) })),
    };
  }

  @Post()
  @Throttle({ default: { ttl: HOUR, limit: 30 } })
  @ApiOperation({ summary: 'Submit an application (public)' })
  submit(@Body() dto: CreatePermitDto) {
    return this.service.submit(dto);
  }

  @Get('track/:reference')
  @Throttle({ default: { ttl: 60_000, limit: 240 } })
  @ApiOperation({ summary: 'Status by reference number (public; the number is the secret)' })
  track(@Param() p: ReferenceParam) {
    return this.service.track(p.reference);
  }

  @Get('track/:reference/decision.pdf')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({ summary: 'The decision as a PDF (public, by reference)' })
  async decisionFile(@Param() { reference }: ReferenceParam): Promise<StreamableFile> {
    const { name, data } = await this.service.decisionFile(reference);
    return new StreamableFile(data, { type: 'application/pdf', disposition: `inline; filename="${name}"` });
  }

  @Post('track/:reference/respond')
  @HttpCode(200)
  @Throttle({ default: { ttl: HOUR, limit: 30 } })
  @ApiOperation({ summary: 'Answer an information request (public; the number is the secret)' })
  respond(@Param() p: ReferenceParam, @Body() dto: RespondDto) {
    return this.service.respond(p.reference, dto);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  list(@Request() req: Req) {
    return this.service.list(req.user.tenantId);
  }

  @Get('stats')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  stats(@Request() req: Req) {
    return this.service.stats(req.user.tenantId);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  get(@Request() req: Req, @Param('id') id: string) {
    return this.service.get(req.user.tenantId, id);
  }

  @Post(':id/decision')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITY_MANAGER, UserRole.OWNER)
  @ApiOperation({ summary: 'Record the decision of a person' })
  decide(@Request() req: Req, @Param('id') id: string, @Body() dto: DecisionDto) {
    return this.service.decide(req.user.tenantId, id, req.user.userId, dto);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITY_MANAGER, UserRole.OWNER)
  @ApiOperation({ summary: 'A clerk settles doubtful files and numbers; the comparison runs again' })
  confirm(@Request() req: Req, @Param('id') id: string, @Body() dto: ConfirmDto) {
    return this.service.confirm(req.user.tenantId, id, req.user.userId, dto);
  }

  @Post(':id/complete')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITY_MANAGER, UserRole.OWNER)
  @ApiOperation({ summary: 'A clerk accepts a building permit application as complete; the time for the decision starts' })
  complete(@Request() req: Req, @Param('id') id: string) {
    return this.service.complete(req.user.tenantId, id, req.user.userId);
  }

  @Post(':id/recheck')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITY_MANAGER, UserRole.OWNER)
  recheck(@Request() req: Req, @Param('id') id: string) {
    return this.service.recheck(req.user.tenantId, id);
  }
}

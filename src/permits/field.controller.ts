import { Body, Controller, HttpCode, Param, Post, Request, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { AskDepartmentDto, InspectionParam, InspectionResultDto, OpinionDto, RequestInspectionDto, ScheduleDto } from './dto/field.dto';
import { ReferenceParam } from './dto/permit.dto';
import { FieldService } from './field.service';

type Req = { user: JwtPayload };

@ApiTags('permits')
@Controller('permits')
export class FieldController {
  constructor(private field: FieldService) {}

  @Post('track/:reference/inspections')
  @HttpCode(200)
  @Throttle({ default: { ttl: 3_600_000, limit: 40 } })
  @ApiOperation({ summary: 'Ask for an inspection (public; the number is the secret)' })
  request(@Param() p: ReferenceParam, @Body() dto: RequestInspectionDto) {
    return this.field.request(p.reference, dto);
  }
}

@ApiTags('permits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CITY_MANAGER, UserRole.OWNER)
@Controller('permits/:id')
export class FieldStaffController {
  constructor(private field: FieldService) {}

  @Post('inspections')
  @HttpCode(200)
  add(@Request() { user }: Req, @Param('id') id: string, @Body() dto: ScheduleDto) {
    return this.field.add(user.tenantId, id, user.userId, dto);
  }

  @Post('inspections/:itemId/schedule')
  @HttpCode(200)
  schedule(@Request() { user }: Req, @Param() p: InspectionParam, @Body() dto: ScheduleDto) {
    return this.field.schedule(user.tenantId, p.id, p.itemId, user.userId, dto);
  }

  @Post('inspections/:itemId/result')
  @HttpCode(200)
  @ApiOperation({ summary: 'The checklist and the result of an inspection' })
  result(@Request() { user }: Req, @Param() p: InspectionParam, @Body() dto: InspectionResultDto) {
    return this.field.result(user.tenantId, p.id, p.itemId, user.userId, dto);
  }

  @Post('reviews')
  @HttpCode(200)
  @ApiOperation({ summary: 'Ask another department for an opinion' })
  ask(@Request() { user }: Req, @Param('id') id: string, @Body() dto: AskDepartmentDto) {
    return this.field.ask(user.tenantId, id, user.userId, dto);
  }

  @Post('reviews/:itemId/answer')
  @HttpCode(200)
  answer(@Request() { user }: Req, @Param() p: InspectionParam, @Body() dto: OpinionDto) {
    return this.field.answer(user.tenantId, p.id, p.itemId, user.userId, dto);
  }
}

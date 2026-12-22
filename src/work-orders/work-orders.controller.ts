import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CompleteWorkOrderDto } from './dto/complete-work-order.dto';
import { WorkOrdersService } from './work-orders.service';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { UpdateWorkOrderDto } from './dto/update-work-order.dto';
import { WorkOrderFiltersDto } from './dto/work-order-filters.dto';

/** Everyone who works on orders; READ_ONLY and COUNCIL only look. */
const CREW_ROLES = Object.values(UserRole).filter(
  (r) => r !== UserRole.READ_ONLY && r !== UserRole.COUNCIL,
);

@ApiTags('work-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('work-orders')
export class WorkOrdersController {
  constructor(private service: WorkOrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List all work orders for the tenant' })
  findAll(@Request() req: any, @Query() filters: WorkOrderFiltersDto) {
    return this.service.findAll(req.user.tenantId, filters);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get work order counts by status/priority' })
  getStats(@Request() req: any) {
    return this.service.getStats(req.user.tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single work order by ID' })
  @ApiParam({ name: 'id', description: 'Work Order UUID' })
  findById(@Request() req: any, @Param('id') id: string) {
    return this.service.findById(req.user.tenantId, id);
  }

  @Post()
  @Roles(...CREW_ROLES)
  @ApiOperation({ summary: 'Create a new work order' })
  create(@Request() req: any, @Body() dto: CreateWorkOrderDto) {
    return this.service.create(req.user.tenantId, dto);
  }

  @Post('from-alert/:alertId')
  @Roles(...CREW_ROLES)
  @ApiOperation({ summary: 'Create a work order linked to an existing alert' })
  @ApiParam({ name: 'alertId', description: 'Alert UUID' })
  fromAlert(@Request() req: any, @Param('alertId') alertId: string) {
    return this.service.fromAlert(req.user.tenantId, alertId);
  }

  @Patch(':id')
  @Roles(...CREW_ROLES)
  @ApiOperation({ summary: 'Update a work order' })
  @ApiParam({ name: 'id', description: 'Work Order UUID' })
  update(@Request() req: any, @Param('id') id: string, @Body() dto: UpdateWorkOrderDto) {
    return this.service.update(req.user.tenantId, id, dto);
  }

  @Patch(':id/complete')
  @Roles(...CREW_ROLES)
  @ApiOperation({ summary: 'Mark a work order as completed' })
  @ApiParam({ name: 'id', description: 'Work Order UUID' })
  complete(@Request() req: any, @Param('id') id: string, @Body() dto: CompleteWorkOrderDto) {
    return this.service.complete(req.user.tenantId, id, dto.note);
  }

  @Patch(':id/start')
  @Roles(...CREW_ROLES)
  @ApiOperation({ summary: 'Mark a work order as in progress' })
  start(@Request() req: any, @Param('id') id: string) {
    return this.service.start(req.user.tenantId, id);
  }
}

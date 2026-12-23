import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AddressDto } from '../bylaw/bylaw.controller';
import { RoadsService } from './roads.service';

@ApiTags('roads')
@Controller('roads')
export class RoadsController {
  constructor(private service: RoadsService) {}

  @Get('source')
  @ApiOperation({
    summary: 'The City of Toronto files behind the corner lookup (public)',
  })
  source() {
    return this.service.source();
  }

  /** A GET with the two streets only: when, how and what was damaged never reaches the server. */
  @Get('corner')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({
    summary:
      'Pothole reports and traffic counts the City of Toronto lists at a corner (public)',
  })
  corner(@Query() dto: AddressDto) {
    return this.service.corner(dto.q);
  }
}

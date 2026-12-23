import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AddressDto } from '../bylaw/bylaw.controller';
import { ParkingService } from './parking.service';

@ApiTags('parking')
@Controller('parking')
export class ParkingController {
  constructor(private service: ParkingService) {}

  /** A GET with the address only: what the driver writes about the notice never reaches the server. */
  @Get('address')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({
    summary:
      'Parking penalty notices the City of Mississauga lists at an address, by offence and year (public)',
  })
  address(@Query() dto: AddressDto) {
    return this.service.history(dto.q);
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { BylawService } from './bylaw.service';

export class AddressDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  q: string;
}

@ApiTags('bylaw')
@Controller('bylaw')
export class BylawController {
  constructor(private service: BylawService) {}

  @Get('source')
  @ApiOperation({
    summary:
      'The city file behind the address history: licence, date, size (public)',
  })
  source() {
    return this.service.source();
  }

  /** A GET with the address only: the resident's description of the problem never reaches the server. */
  @Get('address')
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  @ApiOperation({
    summary:
      'By-law investigations and orders the City of Toronto lists at an address (public)',
  })
  address(@Query() dto: AddressDto) {
    return this.service.history(dto.q);
  }
}

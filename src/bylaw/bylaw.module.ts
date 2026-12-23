import { Module } from '@nestjs/common';
import { BylawController } from './bylaw.controller';
import { BylawLoader } from './bylaw.loader';
import { BylawService } from './bylaw.service';

@Module({
  controllers: [BylawController],
  providers: [BylawService, BylawLoader],
  exports: [BylawLoader],
})
export class BylawModule {}

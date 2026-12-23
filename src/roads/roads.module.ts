import { Module } from '@nestjs/common';
import { RoadsController } from './roads.controller';
import { RoadsLoader } from './roads.loader';
import { RoadsService } from './roads.service';

@Module({
  controllers: [RoadsController],
  providers: [RoadsService, RoadsLoader],
  exports: [RoadsLoader],
})
export class RoadsModule {}

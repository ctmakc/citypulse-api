import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { PermitsController } from './permits.controller';
import { PermitsService } from './permits.service';

@Module({
  imports: [AiModule],
  controllers: [PermitsController],
  providers: [PermitsService],
})
export class PermitsModule {}

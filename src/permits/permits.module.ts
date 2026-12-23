import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { PermitFilesController } from './files/permit-files.controller';
import { PermitFilesService } from './files/permit-files.service';
import { PermitsController } from './permits.controller';
import { PermitsService } from './permits.service';

@Module({
  imports: [AiModule],
  controllers: [PermitFilesController, PermitsController],
  providers: [PermitsService, PermitFilesService],
})
export class PermitsModule {}

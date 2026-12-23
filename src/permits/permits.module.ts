import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { PermitFilesController } from './files/permit-files.controller';
import { PermitFilesService } from './files/permit-files.service';
import { FieldController, FieldStaffController } from './field.controller';
import { FieldService } from './field.service';
import { PermitsController } from './permits.controller';
import { PermitsService } from './permits.service';

@Module({
  imports: [AiModule],
  controllers: [PermitFilesController, FieldController, PermitsController, FieldStaffController],
  providers: [PermitsService, PermitFilesService, FieldService],
})
export class PermitsModule {}

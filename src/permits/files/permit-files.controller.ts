import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Post, Request, StreamableFile, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { JwtPayload } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { BatchParam, StagedFileParam, UploadDto } from '../dto/permit.dto';
import { MAX_FILE_BYTES } from './file-kind';
import { PermitFilesService } from './permit-files.service';

const HOUR = 3_600_000;

@ApiTags('permits')
@Controller('permits')
export class PermitFilesController {
  constructor(private files: PermitFilesService) {}

  @Post('files')
  @Throttle({ default: { ttl: HOUR, limit: 90 } })
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload one file for an application that is being filled in (public)' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 4, fieldSize: 200 } }))
  upload(@Body() dto: UploadDto, @UploadedFile() file: Express.Multer.File) {
    return this.files.upload(dto, file);
  }

  @Get('files/:batch')
  @Throttle({ default: { ttl: 60_000, limit: 240 } })
  @ApiOperation({ summary: 'What was read in the files of one upload form (public; the batch key is the secret)' })
  staged(@Param() p: BatchParam) {
    return this.files.staged(p.batch);
  }

  @Delete('files/:batch/:id')
  @HttpCode(204)
  @Throttle({ default: { ttl: HOUR, limit: 90 } })
  remove(@Param() p: StagedFileParam) {
    return this.files.removeStaged(p.batch, p.id);
  }

  @Get(':id/files/:fileId')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'The file itself, for staff of the same city' })
  async open(@Request() req: { user: JwtPayload }, @Param('id') id: string, @Param('fileId') fileId: string) {
    if (!id || !fileId) throw new BadRequestException();
    const file = await this.files.open(req.user.tenantId, id, fileId);
    return new StreamableFile(file.data, {
      type: file.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    });
  }
}

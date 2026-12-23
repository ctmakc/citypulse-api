import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DOCUMENT_RULES } from '../permit-rules';

const DOC_IDS = DOCUMENT_RULES.map((d) => d.id);
const trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class MeasurementsDto {
  @IsOptional() @IsNumber() @Min(0) @Max(500) rearYardM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(200) sideYardM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) lotCoveragePct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) heightM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(50) parkingSpaces?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) frontLandscapePct?: number;
}

/** A file uploaded before, and what the applicant says it is. */
export class ChosenFileDto {
  @IsUUID() id: string;
  @IsOptional() @IsIn(DOC_IDS) docId?: string | null;
}

export class UploadDto {
  @IsString() @Length(1, 64) tenantId: string;
  @IsUUID(4) batch: string;
}
export class BatchParam {
  @IsUUID(4) batch: string;
}
export class StagedFileParam extends BatchParam {
  @IsUUID() id: string;
}

export class CreatePermitDto {
  @IsString() @Length(1, 64) tenantId: string;
  @trim() @IsString() @Length(2, 120) applicantName: string;
  @trim() @IsString() @Length(5, 200) address: string;
  @trim() @IsString() @Length(30, 3000) proposal: string;
  @IsArray() @ArrayMaxSize(20) @IsIn(DOC_IDS, { each: true }) documents: string[];
  @IsOptional() @IsBoolean() septic?: boolean;
  @IsOptional() @IsBoolean() condo?: boolean;
  @IsOptional() @ValidateNested() @Type(() => MeasurementsDto) measurements?: MeasurementsDto;
  @IsOptional() @IsUUID(4) batch?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(15) @ValidateNested({ each: true }) @Type(() => ChosenFileDto) files?: ChosenFileDto[];
}

export class DecisionDto {
  @IsIn(['APPROVED', 'DECLINED', 'INFO_REQUESTED'])
  decision: 'APPROVED' | 'DECLINED' | 'INFO_REQUESTED';

  /** Shown to the applicant word for word. */
  @trim() @IsString() @Length(5, 2000) note: string;
}

export class RespondDto {
  @trim() @IsString() @Length(2, 2000) message: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsIn(DOC_IDS, { each: true }) documents?: string[];
  @IsOptional() @ValidateNested() @Type(() => MeasurementsDto) measurements?: MeasurementsDto;
  @IsOptional() @IsUUID(4) batch?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(15) @ValidateNested({ each: true }) @Type(() => ChosenFileDto) files?: ChosenFileDto[];
}

/** What a clerk settled after looking at the files. */
export class ConfirmDto {
  @IsOptional() @IsArray() @ArrayMaxSize(15) @ValidateNested({ each: true }) @Type(() => ChosenFileDto) files?: ChosenFileDto[];
  @IsOptional() @ValidateNested() @Type(() => MeasurementsDto) measurements?: MeasurementsDto;
}

export class ReferenceParam {
  @IsString() @MaxLength(32) reference: string;
}

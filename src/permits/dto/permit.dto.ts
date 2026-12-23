import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PERMIT_KINDS, QUESTIONS, type Answers, type PermitKind } from '../building';
import { ALL_DOCUMENT_IDS } from '../permit-rules';
import { HOUSES, ZONE_CODES, type House, type LotAnswer } from '../zones';

const ANSWER = ['yes', 'no', 'unsure'];
const DOC_IDS = ALL_DOCUMENT_IDS;
/** Keeps the known questions and answers, drops everything else. */
const toAnswers = ({ value }: { value: unknown }): Answers | undefined =>
  value && typeof value === 'object'
    ? Object.fromEntries(QUESTIONS.flatMap(({ id }) => { const a = (value as Record<string, unknown>)[id]; return a === 'yes' || a === 'no' || a === 'unsure' ? [[id, a]] : []; }))
    : undefined;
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
  @IsOptional() @IsNumber() @Min(0) @Max(500) frontYardM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(200) exteriorSideYardM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(2000) lotFrontageM?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(1000000) lotAreaM2?: number;
}

/** Zone and facts about the lot. "unknown" is a fair answer: a clerk finds the zone. */
export class LotDto {
  @IsIn([...ZONE_CODES, 'unknown']) zone: string;
  @IsOptional() @IsIn(HOUSES) house?: House;
  @IsOptional() @IsIn(ANSWER) lane?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) corner?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) path?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) transit?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) private_road?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) next_to_houses?: LotAnswer;
  @IsOptional() @IsIn(ANSWER) exception?: LotAnswer;
}

/** A file uploaded before, and what the applicant says it is. */
export class ChosenFileDto {
  @IsUUID() id: string;
  @IsOptional() @IsIn(DOC_IDS) docId?: string | null;
}

export class UploadDto {
  @IsString() @Length(1, 64) tenantId: string;
  @IsUUID(4) batch: string;
  @IsOptional() @IsIn(PERMIT_KINDS) kind?: PermitKind;
}
export class BatchParam {
  @IsUUID(4) batch: string;
}
export class StagedFileParam extends BatchParam {
  @IsUUID() id: string;
}

export class CreatePermitDto {
  @IsOptional() @IsIn(PERMIT_KINDS) kind?: PermitKind;
  @IsOptional() @Transform(toAnswers) @IsObject() answers?: Answers;
  @IsOptional() @IsObject() @ValidateNested() @Type(() => LotDto) lot?: LotDto;
  @IsString() @Length(1, 64) tenantId: string;
  @trim() @IsString() @Length(2, 120) applicantName: string;
  @trim() @IsString() @Length(5, 200) address: string;
  @trim() @IsString() @Length(30, 3000) proposal: string;
  @IsArray() @ArrayMaxSize(60) @IsIn(DOC_IDS, { each: true }) documents: string[];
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
  @IsOptional() @IsArray() @ArrayMaxSize(60) @IsIn(DOC_IDS, { each: true }) documents?: string[];
  @IsOptional() @ValidateNested() @Type(() => MeasurementsDto) measurements?: MeasurementsDto;
  @IsOptional() @IsUUID(4) batch?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(15) @ValidateNested({ each: true }) @Type(() => ChosenFileDto) files?: ChosenFileDto[];
}

/** What a clerk settled after looking at the files. */
export class ConfirmDto {
  @IsOptional() @IsObject() @ValidateNested() @Type(() => LotDto) lot?: LotDto;
  @IsOptional() @IsArray() @ArrayMaxSize(15) @ValidateNested({ each: true }) @Type(() => ChosenFileDto) files?: ChosenFileDto[];
  @IsOptional() @ValidateNested() @Type(() => MeasurementsDto) measurements?: MeasurementsDto;
}

export class ReferenceParam {
  @IsString() @MaxLength(32) reference: string;
}

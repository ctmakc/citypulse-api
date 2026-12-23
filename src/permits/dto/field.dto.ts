import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from 'class-validator';
import { DEPARTMENTS, MARKS, OPINIONS, SLOTS, STAGES, type Mark, type Opinion } from '../inspections';

const trim = () => Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
const STAGE_IDS = [...new Set(STAGES.map((s) => s.id))];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class InspectionParam {
  @IsUUID() id: string;
  @IsUUID() itemId: string;
}
export class RequestInspectionDto {
  @IsIn(STAGE_IDS) stage: string;
  @Matches(DAY) day: string;
}
export class ScheduleDto {
  /** Only for an inspection nobody asked for. */
  @IsOptional() @IsIn(STAGE_IDS) stage?: string;
  @Matches(DAY) day: string;
  @IsIn(SLOTS) slot: string;
  @trim() @IsString() @Length(2, 80) inspector: string;
}
export class InspectionResultDto {
  @IsArray() @ArrayMaxSize(10) @IsIn(MARKS, { each: true }) marks: Mark[];
  @IsOptional() @trim() @IsString() @MaxLength(1000) note?: string;
}
export class AskDepartmentDto {
  @IsIn(DEPARTMENTS) department: string;
  @trim() @IsString() @Length(5, 1000) question: string;
  @Matches(DAY) dueOn: string;
}
export class OpinionDto {
  @IsIn(OPINIONS) opinion: Opinion;
  @IsOptional() @trim() @IsString() @MaxLength(2000) comment?: string;
}

import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteWorkOrderDto {
  /** What was done. The resident who reported the problem sees this text. */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { KIND_KEYS, type Kind } from '../case-kinds';

const UNITS = ['m', 'm2', '%', 'spaces', 'storeys'];
const trim = () => Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

export class AskedVarianceDto {
  @IsIn(KIND_KEYS) kind: Kind;
  @IsNumber() @Min(0.01) @Max(100000) required: number;
  @IsNumber() @Min(0) @Max(100000) proposed: number;
  /** Which way the standard goes; by default taken from the kind. */
  @IsOptional() @IsIn(['min', 'max']) rule?: 'min' | 'max';
  /** By default taken from the kind: parking is counted in spaces, coverage in %. */
  @IsOptional() @IsIn(UNITS) unit?: string;
}

export class SimilarDto {
  @IsOptional() @trim() @IsString() @MaxLength(60) city?: string;
  @IsOptional() @trim() @IsString() @MaxLength(40) zone?: string;
  /** Street address: finds earlier files at the same place. Needs the city. */
  @IsOptional() @trim() @IsString() @MaxLength(200) address?: string;
  @IsOptional() @IsIn(['house', 'other']) building?: 'house' | 'other';
  /** Description of the work in plain words. */
  @IsOptional() @trim() @IsString() @MaxLength(3000) work?: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => AskedVarianceDto)
  variances: AskedVarianceDto[];
}

export class StandardsDto {
  @trim() @IsString() @MinLength(2) @MaxLength(60) city: string;
  @IsOptional() @IsIn(['house', 'other']) building?: 'house' | 'other';
}

export class RequestedNumberDto {
  @IsIn(KIND_KEYS) kind: Kind;
  @IsNumber() @Min(0) @Max(100000) proposed: number;
  @IsOptional() @IsIn(['min', 'max']) rule?: 'min' | 'max';
  @IsOptional() @IsIn(UNITS) unit?: string;
  /** The request in the applicant's words: tells the width of a parking space from its distance to the street. */
  @IsOptional() @trim() @IsString() @MaxLength(1000) text?: string;
}

export class FindStandardDto {
  @trim() @IsString() @MinLength(2) @MaxLength(60) city: string;
  @IsOptional() @trim() @IsString() @MaxLength(200) address?: string;
  @IsOptional() @IsIn(['house', 'other']) building?: 'house' | 'other';
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => RequestedNumberDto)
  requests: RequestedNumberDto[];
}

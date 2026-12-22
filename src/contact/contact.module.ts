import { Body, Controller, Module, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayMaxSize, IsArray, IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

export class ContactDto {
  @IsString() @Length(1, 160) name: string;
  @IsEmail() @MaxLength(200) email: string;
  @IsOptional() @IsString() @MaxLength(200) organization?: string;
  @IsOptional() @IsString() @MaxLength(200) role?: string;
  @IsOptional() @IsString() @MaxLength(100) regionType?: string;
  @IsOptional() @IsString() @MaxLength(100) population?: string;
  @IsOptional() @IsString() @MaxLength(5000) message?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) @MaxLength(100, { each: true }) topics?: string[];
}

@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private prisma: PrismaService) {}

  @Post()
  @Throttle({ default: { ttl: 3_600_000, limit: 10 } })
  @ApiOperation({ summary: 'Save a message from the contact form (public)' })
  async create(@Body() { name, email, organization, ...details }: ContactDto) {
    await this.prisma.contactMessage.create({
      data: { name, email, organization, details: { ...details } },
    });
    return { saved: true };
  }
}

@Module({ controllers: [ContactController] })
export class ContactModule {}

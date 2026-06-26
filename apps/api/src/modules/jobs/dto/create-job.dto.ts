import { IsOptional, IsString, MinLength } from 'class-validator';
import type { CreateJobRequest } from '@hashi/shared-types';

export class CreateJobDto implements CreateJobRequest {
  @IsString()
  @MinLength(20)
  description!: string;

  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() companyName?: string;
}

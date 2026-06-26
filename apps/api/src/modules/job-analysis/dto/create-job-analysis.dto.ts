import { IsOptional, IsString, IsUrl, MinLength } from 'class-validator';
import type { CreateJobAnalysisRequest } from '@hashi/shared-types';

export class CreateJobAnalysisDto implements CreateJobAnalysisRequest {
  @IsString()
  @MinLength(1)
  companyName!: string;

  @IsString()
  @MinLength(1)
  role!: string;

  @IsOptional()
  @IsUrl()
  applyLink?: string;
}

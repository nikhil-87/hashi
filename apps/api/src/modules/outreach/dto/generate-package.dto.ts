import { IsIn, IsOptional, IsString } from 'class-validator';
import type { GeneratePackageRequest, OutreachTone } from '@hashi/shared-types';

export class GeneratePackageDto implements GeneratePackageRequest {
  @IsString()
  targetId!: string;

  @IsString()
  personId!: string;

  @IsOptional()
  @IsIn(['professional', 'warm', 'concise', 'enthusiastic'])
  tone: OutreachTone = 'professional';
}

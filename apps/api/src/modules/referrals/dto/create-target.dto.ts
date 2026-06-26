import { IsOptional, IsString, MinLength } from 'class-validator';
import type { CreateReferralTargetRequest } from '@hashi/shared-types';

export class CreateReferralTargetDto implements CreateReferralTargetRequest {
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsString() companyName?: string;

  @IsString()
  @MinLength(1)
  role!: string;
}

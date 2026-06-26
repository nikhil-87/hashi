import { IsOptional, IsString, MinLength } from 'class-validator';

/**
 * Resume upload payload. Accepts raw text and/or base64 content so the demo
 * works without a multipart/file-upload dependency. Production can add a
 * multipart endpoint that maps to the same service method.
 */
export class UploadResumeDto {
  @IsString()
  fileName!: string;

  @IsOptional()
  @IsString()
  contentBase64?: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  text?: string;
}

import { Module } from '@nestjs/common';
import { AppConfig } from '../../common/config/app.config';
import { AiModule } from '../ai/ai.module';
import { AI_PROVIDER } from '../../core/ports/ai-provider.port';
import type { AIProvider } from '../../core/ports/ai-provider.port';
import { STORAGE_PROVIDER } from '../../core/ports/storage-provider.port';
import type { StorageProvider } from '../../core/ports/storage-provider.port';
import { RESUME_PARSER } from '../../core/ports/resume-parser.port';
import type { ResumeParser } from '../../core/ports/resume-parser.port';
import { ResumeService } from './resume.service';
import { ResumeController } from './resume.controller';
import { MemoryStorageProvider } from './storage/memory-storage.provider';
import { CloudinaryStorageProvider } from './storage/cloudinary-storage.provider';
import { LocalResumeParser } from './parsers/local-resume.parser';
import { AiResumeParser } from './parsers/ai-resume.parser';

/**
 * Binds storage and resume-parser ports via factories. Both are selected purely
 * from configuration, so swapping Cloudinary or the parser is a config change.
 */
@Module({
  imports: [AiModule],
  controllers: [ResumeController],
  providers: [
    ResumeService,
    {
      provide: STORAGE_PROVIDER,
      inject: [AppConfig],
      useFactory: (config: AppConfig): StorageProvider => {
        if (config.storageProvider === 'cloudinary') {
          return new CloudinaryStorageProvider(
            config.get('CLOUDINARY_CLOUD_NAME'),
            config.get('CLOUDINARY_API_KEY'),
            config.get('CLOUDINARY_API_SECRET'),
          );
        }
        return new MemoryStorageProvider();
      },
    },
    {
      provide: RESUME_PARSER,
      inject: [AppConfig, AI_PROVIDER],
      useFactory: (config: AppConfig, ai: AIProvider): ResumeParser => {
        if (config.resumeParser === 'gemini') return new AiResumeParser(ai);
        return new LocalResumeParser();
      },
    },
  ],
  exports: [ResumeService],
})
export class ResumeModule {}

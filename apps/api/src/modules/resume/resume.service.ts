import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Resume } from '@hashi/shared-types';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { STORAGE_PROVIDER } from '../../core/ports/storage-provider.port';
import type { StorageProvider } from '../../core/ports/storage-provider.port';
import { RESUME_PARSER } from '../../core/ports/resume-parser.port';
import type { ResumeParser } from '../../core/ports/resume-parser.port';
import type { ResumeEntity } from '../../core/domain/entities';
import { UploadResumeDto } from './dto/upload-resume.dto';

@Injectable()
export class ResumeService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
    @Inject(RESUME_PARSER) private readonly parser: ResumeParser,
  ) {}

  /**
   * Uploads the raw file to storage, then parses it into structured data. The
   * raw file ref and structured data are stored separately, per the spec.
   */
  async upload(userId: string, dto: UploadResumeDto): Promise<Resume> {
    const buffer = dto.contentBase64
      ? Buffer.from(dto.contentBase64, 'base64')
      : Buffer.from(dto.text ?? '', 'utf-8');
    const stored = await this.storage.upload(
      buffer,
      dto.fileName,
      guessMime(dto.fileName),
    );

    const resume = await this.store.resumes.create({
      userId,
      fileUrl: stored.url,
      fileName: stored.fileName,
      status: 'processing',
      structured: null,
    });

    // Parse synchronously with the resilient parser (AI-optional). For heavy
    // production loads this is where a BullMQ job would be enqueued instead.
    const structured = await this.parser.parse({
      url: stored.url,
      fileName: stored.fileName,
      text: dto.text,
    });

    const updated = await this.store.resumes.update(resume.id, {
      status: 'ready',
      structured,
    });

    // Enrich the profile from the structured resume — but never overwrite
    // existing values with empties the parser couldn't extract.
    const existingProfile = await this.store.profiles.findByUserId(userId);
    const currentFromResume = structured.experience.find((e) => e.isCurrent);
    await this.store.profiles.upsert(userId, {
      skills:
        structured.skills.length > 0
          ? unique([...(existingProfile?.skills ?? []), ...structured.skills])
          : existingProfile?.skills,
      schools:
        structured.education.length > 0
          ? unique([
              ...(existingProfile?.schools ?? []),
              ...structured.education.map((e) => e.school),
            ])
          : existingProfile?.schools,
      currentCompany:
        currentFromResume?.company ?? existingProfile?.currentCompany,
      currentTitle: currentFromResume?.title ?? existingProfile?.currentTitle,
      headline: structured.headline ?? existingProfile?.headline,
      location: structured.location ?? existingProfile?.location,
    });

    return this.toDto(updated);
  }

  async get(userId: string, id: string): Promise<Resume> {
    const resume = await this.store.resumes.findById(id);
    if (!resume || resume.userId !== userId) {
      throw new NotFoundException('Resume not found');
    }
    return this.toDto(resume);
  }

  async latest(userId: string): Promise<Resume | null> {
    const resume = await this.store.resumes.findLatestByUser(userId);
    return resume ? this.toDto(resume) : null;
  }

  private toDto(entity: ResumeEntity): Resume {
    return {
      id: entity.id,
      fileUrl: entity.fileUrl,
      fileName: entity.fileName,
      status: entity.status,
      structured: entity.structured,
      createdAt: entity.createdAt,
    };
  }
}

function guessMime(fileName: string): string {
  if (fileName.toLowerCase().endsWith('.pdf')) return 'application/pdf';
  if (fileName.toLowerCase().endsWith('.txt')) return 'text/plain';
  return 'application/octet-stream';
}

function unique(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}

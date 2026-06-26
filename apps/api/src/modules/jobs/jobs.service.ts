import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateJobRequest, Job, JobMatch } from '@hashi/shared-types';
import { scoreJobMatch } from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import {
  candidateSignals,
  jobSignals,
} from '../../common/mappers/signals.mapper';
import type { JobEntity } from '../../core/domain/entities';

const KNOWN_SKILLS = [
  'TypeScript',
  'JavaScript',
  'Node.js',
  'NestJS',
  'React',
  'PostgreSQL',
  'Redis',
  'MongoDB',
  'Go',
  'Python',
  'Java',
  'Kubernetes',
  'Docker',
  'AWS',
  'GCP',
  'Azure',
  'GraphQL',
  'System Design',
  'CI/CD',
  'Microservices',
];

/**
 * Parses job descriptions into structured metadata and computes candidate <->
 * job match. The parser is a deterministic keyword extractor; an AI-backed
 * JobDescriptionParser could be slotted in behind the same boundary later.
 */
@Injectable()
export class JobsService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async create(userId: string, req: CreateJobRequest): Promise<Job> {
    const text = req.description;
    const found = KNOWN_SKILLS.filter((s) =>
      new RegExp(`\\b${escapeRegex(s)}\\b`, 'i').test(text),
    );
    // Skills mentioned near "required" weigh as required; rest are preferred.
    const required = found.filter((s) => isRequired(text, s));
    const preferred = found.filter((s) => !required.includes(s));
    const yearsMatch = text.match(/(\d+)\+?\s*years?/i);
    const seniority = inferSeniority(req.title ?? text);

    const entity = await this.store.jobs.create({
      userId,
      title: req.title ?? inferTitle(text),
      companyName: req.companyName,
      seniority,
      requiredSkills: required.length ? required : found,
      preferredSkills: preferred,
      techStack: found,
      minYearsExperience: yearsMatch ? Number(yearsMatch[1]) : undefined,
      rawDescription: text,
    });
    return this.toDto(entity);
  }

  async match(userId: string, jobId: string): Promise<JobMatch> {
    const job = await this.store.jobs.findById(jobId);
    if (!job || job.userId !== userId) {
      throw new NotFoundException('Job not found');
    }
    const profile = await this.store.profiles.findByUserId(userId);
    const resume = await this.store.resumes.findLatestByUser(userId);
    const candidate = candidateSignals(profile, resume?.structured ?? null);
    return scoreJobMatch(candidate, jobSignals(job), job.id);
  }

  private toDto(job: JobEntity): Job {
    return {
      id: job.id,
      title: job.title,
      companyName: job.companyName,
      seniority: job.seniority,
      requiredSkills: job.requiredSkills,
      preferredSkills: job.preferredSkills,
      techStack: job.techStack,
      minYearsExperience: job.minYearsExperience,
      industry: job.industry,
      rawDescription: job.rawDescription,
      createdAt: job.createdAt,
    };
  }
}

function isRequired(text: string, skill: string): boolean {
  const idx = text.toLowerCase().indexOf(skill.toLowerCase());
  if (idx < 0) return false;
  const window = text.slice(Math.max(0, idx - 80), idx).toLowerCase();
  return /require|must|strong|expert|proficien/.test(window);
}

function inferSeniority(text: string) {
  const t = text.toLowerCase();
  if (t.includes('staff')) return 'staff' as const;
  if (t.includes('principal')) return 'principal' as const;
  if (t.includes('senior')) return 'senior' as const;
  if (t.includes('manager')) return 'manager' as const;
  if (t.includes('intern')) return 'intern' as const;
  if (t.includes('junior')) return 'junior' as const;
  return 'mid' as const;
}

function inferTitle(text: string): string {
  const first = text.split(/\r?\n/)[0]?.trim();
  return first && first.length < 80 ? first : 'Role';
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

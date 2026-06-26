import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  GeneratePackageRequest,
  OutreachPackage,
} from '@hashi/shared-types';
import {
  scoreCareerSimilarity,
  intersect,
  type CandidateSignals,
} from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { AI_PROVIDER } from '../../core/ports/ai-provider.port';
import type { AIProvider } from '../../core/ports/ai-provider.port';
import { AppConfig } from '../../common/config/app.config';
import {
  candidateSignals,
  connectionSignals,
} from '../../common/mappers/signals.mapper';
import type {
  PersonEntity,
  ProfileEntity,
} from '../../core/domain/entities';
import type { StructuredResume } from '@hashi/shared-types';

@Injectable()
export class OutreachService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    @Inject(AI_PROVIDER) private readonly ai: AIProvider,
    private readonly config: AppConfig,
  ) {}

  /**
   * Builds a referral-ready package. The structured content (skills, projects,
   * role match, shared signals) is computed deterministically; only the prose
   * intro/summary is AI-enhanced, with a personalized deterministic fallback so
   * the result is never generic and never blocked by AI availability.
   */
  async generate(
    userId: string,
    req: GeneratePackageRequest,
  ): Promise<OutreachPackage> {
    const person = await this.store.people.findById(req.personId);
    if (!person) throw new NotFoundException('Person not found');
    const target = await this.store.targets.findById(req.targetId);
    if (!target || target.userId !== userId) {
      throw new NotFoundException('Referral target not found');
    }
    const company = await this.store.companies.findById(target.companyId);

    const profile = await this.store.profiles.findByUserId(userId);
    const resume = await this.store.resumes.findLatestByUser(userId);
    const user = await this.store.users.findById(userId);
    const candidate = candidateSignals(profile, resume?.structured ?? null);

    const shared = this.sharedSignals(candidate, person);
    const keySkills = candidate.skills.slice(0, 8);
    const relevantProjects = (resume?.structured?.projects ?? [])
      .slice(0, 3)
      .map((p) => `${p.name}${p.description ? ` - ${p.description}` : ''}`);
    const relevantExperience = (resume?.structured?.experience ?? [])
      .slice(0, 3)
      .map((e) => `${e.title} at ${e.company}`);

    const created = await this.store.packages.create({
      userId,
      status: 'processing',
      payload: {},
      isFallback: false,
    });

    const context = {
      candidateName: user?.fullName ?? 'The candidate',
      referrerName: person.fullName,
      referrerTitle: person.currentTitle,
      company: company?.name ?? 'the company',
      role: target.role,
      skills: keySkills,
      projects: relevantProjects,
      experience: relevantExperience,
      shared,
      tone: req.tone,
    };

    const intro = await this.writeIntro(context);
    const roleMatch = this.roleMatchAnalysis(candidate, target.role, person);

    const pkg: OutreachPackage = {
      id: created.id,
      status: 'ready',
      introMessage: intro.text,
      candidateSummary: this.candidateSummary(context, resume?.structured ?? null),
      keySkills,
      relevantExperience,
      relevantProjects,
      roleMatchAnalysis: roleMatch,
      recruiterSummary: this.recruiterSummary(context),
      employeeSummary: this.employeeSummary(context),
      resumeLink: resume?.fileUrl ?? null,
      profileLink: person.profileUrl ?? null,
      isFallback: intro.isFallback,
      createdAt: created.createdAt,
    };

    await this.store.packages.update(created.id, {
      status: 'ready',
      payload: pkg,
      isFallback: intro.isFallback,
    });
    return pkg;
  }

  async get(userId: string, id: string): Promise<OutreachPackage> {
    const entity = await this.store.packages.findById(id);
    if (!entity || entity.userId !== userId) {
      throw new NotFoundException('Package not found');
    }
    return entity.payload as OutreachPackage;
  }

  private async writeIntro(ctx: OutreachContext) {
    const system =
      'You write concise, highly personalized referral outreach messages. ' +
      'Never use generic phrases like "I hope you are doing well". Reference ' +
      'concrete shared context. Keep it under 120 words.';
    const prompt = [
      `Write a ${ctx.tone} outreach message from ${ctx.candidateName} to`,
      `${ctx.referrerName} (${ctx.referrerTitle ?? 'an employee'}) at`,
      `${ctx.company}, asking for a referral for the ${ctx.role} role.`,
      ctx.shared.length
        ? `Shared context to reference: ${ctx.shared.join(', ')}.`
        : '',
      `Candidate key skills: ${ctx.skills.join(', ')}.`,
      ctx.projects.length ? `Notable projects: ${ctx.projects.join('; ')}.` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const result = await this.ai.complete({ system, prompt, temperature: 0.7 });
    if (result.isFallback) {
      // Deterministic, still-personalized fallback (no generic template).
      return {
        text: this.fallbackIntro(ctx),
        isFallback: true,
      };
    }
    return { text: result.text.trim(), isFallback: false };
  }

  private fallbackIntro(ctx: OutreachContext): string {
    const sharedClause = ctx.shared.length
      ? ` We share ${ctx.shared.slice(0, 2).join(' and ')}, which is part of why I'm reaching out to you specifically.`
      : '';
    const projectClause = ctx.projects.length
      ? ` Recently I built ${ctx.projects[0]}.`
      : '';
    return (
      `Hi ${ctx.referrerName}, I'm exploring the ${ctx.role} role at ${ctx.company}.` +
      sharedClause +
      ` My core strengths are ${ctx.skills.slice(0, 4).join(', ')}.` +
      projectClause +
      ` Would you be open to referring me? I've prepared a short summary and my resume to make it effortless on your side.`
    );
  }

  private candidateSummary(
    ctx: OutreachContext,
    resume: StructuredResume | null,
  ): string {
    const years = resume?.yearsOfExperience;
    const exp = years ? `${years}+ years of experience, ` : '';
    return (
      `${ctx.candidateName} is a strong fit for ${ctx.role} at ${ctx.company}: ` +
      `${exp}with depth in ${ctx.skills.slice(0, 5).join(', ')}.`
    );
  }

  private recruiterSummary(ctx: OutreachContext): string {
    return (
      `Candidate for ${ctx.role}. Key skills: ${ctx.skills.slice(0, 6).join(', ')}. ` +
      (ctx.experience.length ? `Experience: ${ctx.experience.join('; ')}. ` : '') +
      (ctx.projects.length ? `Projects: ${ctx.projects.join('; ')}.` : '')
    );
  }

  private employeeSummary(ctx: OutreachContext): string {
    return (
      `You can refer ${ctx.candidateName} for ${ctx.role} with confidence. ` +
      `They match the role on ${ctx.skills.slice(0, 4).join(', ')}` +
      (ctx.shared.length ? `, and you share ${ctx.shared[0]}.` : '.') +
      ` A ready-made summary and resume link are included below.`
    );
  }

  private roleMatchAnalysis(
    candidate: CandidateSignals,
    role: string,
    person: PersonEntity,
  ): string {
    const overlap = intersect(candidate.skills, person.skills);
    const base = `Targeting ${role}. Candidate brings ${candidate.skills
      .slice(0, 5)
      .join(', ')}.`;
    return overlap.length
      ? `${base} Overlaps with the referrer on ${overlap.slice(0, 3).join(', ')}.`
      : base;
  }

  private sharedSignals(
    candidate: CandidateSignals,
    person: PersonEntity,
  ): string[] {
    const out: string[] = [];
    const schools = intersect(candidate.schools, person.schools);
    if (schools.length) out.push(`the same college (${schools[0]})`);
    if (
      candidate.currentCompany &&
      person.companyName &&
      candidate.currentCompany.toLowerCase() === person.companyName.toLowerCase()
    ) {
      out.push(`the same company (${person.companyName})`);
    }
    const skills = intersect(candidate.skills, person.skills);
    if (skills.length) out.push(`skills in ${skills.slice(0, 2).join(' and ')}`);
    return out;
  }
}

interface OutreachContext {
  candidateName: string;
  referrerName: string;
  referrerTitle?: string;
  company: string;
  role: string;
  skills: string[];
  projects: string[];
  experience: string[];
  shared: string[];
  tone: string;
}

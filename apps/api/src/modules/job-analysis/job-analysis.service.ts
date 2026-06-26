import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CommunityStats,
  CompanySuggestion,
  ConnectionDegree,
  CreateJobAnalysisRequest,
  JobAnalysis,
  JobAnalysisSummary,
  OutreachStatus,
  RankedReferrer,
  ReferralPath,
} from '@hashi/shared-types';
import {
  combinePathStrength,
  rankRoleAware,
  scoreReferralStrength,
  intersect,
  type CandidateSignals,
} from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { AI_PROVIDER } from '../../core/ports/ai-provider.port';
import type { AIProvider } from '../../core/ports/ai-provider.port';
import { GraphService } from '../graph/graph.service';
import {
  candidateSignals,
  connectionSignals,
} from '../../common/mappers/signals.mapper';
import type {
  JobAnalysisEntity,
  PersonEntity,
} from '../../core/domain/entities';

const BATCH = 10;

@Injectable()
export class JobAnalysisService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    @Inject(AI_PROVIDER) private readonly ai: AIProvider,
    private readonly graph: GraphService,
  ) {}

  /** Company search backed by the user's actual network. */
  async searchCompanies(
    userId: string,
    query: string,
  ): Promise<CompanySuggestion[]> {
    const connections = await this.store.connections.findByUser(userId);
    const people = await this.store.people.findManyByIds(
      connections.map((c) => c.personId),
    );
    const byPerson = new Map(people.map((p) => [p.id, p]));

    const agg = new Map<
      string,
      { count: number; closest: ConnectionDegree | null }
    >();
    for (const conn of connections) {
      const company = byPerson.get(conn.personId)?.companyName;
      if (!company) continue;
      const entry = agg.get(company) ?? { count: 0, closest: null };
      entry.count += 1;
      entry.closest =
        entry.closest === null
          ? conn.degree
          : (Math.min(entry.closest, conn.degree) as ConnectionDegree);
      agg.set(company, entry);
    }

    const q = query.trim().toLowerCase();
    return [...agg.entries()]
      .filter(([name]) => !q || name.toLowerCase().includes(q))
      .map(([name, v]) => ({
        name,
        connectionCount: v.count,
        closestDegree: v.closest,
      }))
      .sort((a, b) => b.connectionCount - a.connectionCount)
      .slice(0, 12);
  }

  /** Run a fresh analysis: rank the full pool, reveal the first batch. */
  async analyze(
    userId: string,
    req: CreateJobAnalysisRequest,
  ): Promise<JobAnalysis> {
    const pool = await this.rankPool(userId, req.companyName, req.role);

    const entity = await this.store.jobAnalyses.create({
      userId,
      companyName: req.companyName,
      role: req.role,
      applyLink: req.applyLink ?? null,
      status: 'ready',
      referrers: pool,
      revealed: 0,
      totalAvailable: pool.length,
    });

    return this.reveal(userId, entity.id);
  }

  /** Reveal the next batch of referrers (generates their custom messages). */
  async reveal(userId: string, id: string): Promise<JobAnalysis> {
    const entity = await this.store.jobAnalyses.findById(id);
    if (!entity || entity.userId !== userId) {
      throw new NotFoundException('Analysis not found');
    }

    const pool = entity.referrers as RankedReferrer[];
    const from = entity.revealed;
    const to = Math.min(from + BATCH, pool.length);

    const candidate = await this.candidate(userId);
    for (let i = from; i < to; i++) {
      const r = pool[i]!;
      const msg = await this.craftMessage(candidate, r, entity);
      pool[i] = { ...r, message: msg.text, messageFallback: msg.isFallback };
    }

    const updated = await this.store.jobAnalyses.update(id, {
      referrers: pool,
      revealed: to,
    });
    return this.toDto(updated);
  }

  async list(userId: string): Promise<JobAnalysisSummary[]> {
    const all = await this.store.jobAnalyses.findByUser(userId);
    return all.map((a) => {
      const pool = a.referrers as RankedReferrer[];
      return {
        id: a.id,
        companyName: a.companyName,
        role: a.role,
        applyLink: a.applyLink,
        referrerCount: a.revealed,
        totalAvailable: a.totalAvailable,
        topScore: pool[0]?.score.score ?? 0,
        createdAt: a.createdAt,
      };
    });
  }

  async get(userId: string, id: string): Promise<JobAnalysis> {
    const entity = await this.store.jobAnalyses.findById(id);
    if (!entity || entity.userId !== userId) {
      throw new NotFoundException('Analysis not found');
    }
    return this.toDto(entity);
  }

  /** Edit and save a referrer's outreach message. */
  async updateMessage(
    userId: string,
    id: string,
    personId: string,
    message: string,
  ): Promise<JobAnalysis> {
    const entity = await this.requireOwned(userId, id);
    const pool = entity.referrers as RankedReferrer[];
    const idx = pool.findIndex((r) => r.personId === personId);
    if (idx < 0) throw new NotFoundException('Referrer not found');
    pool[idx] = { ...pool[idx]!, message, messageFallback: false };
    const updated = await this.store.jobAnalyses.update(id, { referrers: pool });
    return this.toDto(updated);
  }

  /** Set a referrer's self-reported outreach status (sent / got_referral / …). */
  async updateOutreachStatus(
    userId: string,
    id: string,
    personId: string,
    status: OutreachStatus,
  ): Promise<JobAnalysis> {
    const entity = await this.requireOwned(userId, id);
    const pool = entity.referrers as RankedReferrer[];
    const idx = pool.findIndex((r) => r.personId === personId);
    if (idx < 0) throw new NotFoundException('Referrer not found');
    pool[idx] = { ...pool[idx]!, outreachStatus: status };
    const updated = await this.store.jobAnalyses.update(id, { referrers: pool });
    return this.toDto(updated);
  }

  /**
   * Community outreach stats for a company (+ optional role), aggregated across
   * all users' self-reported outcomes. INFORMATIONAL ONLY — explicitly not used
   * in ranking, because self-reports can be gamed.
   */
  async communityStats(
    companyName: string,
    role?: string,
  ): Promise<CommunityStats> {
    const all = await this.store.jobAnalyses.findAll();
    const company = companyName.toLowerCase();
    const roleLc = role?.toLowerCase();

    let sent = 0;
    let gotReferral = 0;
    for (const a of all) {
      if (a.companyName.toLowerCase() !== company) continue;
      if (roleLc && a.role.toLowerCase() !== roleLc) continue;
      for (const r of a.referrers as RankedReferrer[]) {
        if (
          r.outreachStatus === 'sent' ||
          r.outreachStatus === 'got_referral' ||
          r.outreachStatus === 'no_response'
        ) {
          sent++;
        }
        if (r.outreachStatus === 'got_referral') gotReferral++;
      }
    }

    const hasEnoughData = sent >= 5;
    return {
      companyName,
      role: role ?? null,
      sent,
      gotReferral,
      successRate: hasEnoughData ? Math.round((gotReferral / sent) * 100) : null,
      hasEnoughData,
    };
  }

  private async requireOwned(userId: string, id: string) {
    const entity = await this.store.jobAnalyses.findById(id);
    if (!entity || entity.userId !== userId) {
      throw new NotFoundException('Analysis not found');
    }
    return entity;
  }

  /** Build the full ranked referrer pool for a company + role. */
  private async rankPool(
    userId: string,
    companyName: string,
    role: string,
  ): Promise<RankedReferrer[]> {
    const candidate = await this.candidate(userId);
    const graph = await this.graph.build(userId);
    const discovered = await this.graph.discover(userId, companyName, 60);

    const scored: {
      baseScore: number;
      title?: string;
      referrer: PersonEntity;
      degree: ConnectionDegree;
      path: ReferralPath;
    }[] = [];

    for (const dp of discovered) {
      const node = dp.nodes[dp.nodes.length - 1];
      if (!node) continue;
      const referrer = graph.personById.get(node.id);
      if (!referrer) continue;

      const directConn = graph.directByPersonId.get(referrer.id);
      // Degree comes from a direct connection, else inferred from hop distance.
      const degree: ConnectionDegree = (directConn?.degree ??
        Math.min(dp.hops, 4)) as ConnectionDegree;

      const signals = directConn
        ? connectionSignals(referrer, directConn)
        : {
            schools: referrer.schools,
            degrees: referrer.degrees,
            currentCompany: referrer.companyName,
            previousCompanies: referrer.previousCompanies,
            skills: referrer.skills,
            techStack: referrer.skills,
            currentTitle: referrer.currentTitle,
            seniority: referrer.seniority,
            relationshipStrength: 0.45,
            activityScore: 0.6,
            mutualConnections: 2,
            degree,
          };

      const strength = scoreReferralStrength(candidate, signals, role);
      const combined = combinePathStrength(strength, dp.hops);

      scored.push({
        baseScore: combined,
        title: referrer.currentTitle,
        referrer,
        degree,
        path: {
          id: `${referrer.id}`,
          hops: dp.hops,
          nodes: dp.nodes.map((n, i) => ({
            id: n.id,
            fullName: n.fullName,
            title: n.title,
            company: n.company,
            degree: i,
            isTarget: i === dp.nodes.length - 1,
          })),
          strength: { ...strength, score: combined },
        },
      });
    }

    // Role-aware reordering, then assign stable ranks.
    const ranked = rankRoleAware(scored, role);
    return ranked.map((r, i): RankedReferrer => {
      const c = r.candidate;
      return {
        rank: i + 1,
        personId: c.referrer.id,
        fullName: c.referrer.fullName,
        title: c.referrer.currentTitle,
        company: c.referrer.companyName,
        degree: c.degree,
        score: { ...c.path.strength, score: r.adjustedScore },
        path: c.path,
        message: '',
        messageFallback: false,
        outreachStatus: 'not_sent',
      };
    });
  }

  private async craftMessage(
    candidate: CandidateSignals,
    referrer: RankedReferrer,
    entity: JobAnalysisEntity,
  ): Promise<{ text: string; isFallback: boolean }> {
    const person = await this.store.people.findById(referrer.personId);
    const shared = person ? this.sharedSignals(candidate, person) : [];
    const user = await this.store.users.findById(entity.userId);

    const system =
      'You write concise, highly personalized referral outreach messages. ' +
      'Never use generic phrases like "I hope you are doing well". Reference ' +
      'concrete shared context. Keep it under 110 words.';
    const prompt = [
      `Write a warm outreach message from ${user?.fullName ?? 'a candidate'} to`,
      `${referrer.fullName} (${referrer.title ?? 'an employee'}) at`,
      `${entity.companyName}, asking for a referral for the ${entity.role} role.`,
      shared.length ? `Shared context: ${shared.join(', ')}.` : '',
      `Candidate skills: ${candidate.skills.slice(0, 6).join(', ')}.`,
      entity.applyLink ? `Job link: ${entity.applyLink}.` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const result = await this.ai.complete({ system, prompt, temperature: 0.7 });
    if (result.isFallback) {
      return { text: this.fallbackMessage(candidate, referrer, entity, shared), isFallback: true };
    }
    return { text: result.text.trim(), isFallback: false };
  }

  private fallbackMessage(
    candidate: CandidateSignals,
    referrer: RankedReferrer,
    entity: JobAnalysisEntity,
    shared: string[],
  ): string {
    const sharedClause = shared.length
      ? ` We share ${shared.slice(0, 2).join(' and ')}, which is why I'm reaching out to you specifically.`
      : '';
    const linkClause = entity.applyLink
      ? ` Here's the role: ${entity.applyLink}.`
      : '';
    return (
      `Hi ${referrer.fullName.split(' ')[0]}, I'm applying for the ${entity.role} role at ${entity.companyName}.` +
      sharedClause +
      ` My core strengths are ${candidate.skills.slice(0, 4).join(', ')}.` +
      ` Would you be open to referring me?${linkClause} I've prepared a short summary to make it effortless on your side.`
    );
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

  private async candidate(userId: string): Promise<CandidateSignals> {
    const profile = await this.store.profiles.findByUserId(userId);
    const resume = await this.store.resumes.findLatestByUser(userId);
    return candidateSignals(profile, resume?.structured ?? null);
  }

  private toDto(entity: JobAnalysisEntity): JobAnalysis {
    const pool = entity.referrers as RankedReferrer[];
    return {
      id: entity.id,
      companyName: entity.companyName,
      role: entity.role,
      applyLink: entity.applyLink,
      status: entity.status,
      referrers: pool.slice(0, entity.revealed),
      totalAvailable: entity.totalAvailable,
      hasMore: entity.revealed < entity.totalAvailable,
      createdAt: entity.createdAt,
    };
  }
}

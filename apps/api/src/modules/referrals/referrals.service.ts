import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateReferralTargetRequest,
  ExplainableScore,
  ReferralPath,
  ReferralRecommendation,
  ReferralTarget,
} from '@hashi/shared-types';
import {
  combinePathStrength,
  rankRoleAware,
  scoreReferralStrength,
  type CandidateSignals,
} from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { GraphService } from '../graph/graph.service';
import { candidateSignals, connectionSignals } from '../../common/mappers/signals.mapper';
import type { PersonEntity } from '../../core/domain/entities';

@Injectable()
export class ReferralsService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    private readonly graph: GraphService,
  ) {}

  async createTarget(
    userId: string,
    req: CreateReferralTargetRequest,
  ): Promise<ReferralTarget> {
    const companyName = req.companyName ?? 'Unknown';
    const company = req.companyId
      ? await this.store.companies.findById(req.companyId)
      : await this.store.companies.upsertByName(companyName);
    if (!company) throw new NotFoundException('Company not found');

    const target = await this.store.targets.create({
      userId,
      companyId: company.id,
      role: req.role,
    });
    return {
      id: target.id,
      company: {
        id: company.id,
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        logoUrl: company.logoUrl,
      },
      role: target.role,
      createdAt: target.createdAt,
    };
  }

  /** Ranked, explainable referral paths to the target company. */
  async paths(userId: string, targetId: string): Promise<ReferralPath[]> {
    const target = await this.store.targets.findById(targetId);
    if (!target || target.userId !== userId) {
      throw new NotFoundException('Referral target not found');
    }
    const company = await this.store.companies.findById(target.companyId);
    if (!company) throw new NotFoundException('Company not found');

    const candidate = await this.candidate(userId);
    const graph = await this.graph.build(userId);
    const discovered = await this.graph.discover(userId, company.name);

    const paths: { path: ReferralPath; baseScore: number; title?: string }[] =
      [];

    for (const dp of discovered) {
      const referrerNode = dp.nodes[dp.nodes.length - 1];
      if (!referrerNode) continue;
      const referrer = graph.personById.get(referrerNode.id);
      if (!referrer) continue;

      const strength = this.referrerStrength(
        candidate,
        referrer,
        graph,
        target.role,
      );
      const combined = combinePathStrength(strength, dp.hops);

      paths.push({
        baseScore: combined,
        title: referrer.currentTitle,
        path: {
          id: `${targetId}:${referrerNode.id}`,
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

    // Role-aware reordering: prefer referrers in the target role family.
    const ranked = rankRoleAware(paths, target.role);
    return ranked.map((r) => r.candidate.path);
  }

  /** The overall referral score for a target (best path strength). */
  async score(userId: string, targetId: string): Promise<ExplainableScore> {
    const paths = await this.paths(userId, targetId);
    const best = paths[0];
    if (best) return best.strength;
    return {
      score: 0,
      reasons: [
        {
          code: 'no_path',
          label: 'No referral path found yet',
          kind: 'negative',
        },
      ],
      breakdown: [],
      scoringVersion: '1.0.0',
    };
  }

  /** Discovery cards across all of the user's targets (or top companies). */
  async discovery(userId: string): Promise<ReferralRecommendation[]> {
    const targets = await this.store.targets.findByUser(userId);
    const recommendations: ReferralRecommendation[] = [];

    for (const target of targets) {
      const company = await this.store.companies.findById(target.companyId);
      if (!company) continue;
      const paths = await this.paths(userId, target.id);
      const best = paths[0] ?? null;
      recommendations.push({
        id: target.id,
        company: {
          id: company.id,
          name: company.name,
          domain: company.domain,
          industry: company.industry,
          logoUrl: company.logoUrl,
        },
        role: target.role,
        referralScore: best?.strength ?? this.emptyScore(),
        bestPath: best,
        topConnectionName: best?.nodes[best.nodes.length - 1]?.fullName,
      });
    }

    recommendations.sort(
      (a, b) => b.referralScore.score - a.referralScore.score,
    );
    return recommendations;
  }

  private referrerStrength(
    candidate: CandidateSignals,
    referrer: PersonEntity,
    graph: Awaited<ReturnType<GraphService['build']>>,
    role: string,
  ): ExplainableScore {
    const directConn = graph.directByPersonId.get(referrer.id);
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
        };
    return scoreReferralStrength(candidate, signals, role);
  }

  private async candidate(userId: string): Promise<CandidateSignals> {
    const profile = await this.store.profiles.findByUserId(userId);
    const resume = await this.store.resumes.findLatestByUser(userId);
    return candidateSignals(profile, resume?.structured ?? null);
  }

  private emptyScore(): ExplainableScore {
    return {
      score: 0,
      reasons: [],
      breakdown: [],
      scoringVersion: '1.0.0',
    };
  }
}

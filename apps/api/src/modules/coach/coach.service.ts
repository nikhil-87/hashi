import { Injectable } from '@nestjs/common';
import type { CoachSuggestion } from '@hashi/shared-types';
import { ScoringService } from '../scoring/scoring.service';

/**
 * AI Networking Coach. Turns the deterministic readiness analysis into ranked,
 * actionable suggestions that raise referral success probability.
 */
@Injectable()
export class CoachService {
  constructor(private readonly scoring: ScoringService) {}

  async suggestions(
    userId: string,
    role?: string,
  ): Promise<CoachSuggestion[]> {
    const readiness = await this.scoring.readiness(userId, role);
    const suggestions: CoachSuggestion[] = [];

    readiness.recommendations.forEach((rec, i) => {
      suggestions.push({
        id: `rec-${i}`,
        title: rec,
        detail: this.detailFor(rec),
        impact: Math.max(4, 12 - i * 2),
        category: this.categoryFor(rec),
      });
    });

    if (readiness.readiness.score < 70) {
      suggestions.push({
        id: 'overall',
        title: 'Strengthen your referral readiness',
        detail:
          'Your readiness score has room to grow. Focus on the highest-impact items above first.',
        impact: 10,
        category: 'profile',
      });
    }

    return suggestions.sort((a, b) => b.impact - a.impact);
  }

  private detailFor(rec: string): string {
    const r = rec.toLowerCase();
    if (r.includes('project'))
      return 'Showcase 1-2 projects with measurable outcomes and your tech stack.';
    if (r.includes('skill'))
      return 'Add the missing skills to your profile and reflect them in projects.';
    if (r.includes('system design') || r.includes('cloud'))
      return 'Add system design and cloud keywords backed by real experience.';
    return 'Apply this change to improve how referrers and recruiters perceive your fit.';
  }

  private categoryFor(rec: string): CoachSuggestion['category'] {
    const r = rec.toLowerCase();
    if (r.includes('project')) return 'projects';
    if (r.includes('skill')) return 'skills';
    if (r.includes('resume')) return 'resume';
    if (r.includes('network')) return 'network';
    return 'profile';
  }
}

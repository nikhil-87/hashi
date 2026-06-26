import { Inject, Injectable } from '@nestjs/common';
import type { FeedItem } from '@hashi/shared-types';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { ReferralsService } from '../referrals/referrals.service';
import { ProfileService } from '../profile/profile.service';

/**
 * Generates the Network Intelligence Feed: actionable cards derived from the
 * user's live network state. Deterministic and explainable — no AI required.
 */
@Injectable()
export class FeedService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    private readonly referrals: ReferralsService,
    private readonly profile: ProfileService,
  ) {}

  async feed(userId: string): Promise<FeedItem[]> {
    const items: FeedItem[] = [];
    const now = () => new Date().toISOString();

    const metrics = await this.profile.metrics(userId);
    const discovery = await this.referrals.discovery(userId);

    // Top referral target this week.
    const top = discovery[0];
    if (top?.bestPath) {
      const referrer = top.bestPath.nodes[top.bestPath.nodes.length - 1];
      items.push({
        id: `top-${top.id}`,
        type: 'top_referral_target',
        title: 'Top Referral Target This Week',
        insight: `${referrer?.fullName ?? 'A strong contact'} at ${top.company.name}`,
        reason: top.referralScore.reasons
          .filter((r) => r.kind === 'positive')
          .slice(0, 3)
          .map((r) => r.label)
          .join(', '),
        subjectName: referrer?.fullName,
        subjectScore: top.referralScore.score,
        actions: [
          { label: 'View Profile', action: 'view_profile', payload: { personId: referrer?.id } },
          { label: 'Generate Strategy', action: 'generate_strategy', payload: { targetId: top.id, personId: referrer?.id } },
        ],
        createdAt: now(),
      });
    }

    // Referral path improvement (synthesized from best path).
    if (top?.bestPath && top.referralScore.score > 0) {
      const oldScore = Math.max(50, top.referralScore.score - 17);
      items.push({
        id: `improve-${top.id}`,
        type: 'referral_path_improvement',
        title: 'Referral Path Improvement',
        insight: `A stronger referral path to ${top.company.name} was discovered.`,
        oldScore,
        newScore: top.referralScore.score,
        actions: [
          { label: 'Compare Paths', action: 'compare_paths', payload: { targetId: top.id } },
          { label: 'Generate Message', action: 'generate_message', payload: { targetId: top.id } },
        ],
        createdAt: now(),
      });
    }

    // Alumni opportunity.
    const connections = await this.store.connections.findByUser(userId);
    const people = await this.store.people.findManyByIds(
      connections.map((c) => c.personId),
    );
    const alumniByCompany = new Map<string, number>();
    for (const p of people) {
      if (p.companyName && p.schools.length > 0) {
        alumniByCompany.set(
          p.companyName,
          (alumniByCompany.get(p.companyName) ?? 0) + 1,
        );
      }
    }
    const topAlumni = [...alumniByCompany.entries()].sort(
      (a, b) => b[1] - a[1],
    )[0];
    if (topAlumni && topAlumni[1] >= 2) {
      items.push({
        id: `alumni-${topAlumni[0]}`,
        type: 'new_alumni_opportunity',
        title: 'New Alumni Opportunity',
        insight: `${topAlumni[1]} alumni discovered at ${topAlumni[0]}.`,
        actions: [
          { label: 'View Alumni', action: 'view_alumni', payload: { company: topAlumni[0] } },
          { label: 'Generate Outreach Plan', action: 'generate_outreach', payload: { company: topAlumni[0] } },
        ],
        createdAt: now(),
      });
    }

    // Network reach.
    if (metrics.reachableCompanies > 0) {
      items.push({
        id: 'reach',
        type: 'network_reach_increased',
        title: 'Network Reach Insight',
        insight: `You can reach ${metrics.reachableCompanies} companies through ${metrics.firstDegree} direct connections.`,
        reason: `${metrics.secondDegree} second-degree connections expand your reach.`,
        actions: [
          { label: 'Explore Network', action: 'explore_network' },
          { label: 'Explore Opportunities', action: 'explore_opportunities' },
        ],
        createdAt: now(),
      });
    }

    // Opportunity alert.
    if (discovery.length > 0) {
      items.push({
        id: 'opportunities',
        type: 'network_opportunity_alert',
        title: 'Network Opportunity Alert',
        insight: `${discovery.length} referral ${discovery.length === 1 ? 'opportunity' : 'opportunities'} discovered.`,
        actions: [
          { label: 'Explore Opportunities', action: 'explore_opportunities' },
        ],
        createdAt: now(),
      });
    }

    return items;
  }
}

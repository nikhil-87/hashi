import type { ExplainableScore } from '@hashi/shared-types';
import { clamp, hasOverlap, intersect, jaccard, normalize } from '../math.js';
import { referralStrengthWeights as W, degreeStrength } from '../config.js';
import { buildScore, type FactorInput } from '../score-builder.js';
import { sameRoleFamily } from '../role.js';
import type { CandidateSignals, ConnectionSignals } from './types.js';

/**
 * Referral Strength: how strong a referral from this connection would be for
 * the candidate, considering the target role. Every recommendation explains
 * itself via the returned reasons.
 */
export function scoreReferralStrength(
  candidate: CandidateSignals,
  connection: ConnectionSignals,
  targetRole?: string,
): ExplainableScore {
  const sharedSchools = intersect(candidate.schools, connection.schools);
  const companyOverlap =
    hasOverlap(
      [candidate.currentCompany ?? '', ...candidate.previousCompanies],
      [connection.currentCompany ?? '', ...connection.previousCompanies],
    ) ? 1 : 0;

  const roleMatch =
    sameRoleFamily(targetRole, connection.currentTitle) ? 1 : 0;

  const degree = connection.degree ?? 1;
  const degreeValue = degreeStrength[degree] ?? 0.4;
  const degreeWord = degree === 4 ? '3+' : `${degree}${ordinal(degree)}`;

  const factors: FactorInput[] = [
    {
      code: 'relationship_strength',
      label: 'Relationship Strength',
      value: connection.relationshipStrength,
      weight: W.relationshipStrength,
    },
    {
      code: 'connection_degree',
      label: `${degreeWord}-degree connection`,
      value: degreeValue,
      weight: W.connectionDegree,
      detail: `${degreeWord}-degree in your network`,
      negativeLabel: 'Distant connection',
    },
    {
      code: 'college_overlap',
      label: 'College Overlap',
      value: sharedSchools.length > 0 ? 1 : 0,
      weight: W.collegeOverlap,
      detail: sharedSchools[0],
    },
    {
      code: 'company_overlap',
      label: 'Company Overlap',
      value: companyOverlap,
      weight: W.companyOverlap,
    },
    {
      code: 'skill_overlap',
      label: 'Strong Skill Overlap',
      value: jaccard(candidate.skills, connection.skills),
      weight: W.skillOverlap,
    },
    {
      code: 'role_match',
      label: 'Works in Target Role',
      value: roleMatch,
      weight: W.roleMatch,
      detail: roleMatch ? connection.currentTitle : undefined,
    },
    {
      code: 'activity_score',
      label: 'Active Employee',
      value: connection.activityScore,
      weight: W.activityScore,
    },
    {
      code: 'mutual_connections',
      label: 'Mutual Connections',
      value: normalize(connection.mutualConnections, 0, 10),
      weight: W.mutualConnections,
      detail:
        connection.mutualConnections > 0
          ? `${connection.mutualConnections} mutual`
          : undefined,
    },
  ];

  return buildScore(factors);
}

function ordinal(n: number): string {
  return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
}

/** Combine path topology with referrer strength into a final path strength. */
export function combinePathStrength(
  referrerStrength: ExplainableScore,
  hops: number,
): number {
  // Each extra hop beyond the first attenuates strength.
  const hopPenalty = clamp(1 - (Math.max(hops, 1) - 1) * 0.18);
  return Math.round(referrerStrength.score * hopPenalty);
}

import type { ExplainableScore } from '@hashi/shared-types';
import { hasOverlap, intersect, jaccard } from '../math.js';
import { careerSimilarityWeights as W } from '../config.js';
import { buildScore, type FactorInput } from '../score-builder.js';
import { sameRoleFamily, senioritySimilarity } from '../role.js';
import type { CandidateSignals, ConnectionSignals } from './types.js';

/**
 * Career Similarity: how aligned a connection's career is with the candidate's.
 * Drives ranking of who is most relatable for outreach.
 */
export function scoreCareerSimilarity(
  candidate: CandidateSignals,
  connection: ConnectionSignals,
): ExplainableScore {
  const sharedSchools = intersect(candidate.schools, connection.schools);
  const sharedPrev = intersect(
    candidate.previousCompanies,
    connection.previousCompanies,
  );
  const sameCurrent =
    !!candidate.currentCompany &&
    !!connection.currentCompany &&
    candidate.currentCompany.toLowerCase() ===
      connection.currentCompany.toLowerCase();

  const factors: FactorInput[] = [
    {
      code: 'same_college',
      label: 'Same College',
      value: sharedSchools.length > 0 ? 1 : 0,
      weight: W.sameCollege,
      detail: sharedSchools[0],
    },
    {
      code: 'same_degree',
      label: 'Same Degree',
      value: hasOverlap(candidate.degrees, connection.degrees) ? 1 : 0,
      weight: W.sameDegree,
    },
    {
      code: 'same_current_company',
      label: 'Same Current Company',
      value: sameCurrent ? 1 : 0,
      weight: W.sameCurrentCompany,
      detail: sameCurrent ? candidate.currentCompany : undefined,
    },
    {
      code: 'shared_previous_company',
      label: 'Shared Previous Company',
      value: sharedPrev.length > 0 ? 1 : 0,
      weight: W.sharedPreviousCompany,
      detail: sharedPrev[0],
    },
    {
      code: 'shared_skills',
      label: 'Shared Skills',
      value: jaccard(candidate.skills, connection.skills),
      weight: W.sharedSkills,
    },
    {
      code: 'shared_tech',
      label: 'Similar Technologies',
      value: jaccard(candidate.techStack, connection.techStack),
      weight: W.sharedTech,
    },
    {
      code: 'similar_role',
      label: 'Similar Job Role',
      value: sameRoleFamily(candidate.currentTitle, connection.currentTitle)
        ? 1
        : 0,
      weight: W.similarRole,
    },
    {
      code: 'similar_seniority',
      label: 'Similar Seniority',
      value: senioritySimilarity(candidate.seniority, connection.seniority),
      weight: W.similarSeniority,
    },
  ];

  return buildScore(factors);
}

import type { JobMatch } from '@hashi/shared-types';
import { intersect, normalize, overlapCoefficient } from '../math.js';
import { jobMatchWeights as W } from '../config.js';
import {
  buildScore,
  negativeReasons,
  positiveReasons,
  type FactorInput,
} from '../score-builder.js';
import { senioritySimilarity } from '../role.js';
import type { CandidateSignals, JobSignals } from './types.js';

/**
 * Candidate <-> Job match with strengths and gaps. Powers "Match Score 86"
 * with the "+ strong TypeScript / - limited cloud" breakdown.
 */
export function scoreJobMatch(
  candidate: CandidateSignals,
  job: JobSignals,
  jobId: string,
): JobMatch {
  const candidateSkills = [...candidate.skills, ...candidate.techStack];

  const requiredCoverage = overlapCoefficient(job.requiredSkills, candidateSkills);
  const preferredCoverage = overlapCoefficient(
    job.preferredSkills,
    candidateSkills,
  );
  const stackCoverage = overlapCoefficient(job.techStack, candidateSkills);

  const experienceFit =
    job.minYearsExperience && job.minYearsExperience > 0
      ? normalize(candidate.yearsOfExperience ?? 0, 0, job.minYearsExperience)
      : 0.7;

  const factors: FactorInput[] = [
    {
      code: 'required_skills',
      label: 'Required Skills',
      value: requiredCoverage,
      weight: W.requiredSkills,
    },
    {
      code: 'preferred_skills',
      label: 'Preferred Skills',
      value: preferredCoverage,
      weight: W.preferredSkills,
    },
    {
      code: 'tech_stack',
      label: 'Technology Stack Overlap',
      value: stackCoverage,
      weight: W.techStack,
    },
    {
      code: 'experience_fit',
      label: 'Experience Fit',
      value: experienceFit,
      weight: W.experienceFit,
    },
    {
      code: 'seniority_fit',
      label: 'Seniority Fit',
      value: senioritySimilarity(candidate.seniority, job.seniority),
      weight: W.seniorityFit,
    },
    {
      code: 'education_relevance',
      label: 'Education Relevance',
      value: candidate.schools.length > 0 ? 0.7 : 0.3,
      weight: W.educationRelevance,
    },
  ];

  const score = buildScore(factors);

  // Strengths: required/preferred skills the candidate has.
  const matchedRequired = intersect(job.requiredSkills, candidateSkills);
  const matchedPreferred = intersect(job.preferredSkills, candidateSkills);
  const strengths = [
    ...matchedRequired.map((s) => `Strong ${s} experience`),
    ...matchedPreferred.map((s) => `Relevant ${s} exposure`),
    ...positiveReasons(score).filter(
      (r) => r !== 'Required Skills' && r !== 'Preferred Skills',
    ),
  ];

  // Gaps: required skills the candidate lacks.
  const missingRequired = job.requiredSkills.filter(
    (s) => !matchedRequired.map((m) => m.toLowerCase()).includes(s.toLowerCase()),
  );
  const gaps = [
    ...missingRequired.map((s) => `Limited ${s} experience`),
    ...negativeReasons(score),
  ];

  return {
    jobId,
    match: score,
    strengths: dedupe(strengths).slice(0, 6),
    gaps: dedupe(gaps).slice(0, 5),
  };
}

function dedupe(items: string[]): string[] {
  return [...new Set(items)];
}

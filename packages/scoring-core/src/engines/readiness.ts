import type { Readiness } from '@hashi/shared-types';
import { clamp, normalize, overlapCoefficient } from '../math.js';
import { readinessWeights as W } from '../config.js';
import { buildScore, type FactorInput } from '../score-builder.js';
import type { CandidateSignals } from './types.js';

/** Keywords that signal system-design / cloud maturity recruiters look for. */
const MATURITY_KEYWORDS = [
  'system design',
  'scalability',
  'distributed',
  'microservices',
  'cloud',
  'aws',
  'gcp',
  'azure',
  'ci/cd',
  'kubernetes',
];

export interface ReadinessInputs {
  candidate: CandidateSignals;
  /** Skills the target role expects. */
  targetRoleSkills: string[];
}

/**
 * Referral Readiness: is the candidate ready to ask for a referral? Returns an
 * explainable score plus concrete strengths, weaknesses, and recommendations.
 */
export function scoreReadiness(inputs: ReadinessInputs): Readiness {
  const { candidate, targetRoleSkills } = inputs;
  const allSkills = [...candidate.skills, ...candidate.techStack];

  const resumeCompleteness = clamp(
    (candidate.schools.length > 0 ? 0.25 : 0) +
      (candidate.skills.length >= 5 ? 0.25 : candidate.skills.length * 0.05) +
      (candidate.projectCount > 0 ? 0.25 : 0) +
      ((candidate.yearsOfExperience ?? 0) > 0 ? 0.25 : 0),
  );

  const skillCoverage = overlapCoefficient(targetRoleSkills, allSkills);
  const projectSignal = normalize(candidate.projectCount, 0, 4);
  const experienceSignal = normalize(candidate.yearsOfExperience ?? 0, 0, 5);
  const keywordCoverage = overlapCoefficient(MATURITY_KEYWORDS, allSkills);

  const factors: FactorInput[] = [
    {
      code: 'resume_completeness',
      label: 'Resume Completeness',
      value: resumeCompleteness,
      weight: W.resumeCompleteness,
    },
    {
      code: 'skill_coverage',
      label: 'Role Skill Coverage',
      value: skillCoverage,
      weight: W.skillCoverage,
    },
    {
      code: 'project_signal',
      label: 'Project Signal',
      value: projectSignal,
      weight: W.projectSignal,
    },
    {
      code: 'experience_signal',
      label: 'Experience Signal',
      value: experienceSignal,
      weight: W.experienceSignal,
    },
    {
      code: 'keyword_coverage',
      label: 'System Design Keywords',
      value: keywordCoverage,
      weight: W.keywordCoverage,
    },
  ];

  const readiness = buildScore(factors);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  if (projectSignal >= 0.5) strengths.push('Strong project portfolio');
  else {
    weaknesses.push('Few projects highlighted');
    recommendations.push('Add 1-2 strong, relevant projects to your profile');
  }

  if (skillCoverage >= 0.5) strengths.push('Good role skill coverage');
  else {
    const missing = targetRoleSkills.filter(
      (s) => !allSkills.map((x) => x.toLowerCase()).includes(s.toLowerCase()),
    );
    if (missing.length > 0) {
      weaknesses.push(`Missing key skills: ${missing.slice(0, 3).join(', ')}`);
      recommendations.push(
        `Add or highlight: ${missing.slice(0, 3).join(', ')}`,
      );
    }
  }

  if (keywordCoverage < 0.3) {
    weaknesses.push('Missing system design / cloud keywords');
    recommendations.push('Surface system design and cloud experience');
  } else {
    strengths.push('Demonstrates system design awareness');
  }

  if (experienceSignal >= 0.6) strengths.push('Solid experience signal');

  return {
    readiness,
    strengths,
    weaknesses,
    recommendations,
  };
}

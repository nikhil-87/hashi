import type { Seniority } from '@hashi/shared-types';

/**
 * Versioned scoring configuration. Bumping the version invalidates cached
 * snapshots and is recorded on every ExplainableScore for auditability.
 */
export const SCORING_VERSION = '1.0.0';

/** Weights for the Career Similarity engine (must conceptually sum to ~1). */
export const careerSimilarityWeights = {
  sameCollege: 0.18,
  sameDegree: 0.08,
  sameCurrentCompany: 0.16,
  sharedPreviousCompany: 0.12,
  sharedSkills: 0.22,
  sharedTech: 0.1,
  similarRole: 0.08,
  similarSeniority: 0.06,
} as const;

/** Weights for the Referral Strength engine. */
export const referralStrengthWeights = {
  relationshipStrength: 0.22,
  connectionDegree: 0.14,
  collegeOverlap: 0.1,
  companyOverlap: 0.14,
  skillOverlap: 0.14,
  roleMatch: 0.12,
  activityScore: 0.08,
  mutualConnections: 0.06,
} as const;

/**
 * Strength contributed by LinkedIn-style connection degree.
 * 1st = full, 2nd = strong, 3rd = moderate, 3+ = weak.
 */
export const degreeStrength: Record<number, number> = {
  1: 1.0,
  2: 0.7,
  3: 0.4,
  4: 0.15,
};

/** Weights for the Job Match engine. */
export const jobMatchWeights = {
  requiredSkills: 0.34,
  preferredSkills: 0.12,
  techStack: 0.16,
  experienceFit: 0.16,
  seniorityFit: 0.12,
  educationRelevance: 0.1,
} as const;

/** Weights for the Referral Success Prediction engine. */
export const successPredictionWeights = {
  relationshipStrength: 0.28,
  mutualConnections: 0.14,
  profileSimilarity: 0.18,
  targetActivity: 0.16,
  candidateQuality: 0.14,
  referralStrength: 0.1,
} as const;

/** Weights for the Referral Readiness engine. */
export const readinessWeights = {
  resumeCompleteness: 0.22,
  skillCoverage: 0.28,
  projectSignal: 0.2,
  experienceSignal: 0.18,
  keywordCoverage: 0.12,
} as const;

/** Reasons below this contribution are omitted from the explanation. */
export const REASON_THRESHOLD = 0.04;

/** Numeric rank for seniority comparisons. */
export const seniorityRank: Record<Seniority, number> = {
  intern: 0,
  junior: 1,
  mid: 2,
  senior: 3,
  staff: 4,
  principal: 5,
  manager: 3,
  director: 5,
  executive: 6,
  unknown: 2,
};

/**
 * Role-aware boosts: when a target role is known, connections in matching
 * role families are boosted; off-target roles are de-prioritized unless their
 * path is significantly stronger.
 */
export const roleAware = {
  /** Multiplier applied to on-family roles. */
  matchBoost: 1.15,
  /** Multiplier applied to off-family roles. */
  offPenalty: 0.82,
  /** A path this much stronger overrides the off-family penalty. */
  overrideMargin: 0.2,
} as const;

/** Role families used for role-aware ranking. */
export const roleFamilies: Record<string, string[]> = {
  backend: ['backend', 'software', 'server', 'platform', 'infrastructure', 'api'],
  frontend: ['frontend', 'front-end', 'ui', 'web', 'react', 'client'],
  fullstack: ['fullstack', 'full-stack', 'full stack'],
  data: ['data', 'ml', 'machine learning', 'ai', 'analytics', 'scientist'],
  devops: ['devops', 'sre', 'reliability', 'cloud', 'infrastructure'],
  mobile: ['mobile', 'ios', 'android', 'flutter'],
  product: ['product manager', 'product owner', 'pm'],
  design: ['designer', 'ux', 'ui designer'],
  recruiter: ['recruiter', 'talent', 'sourcer', 'hr'],
  management: ['manager', 'lead', 'director', 'head', 'vp'],
};

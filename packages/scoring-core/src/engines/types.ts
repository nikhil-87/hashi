import type { Seniority } from '@hashi/shared-types';

/** Normalized candidate signals the engines consume (vendor-agnostic). */
export interface CandidateSignals {
  schools: string[];
  degrees: string[];
  currentCompany?: string;
  previousCompanies: string[];
  skills: string[];
  techStack: string[];
  currentTitle?: string;
  seniority?: Seniority;
  yearsOfExperience?: number;
  projectCount: number;
  industry?: string;
}

/** Normalized signals for a connection (a potential referrer). */
export interface ConnectionSignals {
  schools: string[];
  degrees: string[];
  currentCompany?: string;
  previousCompanies: string[];
  skills: string[];
  techStack: string[];
  currentTitle?: string;
  seniority?: Seniority;
  industry?: string;
  /** [0,1] strength of the user's relationship to this connection. */
  relationshipStrength: number;
  /** [0,1] how active the connection is. */
  activityScore: number;
  /** Number of mutual connections shared with the user. */
  mutualConnections: number;
  /** LinkedIn-style degree: 1=1st, 2=2nd, 3=3rd, 4=3+. Defaults to 1st. */
  degree?: 1 | 2 | 3 | 4;
}

/** Normalized job signals for matching. */
export interface JobSignals {
  requiredSkills: string[];
  preferredSkills: string[];
  techStack: string[];
  minYearsExperience?: number;
  seniority?: Seniority;
  field?: string;
  title?: string;
}

import type {
  ConnectionSource,
  Seniority,
  StructuredResume,
} from '@hashi/shared-types';

/** Internal domain entities (persistence-agnostic). */

export interface UserEntity {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  avatarUrl?: string | null;
  createdAt: string;
}

export interface ProfileEntity {
  id: string;
  userId: string;
  headline?: string;
  location?: string;
  currentCompany?: string;
  currentTitle?: string;
  skills: string[];
  schools: string[];
}

export interface ResumeEntity {
  id: string;
  userId: string;
  fileUrl: string;
  fileName: string;
  status: 'uploaded' | 'processing' | 'ready' | 'failed';
  structured: StructuredResume | null;
  createdAt: string;
}

export interface CompanyEntity {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  logoUrl?: string;
}

export interface PersonEntity {
  id: string;
  fullName: string;
  headline?: string;
  currentTitle?: string;
  seniority?: Seniority;
  companyName?: string;
  previousCompanies: string[];
  schools: string[];
  degrees: string[];
  skills: string[];
  location?: string;
  profileUrl?: string;
}

export interface ConnectionEntity {
  id: string;
  userId: string;
  personId: string;
  source: ConnectionSource;
  degree: 1 | 2 | 3 | 4;
  relationshipStrength: number;
  activityScore: number;
  mutualConnections: number;
  lastInteractionAt?: string;
  tags: string[];
  createdAt: string;
}

export interface ReferralTargetEntity {
  id: string;
  userId: string;
  companyId: string;
  role: string;
  createdAt: string;
}

export interface JobEntity {
  id: string;
  userId: string;
  title: string;
  companyName?: string;
  seniority?: Seniority;
  requiredSkills: string[];
  preferredSkills: string[];
  techStack: string[];
  minYearsExperience?: number;
  industry?: string;
  rawDescription?: string;
  createdAt: string;
}

export interface FeedItemEntity {
  id: string;
  userId: string;
  type: string;
  title: string;
  insight: string;
  reason?: string;
  oldScore?: number;
  newScore?: number;
  subjectName?: string;
  subjectScore?: number;
  actions: unknown;
  createdAt: string;
}

export interface OutreachPackageEntity {
  id: string;
  userId: string;
  status: 'processing' | 'ready' | 'failed';
  payload: unknown;
  isFallback: boolean;
  createdAt: string;
}

export interface RefreshTokenEntity {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface JobAnalysisEntity {
  id: string;
  userId: string;
  companyName: string;
  role: string;
  applyLink: string | null;
  status: 'analyzing' | 'ready' | 'failed';
  /** Full ranked referrer pool (RankedReferrer[]), revealed in batches. */
  referrers: unknown[];
  /** How many referrers are currently revealed to the user. */
  revealed: number;
  totalAvailable: number;
  createdAt: string;
}


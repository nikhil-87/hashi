import { describe, expect, it } from 'vitest';
import { scoreCareerSimilarity } from './engines/career-similarity.js';
import { scoreReferralStrength } from './engines/referral-strength.js';
import type { CandidateSignals, ConnectionSignals } from './engines/types.js';

const candidate: CandidateSignals = {
  schools: ['NIT Trichy'],
  degrees: ['B.Tech CSE'],
  currentCompany: 'Acme',
  previousCompanies: ['Globex'],
  skills: ['TypeScript', 'Node.js', 'PostgreSQL'],
  techStack: ['React', 'NestJS'],
  currentTitle: 'Backend Engineer',
  seniority: 'mid',
  yearsOfExperience: 3,
  projectCount: 4,
};

function connection(
  overrides: Partial<ConnectionSignals> = {},
): ConnectionSignals {
  return {
    schools: [],
    degrees: [],
    previousCompanies: [],
    skills: [],
    techStack: [],
    relationshipStrength: 0.5,
    activityScore: 0.5,
    mutualConnections: 0,
    ...overrides,
  };
}

describe('career similarity', () => {
  it('scores a highly similar connection near the top with reasons', () => {
    const result = scoreCareerSimilarity(
      candidate,
      connection({
        schools: ['NIT Trichy'],
        degrees: ['B.Tech CSE'],
        currentCompany: 'Acme',
        previousCompanies: ['Globex'],
        skills: ['TypeScript', 'Node.js', 'PostgreSQL'],
        techStack: ['React', 'NestJS'],
        currentTitle: 'Senior Backend Engineer',
        seniority: 'senior',
      }),
    );
    expect(result.score).toBeGreaterThan(80);
    const codes = result.reasons.map((r) => r.code);
    expect(codes).toContain('same_college');
    expect(codes).toContain('same_current_company');
    expect(codes).toContain('shared_skills');
    expect(result.scoringVersion).toBeDefined();
  });

  it('scores an unrelated connection low', () => {
    const result = scoreCareerSimilarity(
      candidate,
      connection({
        schools: ['Other University'],
        currentCompany: 'Unrelated Inc',
        skills: ['Photoshop'],
        currentTitle: 'Graphic Designer',
        seniority: 'junior',
      }),
    );
    expect(result.score).toBeLessThan(25);
  });

  it('keeps scores within bounds', () => {
    const result = scoreCareerSimilarity(candidate, connection());
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe('referral strength', () => {
  it('rewards role match when target role is provided', () => {
    const withRole = scoreReferralStrength(
      candidate,
      connection({
        currentTitle: 'Backend Engineer',
        relationshipStrength: 0.8,
        activityScore: 0.9,
      }),
      'Backend Engineer',
    );
    const offRole = scoreReferralStrength(
      candidate,
      connection({
        currentTitle: 'Recruiter',
        relationshipStrength: 0.8,
        activityScore: 0.9,
      }),
      'Backend Engineer',
    );
    expect(withRole.score).toBeGreaterThan(offRole.score);
    expect(withRole.reasons.map((r) => r.code)).toContain('role_match');
  });

  it('surfaces relationship strength as a top reason when strong', () => {
    const result = scoreReferralStrength(
      candidate,
      connection({ relationshipStrength: 0.95, mutualConnections: 8 }),
    );
    expect(result.reasons.map((r) => r.code)).toContain('relationship_strength');
  });

  it('ranks a 1st-degree connection above an identical 3+ one', () => {
    const base = {
      relationshipStrength: 0.7,
      activityScore: 0.7,
      mutualConnections: 4,
      currentTitle: 'Backend Engineer',
    };
    const first = scoreReferralStrength(
      candidate,
      connection({ ...base, degree: 1 }),
      'Backend Engineer',
    );
    const distant = scoreReferralStrength(
      candidate,
      connection({ ...base, degree: 4 }),
      'Backend Engineer',
    );
    expect(first.score).toBeGreaterThan(distant.score);
    expect(first.reasons.map((r) => r.code)).toContain('connection_degree');
  });
});

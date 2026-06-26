import { describe, expect, it } from 'vitest';
import { scoreJobMatch } from './engines/job-match.js';
import { scoreReadiness } from './engines/readiness.js';
import { predictSuccess } from './engines/success-prediction.js';
import type {
  CandidateSignals,
  ConnectionSignals,
  JobSignals,
} from './engines/types.js';

const candidate: CandidateSignals = {
  schools: ['NIT Trichy'],
  degrees: ['B.Tech CSE'],
  currentCompany: 'Acme',
  previousCompanies: [],
  skills: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
  techStack: ['NestJS', 'React'],
  currentTitle: 'Backend Engineer',
  seniority: 'mid',
  yearsOfExperience: 3,
  projectCount: 3,
};

describe('job match', () => {
  const job: JobSignals = {
    requiredSkills: ['TypeScript', 'PostgreSQL', 'Node.js'],
    preferredSkills: ['Redis'],
    techStack: ['NestJS'],
    minYearsExperience: 3,
    seniority: 'mid',
    title: 'Backend Engineer',
  };

  it('produces a strong match with strengths and gaps', () => {
    const result = scoreJobMatch(candidate, job, 'job-1');
    expect(result.match.score).toBeGreaterThan(75);
    expect(result.strengths.length).toBeGreaterThan(0);
    expect(result.jobId).toBe('job-1');
  });

  it('lists missing required skills as gaps', () => {
    const harderJob: JobSignals = {
      ...job,
      requiredSkills: ['TypeScript', 'Kubernetes', 'Go'],
    };
    const result = scoreJobMatch(candidate, harderJob, 'job-2');
    const gapsText = result.gaps.join(' ').toLowerCase();
    expect(gapsText).toContain('kubernetes');
  });
});

describe('readiness', () => {
  it('scores a prepared candidate well and gives recommendations', () => {
    const result = scoreReadiness({
      candidate,
      targetRoleSkills: ['TypeScript', 'PostgreSQL', 'Node.js'],
    });
    expect(result.readiness.score).toBeGreaterThan(45);
    expect(Array.isArray(result.recommendations)).toBe(true);
  });

  it('flags missing skills and keywords for a weak candidate', () => {
    const weak: CandidateSignals = {
      ...candidate,
      skills: ['Excel'],
      techStack: [],
      projectCount: 0,
      yearsOfExperience: 0,
    };
    const result = scoreReadiness({
      candidate: weak,
      targetRoleSkills: ['TypeScript', 'PostgreSQL', 'AWS'],
    });
    expect(result.readiness.score).toBeLessThan(40);
    expect(result.weaknesses.length).toBeGreaterThan(0);
    expect(result.recommendations.length).toBeGreaterThan(0);
  });
});

describe('success prediction', () => {
  const connection: ConnectionSignals = {
    schools: [],
    degrees: [],
    previousCompanies: [],
    skills: [],
    techStack: [],
    relationshipStrength: 0.8,
    activityScore: 0.9,
    mutualConnections: 6,
  };

  it('returns a probability in [0,1] with levers', () => {
    const result = predictSuccess({
      connection,
      profileSimilarity: 0.7,
      candidateQuality: 0.75,
      referralStrength: 0.8,
      personId: 'p1',
      targetId: 't1',
    });
    expect(result.prediction.probability).toBeGreaterThan(0);
    expect(result.prediction.probability).toBeLessThanOrEqual(1);
    expect(result.prediction.score).toBe(
      Math.round(result.prediction.probability * 100),
    );
    expect(result.increases.length).toBeGreaterThan(0);
  });

  it('identifies decreasing factors for a weak relationship', () => {
    const result = predictSuccess({
      connection: { ...connection, relationshipStrength: 0.1, activityScore: 0.1, mutualConnections: 0 },
      profileSimilarity: 0.2,
      candidateQuality: 0.3,
      referralStrength: 0.2,
      personId: 'p2',
      targetId: 't1',
    });
    expect(result.prediction.probability).toBeLessThan(0.5);
    expect(result.decreases.length).toBeGreaterThan(0);
  });
});

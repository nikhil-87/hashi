import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Readiness, SuccessPrediction } from '@hashi/shared-types';
import {
  predictSuccess,
  scoreCareerSimilarity,
  scoreReadiness,
  scoreReferralStrength,
  type CandidateSignals,
} from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import {
  candidateSignals,
  connectionSignals,
} from '../../common/mappers/signals.mapper';

/** Default skill expectations per role family, used when no JD is provided. */
const ROLE_SKILLS: Record<string, string[]> = {
  backend: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'System Design', 'AWS'],
  frontend: ['TypeScript', 'React', 'CSS', 'Accessibility', 'Testing'],
  fullstack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
  data: ['Python', 'SQL', 'Machine Learning', 'Spark'],
  devops: ['Kubernetes', 'Docker', 'AWS', 'CI/CD', 'Terraform'],
  default: ['TypeScript', 'System Design', 'PostgreSQL', 'AWS'],
};

@Injectable()
export class ScoringService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async readiness(userId: string, role?: string): Promise<Readiness> {
    const candidate = await this.candidate(userId);
    const targetRoleSkills = this.roleSkills(role);
    return scoreReadiness({ candidate, targetRoleSkills });
  }

  async success(
    userId: string,
    personId: string,
    targetId: string,
  ): Promise<SuccessPrediction> {
    const person = await this.store.people.findById(personId);
    if (!person) throw new NotFoundException('Person not found');
    const connections = await this.store.connections.findByUser(userId);
    const connection = connections.find((c) => c.personId === personId);

    const candidate = await this.candidate(userId);
    const target = await this.store.targets.findById(targetId);
    const role = target?.role;

    const connSignals = connection
      ? connectionSignals(person, connection)
      : {
          schools: person.schools,
          degrees: person.degrees,
          currentCompany: person.companyName,
          previousCompanies: person.previousCompanies,
          skills: person.skills,
          techStack: person.skills,
          currentTitle: person.currentTitle,
          seniority: person.seniority,
          relationshipStrength: 0.4,
          activityScore: 0.6,
          mutualConnections: 2,
        };

    const similarity = scoreCareerSimilarity(candidate, connSignals).score / 100;
    const readiness = (await this.readiness(userId, role)).readiness.score / 100;
    const referralStrength =
      scoreReferralStrength(candidate, connSignals, role).score / 100;

    return predictSuccess({
      connection: connSignals,
      profileSimilarity: similarity,
      candidateQuality: readiness,
      referralStrength,
      personId,
      targetId,
    });
  }

  private roleSkills(role?: string): string[] {
    if (!role) return ROLE_SKILLS.default!;
    const r = role.toLowerCase();
    for (const key of Object.keys(ROLE_SKILLS)) {
      if (r.includes(key)) return ROLE_SKILLS[key]!;
    }
    return ROLE_SKILLS.default!;
  }

  private async candidate(userId: string): Promise<CandidateSignals> {
    const profile = await this.store.profiles.findByUserId(userId);
    const resume = await this.store.resumes.findLatestByUser(userId);
    return candidateSignals(profile, resume?.structured ?? null);
  }
}

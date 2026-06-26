import type {
  CandidateSignals,
  ConnectionSignals,
  JobSignals,
} from '@hashi/scoring-core';
import type { StructuredResume } from '@hashi/shared-types';
import type {
  ConnectionEntity,
  JobEntity,
  PersonEntity,
  ProfileEntity,
} from '../../core/domain/entities';

/**
 * Maps persistence entities to the vendor-agnostic signal shapes the
 * scoring-core engines consume. Keeps the engines decoupled from storage.
 */

export function candidateSignals(
  profile: ProfileEntity | null,
  resume: StructuredResume | null,
): CandidateSignals {
  const resumeSkills = resume?.skills ?? [];
  const profileSkills = profile?.skills ?? [];
  const experience = resume?.experience ?? [];
  const techStack = unique(
    experience.flatMap((e) => e.skills ?? []),
  );

  return {
    schools: unique([
      ...(profile?.schools ?? []),
      ...(resume?.education ?? []).map((e) => e.school),
    ]),
    degrees: unique((resume?.education ?? []).map((e) => e.degree ?? '').filter(Boolean)),
    currentCompany: profile?.currentCompany ?? experience.find((e) => e.isCurrent)?.company,
    previousCompanies: unique(
      experience.filter((e) => !e.isCurrent).map((e) => e.company),
    ),
    skills: unique([...profileSkills, ...resumeSkills]),
    techStack,
    currentTitle: profile?.currentTitle ?? experience.find((e) => e.isCurrent)?.title,
    seniority: experience.find((e) => e.isCurrent)?.seniority,
    yearsOfExperience: resume?.yearsOfExperience,
    projectCount: resume?.projects?.length ?? 0,
  };
}

export function connectionSignals(
  person: PersonEntity,
  connection: ConnectionEntity,
): ConnectionSignals {
  return {
    schools: person.schools,
    degrees: person.degrees,
    currentCompany: person.companyName,
    previousCompanies: person.previousCompanies,
    skills: person.skills,
    techStack: person.skills,
    currentTitle: person.currentTitle,
    seniority: person.seniority,
    relationshipStrength: connection.relationshipStrength,
    activityScore: connection.activityScore,
    mutualConnections: connection.mutualConnections,
    degree: connection.degree,
  };
}

export function jobSignals(job: JobEntity): JobSignals {
  return {
    requiredSkills: job.requiredSkills,
    preferredSkills: job.preferredSkills,
    techStack: job.techStack,
    minYearsExperience: job.minYearsExperience,
    seniority: job.seniority,
    title: job.title,
  };
}

function unique(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}

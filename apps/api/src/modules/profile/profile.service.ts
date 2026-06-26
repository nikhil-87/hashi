import { Inject, Injectable } from '@nestjs/common';
import type { Profile, StructuredResume } from '@hashi/shared-types';
import { structuredResumeSchema } from '@hashi/shared-types';
import { computeNetworkMetrics } from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import type { ProfileEntity } from '../../core/domain/entities';

@Injectable()
export class ProfileService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async get(userId: string): Promise<Profile> {
    const profile = await this.store.profiles.upsert(userId, {});
    const metrics = await this.metrics(userId);
    return this.toDto(profile, metrics.networkScore, metrics.referralScore);
  }

  async update(userId: string, data: Partial<Profile>): Promise<Profile> {
    const profile = await this.store.profiles.upsert(userId, {
      headline: data.headline,
      location: data.location,
      currentCompany: data.currentCompany,
      currentTitle: data.currentTitle,
      skills: data.skills,
      schools: data.schools,
    });
    const metrics = await this.metrics(userId);
    return this.toDto(profile, metrics.networkScore, metrics.referralScore);
  }

  /** The full structured profile (education/societies/sports/etc.). */
  async getStructured(userId: string): Promise<StructuredResume> {
    const resume = await this.store.resumes.findLatestByUser(userId);
    return resume?.structured ?? structuredResumeSchema.parse({});
  }

  /**
   * Replace the structured profile after the user edits it. Also syncs the
   * lightweight profile fields so scoring/right-panel stay consistent.
   */
  async updateStructured(
    userId: string,
    data: StructuredResume,
  ): Promise<StructuredResume> {
    const structured = structuredResumeSchema.parse(data);
    const existing = await this.store.resumes.findLatestByUser(userId);
    if (existing) {
      await this.store.resumes.update(existing.id, { structured });
    } else {
      await this.store.resumes.create({
        userId,
        fileUrl: 'profile://manual',
        fileName: 'profile',
        status: 'ready',
        structured,
      });
    }

    const current = structured.experience.find((e) => e.isCurrent);
    await this.store.profiles.upsert(userId, {
      headline: structured.headline,
      location: structured.location,
      currentCompany: current?.company,
      currentTitle: current?.title,
      skills: structured.skills,
      schools: structured.education.map((e) => e.school),
    });
    return structured;
  }

  /** Derived network/referral metrics for the right panel. */
  async metrics(userId: string) {
    const connections = await this.store.connections.findByUser(userId);
    const people = await this.store.people.findManyByIds(
      connections.map((c) => c.personId),
    );
    const peopleById = new Map(people.map((p) => [p.id, p]));
    return computeNetworkMetrics({
      connections: connections.map((c) => ({
        relationshipStrength: c.relationshipStrength,
        currentCompany: peopleById.get(c.personId)?.companyName,
      })),
      // Second-degree estimate: each connection bridges to a few others.
      secondDegreeCount: connections.length * 8,
    });
  }

  private toDto(
    profile: ProfileEntity,
    networkScore: number,
    referralScore: number,
  ): Profile {
    return {
      id: profile.id,
      headline: profile.headline,
      location: profile.location,
      currentCompany: profile.currentCompany,
      currentTitle: profile.currentTitle,
      skills: profile.skills,
      schools: profile.schools,
      networkScore,
      referralScore,
    };
  }
}

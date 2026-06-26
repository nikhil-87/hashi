import { Inject, Injectable } from '@nestjs/common';
import type {
  Connection,
  ConnectionSource,
  ImportConnectionsRequest,
  RawConnection,
} from '@hashi/shared-types';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import type {
  ConnectionEntity,
  PersonEntity,
} from '../../core/domain/entities';
import { ConnectionProviderRegistry } from './connection-provider.registry';

@Injectable()
export class ConnectionsService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    private readonly registry: ConnectionProviderRegistry,
  ) {}

  /** Imports connections from any source into the canonical graph. */
  async import(
    userId: string,
    request: ImportConnectionsRequest,
  ): Promise<{ imported: number; source: ConnectionSource }> {
    const provider = this.registry.resolve(request.source);
    const raw = await provider.fetchConnections({
      userId,
      payload: request.payload,
    });

    let imported = 0;
    for (const rc of raw) {
      await this.persist(userId, rc, request.source);
      imported++;
    }
    return { imported, source: request.source };
  }

  async list(userId: string): Promise<Connection[]> {
    const connections = await this.store.connections.findByUser(userId);
    const people = await this.store.people.findManyByIds(
      connections.map((c) => c.personId),
    );
    const peopleById = new Map(people.map((p) => [p.id, p]));
    return connections
      .map((c) => {
        const person = peopleById.get(c.personId);
        return person ? this.toDto(c, person) : null;
      })
      .filter((c): c is Connection => c !== null);
  }

  async count(userId: string): Promise<number> {
    return this.store.connections.countByUser(userId);
  }

  private async persist(
    userId: string,
    rc: RawConnection,
    source: ConnectionSource,
  ): Promise<void> {
    if (rc.currentCompany) {
      await this.store.companies.upsertByName(rc.currentCompany);
    }
    const person = await this.store.people.create({
      fullName: rc.fullName,
      headline: rc.headline,
      currentTitle: rc.currentTitle,
      seniority: rc.seniority,
      companyName: rc.currentCompany,
      previousCompanies: rc.previousCompanies,
      schools: rc.schools,
      degrees: rc.degrees,
      skills: rc.skills,
      location: rc.location,
      profileUrl: rc.profileUrl,
    });

    const relationshipStrength = rc.relationshipHint ?? this.deriveStrength(rc);
    await this.store.connections.create({
      userId,
      personId: person.id,
      source,
      degree: rc.degree ?? 1,
      relationshipStrength,
      activityScore: this.deriveActivity(rc),
      mutualConnections: this.deriveMutuals(rc),
      lastInteractionAt: rc.lastInteractionAt,
      tags: rc.tags,
    });
  }

  /** Heuristic relationship strength when the source gives no hint. */
  private deriveStrength(rc: RawConnection): number {
    let score = 0.4;
    if (rc.schools.length > 0) score += 0.15;
    if (rc.skills.length > 3) score += 0.1;
    if (rc.tags.includes('alumni')) score += 0.1;
    return Math.min(1, score);
  }

  private deriveActivity(rc: RawConnection): number {
    // Senior/active titles tend to correlate with visibility; a soft proxy.
    const title = rc.currentTitle?.toLowerCase() ?? '';
    if (title.includes('manager') || title.includes('staff')) return 0.8;
    if (title.includes('senior')) return 0.7;
    return 0.55;
  }

  private deriveMutuals(rc: RawConnection): number {
    // Shared school is a soft proxy for mutuals in the absence of real data.
    return rc.schools.length > 0 ? 3 : 1;
  }

  private toDto(c: ConnectionEntity, person: PersonEntity): Connection {
    return {
      id: c.id,
      source: c.source,
      degree: c.degree,
      relationshipStrength: c.relationshipStrength,
      activityScore: c.activityScore,
      createdAt: c.createdAt,
      externalId: undefined,
      fullName: person.fullName,
      headline: person.headline,
      currentCompany: person.companyName,
      currentTitle: person.currentTitle,
      seniority: person.seniority,
      previousCompanies: person.previousCompanies,
      schools: person.schools,
      degrees: person.degrees,
      skills: person.skills,
      location: person.location,
      email: undefined,
      profileUrl: person.profileUrl,
      relationshipHint: undefined,
      lastInteractionAt: c.lastInteractionAt,
      tags: c.tags,
    };
  }
}

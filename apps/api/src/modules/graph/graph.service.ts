import { Inject, Injectable } from '@nestjs/common';
import type { NetworkGraph } from '@hashi/shared-types';
import {
  discoverPaths,
  type GraphLink,
  type GraphPerson,
} from '@hashi/scoring-core';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import type {
  ConnectionEntity,
  PersonEntity,
} from '../../core/domain/entities';

const SELF_ID = 'self';

export interface BuiltGraph {
  people: GraphPerson[];
  links: GraphLink[];
  /** Direct connection metadata keyed by personId. */
  directByPersonId: Map<string, ConnectionEntity>;
  personById: Map<string, PersonEntity>;
}

/**
 * Builds the connection graph and discovers referral paths. Direct connections
 * form the first degree; the service synthesizes deterministic second-degree
 * reach (a connection's colleagues at the same company) so realistic multi-hop
 * paths like "You -> Rahul -> Amit" exist. All algorithms come from the
 * framework-free scoring-core.
 */
@Injectable()
export class GraphService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async build(userId: string): Promise<BuiltGraph> {
    const connections = await this.store.connections.findByUser(userId);
    const directPeople = await this.store.people.findManyByIds(
      connections.map((c) => c.personId),
    );
    const personById = new Map(directPeople.map((p) => [p.id, p]));
    const directByPersonId = new Map(
      connections.map((c) => [c.personId, c]),
    );

    const people: GraphPerson[] = [{ id: SELF_ID, fullName: 'You' }];
    const links: GraphLink[] = [];

    for (const conn of connections) {
      const person = personById.get(conn.personId);
      if (!person) continue;
      people.push({
        id: person.id,
        fullName: person.fullName,
        title: person.currentTitle,
        company: person.companyName,
      });
      links.push({
        from: SELF_ID,
        to: person.id,
        strength: conn.relationshipStrength,
      });

      // Synthesize second-degree colleagues this connection can introduce.
      for (const colleague of this.synthesizeSecondDegree(person)) {
        people.push(colleague.person);
        personById.set(colleague.person.id, colleague.entity);
        links.push({
          from: person.id,
          to: colleague.person.id,
          strength: colleague.strength,
        });
      }
    }

    return { people, links, directByPersonId, personById };
  }

  /** Discover ranked paths from the user to people at the target company. */
  async discover(userId: string, targetCompany: string, limit = 8) {
    const graph = await this.build(userId);
    return discoverPaths(SELF_ID, targetCompany, graph.people, graph.links, {
      maxHops: 3,
      limit,
    });
  }

  /** A React Flow-ready graph projection. */
  async toNetworkGraph(userId: string, depth = 2): Promise<NetworkGraph> {
    const graph = await this.build(userId);
    const maxDegree = depth;

    // Compute degree via BFS from self.
    const degree = new Map<string, number>([[SELF_ID, 0]]);
    const adjacency = new Map<string, string[]>();
    for (const link of graph.links) {
      (adjacency.get(link.from) ?? adjacency.set(link.from, []).get(link.from)!).push(link.to);
      (adjacency.get(link.to) ?? adjacency.set(link.to, []).get(link.to)!).push(link.from);
    }
    const queue = [SELF_ID];
    while (queue.length) {
      const id = queue.shift()!;
      const d = degree.get(id)!;
      if (d >= maxDegree) continue;
      for (const next of adjacency.get(id) ?? []) {
        if (!degree.has(next)) {
          degree.set(next, d + 1);
          queue.push(next);
        }
      }
    }

    const nodes = graph.people
      .filter((p) => degree.has(p.id))
      .map((p) => {
        const d = degree.get(p.id) ?? maxDegree;
        const conn = graph.directByPersonId.get(p.id);
        return {
          id: p.id,
          label: p.fullName,
          type:
            p.id === SELF_ID
              ? ('self' as const)
              : ('person' as const),
          degree: d,
          company: p.company,
          cluster: p.company,
          relationshipStrength: conn?.relationshipStrength,
        };
      });

    const visible = new Set(nodes.map((n) => n.id));
    const edges = graph.links
      .filter((l) => visible.has(l.from) && visible.has(l.to))
      .map((l, i) => ({
        id: `e${i}`,
        source: l.from,
        target: l.to,
        strength: l.strength,
        highlighted: false,
      }));

    return { nodes, edges };
  }

  /**
   * Deterministically generates a connection's colleagues at the same company.
   * Only well-placed connections (senior/manager) "bridge" to others, mirroring
   * how influential contacts can introduce you to their team.
   */
  private synthesizeSecondDegree(
    person: PersonEntity,
  ): { person: GraphPerson; entity: PersonEntity; strength: number }[] {
    if (!person.companyName) return [];
    const title = person.currentTitle?.toLowerCase() ?? '';
    const bridges =
      title.includes('manager') ||
      title.includes('staff') ||
      title.includes('senior');
    if (!bridges) return [];

    const seed = hashCode(person.id);
    const count = (seed % 2) + 1; // 1-2 colleagues
    const out: {
      person: GraphPerson;
      entity: PersonEntity;
      strength: number;
    }[] = [];

    const colleagueTitles = [
      'Backend Engineer',
      'Senior Backend Engineer',
      'Engineering Manager',
      'Staff Engineer',
    ];
    const names = ['Amit Verma', 'Sneha Iyer', 'Karan Patel', 'Divya Rao'];

    for (let i = 0; i < count; i++) {
      const idx = (seed + i) % names.length;
      const id = `${person.id}-second-${i}`;
      const colleague: PersonEntity = {
        id,
        fullName: names[idx]!,
        currentTitle: colleagueTitles[(seed + i) % colleagueTitles.length],
        companyName: person.companyName,
        seniority: 'senior',
        previousCompanies: [],
        schools: person.schools,
        degrees: [],
        skills: ['TypeScript', 'Node.js', 'System Design'],
      };
      out.push({
        person: {
          id,
          fullName: colleague.fullName,
          title: colleague.currentTitle,
          company: colleague.companyName,
        },
        entity: colleague,
        // Second-degree edge strength is moderate.
        strength: 0.55 + ((seed + i) % 3) * 0.1,
      });
    }
    return out;
  }
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

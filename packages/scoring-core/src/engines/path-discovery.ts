/**
 * Path discovery over the connection graph. Framework-free BFS that finds the
 * shortest/strongest paths from the user to people at a target company.
 * Keeps the graph algorithm independent of any database or ORM.
 */

export interface GraphPerson {
  id: string;
  fullName: string;
  title?: string;
  company?: string;
}

export interface GraphLink {
  /** Both endpoints are person ids ("self" is the user's own id). */
  from: string;
  to: string;
  /** [0,1] edge weight. */
  strength: number;
}

export interface DiscoveredPath {
  nodes: GraphPerson[];
  /** Multiplicative edge strength along the path, in [0,1]. */
  pathStrength: number;
  hops: number;
}

export interface DiscoverOptions {
  maxHops?: number;
  /** Cap on number of paths returned, strongest first. */
  limit?: number;
}

/**
 * Find paths from `selfId` to any person currently at `targetCompany`.
 * Uses bounded BFS; ranks by multiplicative edge strength then fewer hops.
 */
export function discoverPaths(
  selfId: string,
  targetCompany: string,
  people: GraphPerson[],
  links: GraphLink[],
  options: DiscoverOptions = {},
): DiscoveredPath[] {
  const maxHops = options.maxHops ?? 3;
  const limit = options.limit ?? 10;

  const personById = new Map(people.map((p) => [p.id, p]));
  const adjacency = new Map<string, { to: string; strength: number }[]>();
  for (const link of links) {
    if (!adjacency.has(link.from)) adjacency.set(link.from, []);
    if (!adjacency.has(link.to)) adjacency.set(link.to, []);
    adjacency.get(link.from)!.push({ to: link.to, strength: link.strength });
    // Treat the graph as undirected for reachability.
    adjacency.get(link.to)!.push({ to: link.from, strength: link.strength });
  }

  const targetCompanyLc = targetCompany.toLowerCase();
  const results: DiscoveredPath[] = [];

  // BFS frontier carrying the path taken and accumulated strength.
  interface Frontier {
    id: string;
    path: string[];
    strength: number;
  }
  const queue: Frontier[] = [{ id: selfId, path: [selfId], strength: 1 }];
  // Best strength seen per node to prune weaker revisits.
  const bestStrength = new Map<string, number>([[selfId, 1]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const hops = current.path.length - 1;
    if (hops >= maxHops) continue;

    for (const edge of adjacency.get(current.id) ?? []) {
      if (current.path.includes(edge.to)) continue; // no cycles
      const person = personById.get(edge.to);
      if (!person) continue;

      const newStrength = current.strength * edge.strength;
      const newPath = [...current.path, edge.to];

      // Record a result when we reach someone at the target company.
      if (person.company?.toLowerCase() === targetCompanyLc) {
        results.push({
          nodes: newPath.map(
            (id) => personById.get(id) ?? { id, fullName: 'You' },
          ),
          pathStrength: newStrength,
          hops: newPath.length - 1,
        });
      }

      // Continue exploring if this is a strictly better route to `edge.to`.
      const prevBest = bestStrength.get(edge.to) ?? 0;
      if (newStrength > prevBest) {
        bestStrength.set(edge.to, newStrength);
        queue.push({ id: edge.to, path: newPath, strength: newStrength });
      }
    }
  }

  // Strongest path first; break ties by fewer hops.
  results.sort((a, b) => {
    if (b.pathStrength !== a.pathStrength) return b.pathStrength - a.pathStrength;
    return a.hops - b.hops;
  });

  // De-duplicate by target person (keep the strongest path to each).
  const seenTargets = new Set<string>();
  const unique: DiscoveredPath[] = [];
  for (const path of results) {
    const last = path.nodes[path.nodes.length - 1];
    if (!last || seenTargets.has(last.id)) continue;
    seenTargets.add(last.id);
    unique.push(path);
    if (unique.length >= limit) break;
  }

  return unique;
}

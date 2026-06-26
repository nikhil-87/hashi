import { describe, expect, it } from 'vitest';
import {
  discoverPaths,
  type GraphLink,
  type GraphPerson,
} from './engines/path-discovery.js';
import { rankRoleAware } from './engines/role-aware-ranking.js';
import { computeNetworkMetrics } from './engines/network-metrics.js';

describe('path discovery', () => {
  const people: GraphPerson[] = [
    { id: 'self', fullName: 'You' },
    { id: 'rahul', fullName: 'Rahul', company: 'Bridge Co', title: 'Engineer' },
    { id: 'amit', fullName: 'Amit', company: 'Microsoft', title: 'Backend Engineer' },
    { id: 'priya', fullName: 'Priya', company: 'Microsoft', title: 'Recruiter' },
    { id: 'isolated', fullName: 'Isolated', company: 'Microsoft' },
  ];
  const links: GraphLink[] = [
    { from: 'self', to: 'rahul', strength: 0.9 },
    { from: 'rahul', to: 'amit', strength: 0.8 },
    { from: 'self', to: 'priya', strength: 0.5 },
  ];

  it('finds You -> Rahul -> Amit path to the target company', () => {
    const paths = discoverPaths('self', 'Microsoft', people, links);
    const names = paths.map((p) => p.nodes.map((n) => n.fullName).join(' -> '));
    expect(names).toContain('You -> Rahul -> Amit');
  });

  it('ranks by path strength first (strong 2-hop beats weak 1-hop)', () => {
    const paths = discoverPaths('self', 'Microsoft', people, links);
    // self->rahul(0.9)->amit(0.8)=0.72 is stronger than self->priya(0.5).
    expect(paths[0]?.nodes[paths[0].nodes.length - 1]?.fullName).toBe('Amit');
    expect(paths[0]?.pathStrength).toBeCloseTo(0.72);
  });

  it('breaks strength ties by fewer hops', () => {
    const tiePeople: GraphPerson[] = [
      { id: 'self', fullName: 'You' },
      { id: 'direct', fullName: 'Direct', company: 'Target' },
      { id: 'mid', fullName: 'Mid' },
      { id: 'far', fullName: 'Far', company: 'Target' },
    ];
    const tieLinks: GraphLink[] = [
      { from: 'self', to: 'direct', strength: 0.6 },
      { from: 'self', to: 'mid', strength: 1 },
      { from: 'mid', to: 'far', strength: 0.6 },
    ];
    const paths = discoverPaths('self', 'Target', tiePeople, tieLinks);
    // Both reach 0.6 strength; the 1-hop "Direct" should win the tie.
    expect(paths[0]?.nodes[paths[0].nodes.length - 1]?.fullName).toBe('Direct');
  });

  it('does not reach isolated nodes', () => {
    const paths = discoverPaths('self', 'Microsoft', people, links);
    const reached = paths.flatMap((p) => p.nodes.map((n) => n.id));
    expect(reached).not.toContain('isolated');
  });

  it('respects maxHops', () => {
    const paths = discoverPaths('self', 'Microsoft', people, links, {
      maxHops: 1,
    });
    // Only Priya is reachable within 1 hop.
    expect(paths.every((p) => p.hops <= 1)).toBe(true);
  });

  it('avoids cycles', () => {
    const cyclic: GraphLink[] = [
      { from: 'self', to: 'a', strength: 0.9 },
      { from: 'a', to: 'b', strength: 0.9 },
      { from: 'b', to: 'a', strength: 0.9 },
    ];
    const cyclicPeople: GraphPerson[] = [
      { id: 'self', fullName: 'You' },
      { id: 'a', fullName: 'A' },
      { id: 'b', fullName: 'B', company: 'Target' },
    ];
    const paths = discoverPaths('self', 'Target', cyclicPeople, cyclic);
    expect(paths[0]?.nodes.map((n) => n.id)).toEqual(['self', 'a', 'b']);
  });
});

describe('role-aware ranking', () => {
  it('boosts on-family roles above off-family of similar base score', () => {
    const ranked = rankRoleAware(
      [
        { baseScore: 70, title: 'Backend Engineer' },
        { baseScore: 72, title: 'Recruiter' },
      ],
      'Backend Engineer',
    );
    expect(ranked[0]?.candidate.title).toBe('Backend Engineer');
  });

  it('keeps a much stronger off-family path near the top', () => {
    const ranked = rankRoleAware(
      [
        { baseScore: 95, title: 'Recruiter' },
        { baseScore: 60, title: 'Backend Engineer' },
      ],
      'Backend Engineer',
    );
    expect(ranked[0]?.candidate.title).toBe('Recruiter');
  });

  it('is a no-op when no target role is given', () => {
    const ranked = rankRoleAware(
      [{ baseScore: 50, title: 'X' }],
      undefined,
    );
    expect(ranked[0]?.roleAdjusted).toBe(false);
    expect(ranked[0]?.adjustedScore).toBe(50);
  });
});

describe('network metrics', () => {
  it('computes scores and reachable companies', () => {
    const metrics = computeNetworkMetrics({
      connections: [
        { relationshipStrength: 0.8, currentCompany: 'Microsoft' },
        { relationshipStrength: 0.6, currentCompany: 'Google' },
        { relationshipStrength: 0.4, currentCompany: 'Microsoft' },
      ],
      secondDegreeCount: 50,
    });
    expect(metrics.firstDegree).toBe(3);
    expect(metrics.reachableCompanies).toBe(2);
    expect(metrics.totalConnections).toBe(53);
    expect(metrics.networkScore).toBeGreaterThanOrEqual(0);
    expect(metrics.networkScore).toBeLessThanOrEqual(100);
    expect(metrics.referralScore).toBeGreaterThanOrEqual(0);
  });

  it('handles an empty network', () => {
    const metrics = computeNetworkMetrics({
      connections: [],
      secondDegreeCount: 0,
    });
    expect(metrics.networkScore).toBe(0);
    expect(metrics.referralScore).toBe(0);
  });
});

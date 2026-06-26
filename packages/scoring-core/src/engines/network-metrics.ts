import type { NetworkMetrics } from '@hashi/shared-types';
import { clamp, round } from '../math.js';

export interface NetworkInput {
  /** Direct connections with their strength and current company. */
  connections: {
    relationshipStrength: number;
    currentCompany?: string;
  }[];
  /** Count of distinct second-degree people reachable. */
  secondDegreeCount: number;
}

/**
 * Derives the Network Score, Referral Score, and reachability metrics shown in
 * the right panel and feed. Deterministic and explainable by construction.
 */
export function computeNetworkMetrics(input: NetworkInput): NetworkMetrics {
  const firstDegree = input.connections.length;
  const companies = new Set(
    input.connections
      .map((c) => c.currentCompany?.toLowerCase())
      .filter((c): c is string => !!c),
  );

  const avgStrength =
    firstDegree === 0
      ? 0
      : input.connections.reduce((a, c) => a + c.relationshipStrength, 0) /
        firstDegree;

  // Network score rewards breadth (size + reach) on a saturating curve.
  const sizeScore = clamp(firstDegree / 150);
  const reachScore = clamp(
    (firstDegree + input.secondDegreeCount) / 1000,
  );
  const companyScore = clamp(companies.size / 60);
  const networkScore = round(
    clamp(0.4 * sizeScore + 0.35 * reachScore + 0.25 * companyScore) * 100,
  );

  // Referral score rewards relationship quality + company spread.
  const referralScore = round(
    clamp(0.6 * avgStrength + 0.4 * companyScore) * 100,
  );

  return {
    totalConnections: firstDegree + input.secondDegreeCount,
    firstDegree,
    secondDegree: input.secondDegreeCount,
    reachableCompanies: companies.size,
    networkScore,
    referralScore,
  };
}

import type { Seniority } from '@hashi/shared-types';
import { canonical } from './math.js';
import { roleFamilies, seniorityRank } from './config.js';

/** Identify the role family of a free-form job title. */
export function roleFamilyOf(title: string | undefined): string | null {
  if (!title) return null;
  const t = canonical(title);
  for (const [family, keywords] of Object.entries(roleFamilies)) {
    if (keywords.some((k) => t.includes(k))) return family;
  }
  return null;
}

/** True when two titles belong to the same role family. */
export function sameRoleFamily(
  a: string | undefined,
  b: string | undefined,
): boolean {
  const fa = roleFamilyOf(a);
  const fb = roleFamilyOf(b);
  return fa !== null && fa === fb;
}

/** Seniority closeness in [0, 1]; 1 = identical level. */
export function senioritySimilarity(
  a: Seniority | undefined,
  b: Seniority | undefined,
): number {
  if (!a || !b) return 0.4; // unknown → neutral-ish
  const diff = Math.abs(seniorityRank[a] - seniorityRank[b]);
  // Max meaningful distance is ~6; closer levels score higher.
  return Math.max(0, 1 - diff / 6);
}

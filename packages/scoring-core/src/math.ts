/** Pure numeric helpers shared by all scoring engines. */

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/** Normalize a value within [min, max] to [0, 1]. */
export function normalize(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return clamp((value - min) / (max - min));
}

/** Round to N decimals to keep scores stable and presentable. */
export function round(value: number, decimals = 0): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/** Case/space-insensitive token for fuzzy set comparison. */
export function canonical(token: string): string {
  return token.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Jaccard similarity of two string sets in [0, 1]. */
export function jaccard(a: string[], b: string[]): number {
  const sa = new Set(a.map(canonical).filter(Boolean));
  const sb = new Set(b.map(canonical).filter(Boolean));
  if (sa.size === 0 && sb.size === 0) return 0;
  let intersection = 0;
  for (const item of sa) if (sb.has(item)) intersection++;
  const union = sa.size + sb.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/** Overlap coefficient: |A∩B| / min(|A|,|B|). Rewards subset coverage. */
export function overlapCoefficient(a: string[], b: string[]): number {
  const sa = new Set(a.map(canonical).filter(Boolean));
  const sb = new Set(b.map(canonical).filter(Boolean));
  if (sa.size === 0 || sb.size === 0) return 0;
  let intersection = 0;
  for (const item of sa) if (sb.has(item)) intersection++;
  return intersection / Math.min(sa.size, sb.size);
}

/** The canonical intersection of two string sets (deduped, canonicalized). */
export function intersect(a: string[], b: string[]): string[] {
  const sb = new Set(b.map(canonical));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of a) {
    const c = canonical(item);
    if (sb.has(c) && !seen.has(c)) {
      seen.add(c);
      out.push(item);
    }
  }
  return out;
}

/** True if any canonical element is shared. */
export function hasOverlap(a: string[], b: string[]): boolean {
  const sb = new Set(b.map(canonical));
  return a.some((item) => sb.has(canonical(item)));
}

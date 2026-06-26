import { z } from 'zod';

/** Standard async job acknowledgement (resume parse, outreach gen, etc.). */
export const jobAckSchema = z.object({
  jobId: z.string(),
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
});
export type JobAck = z.infer<typeof jobAckSchema>;

/** Cursor-paginated list envelope. */
export function paginatedSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
}
export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

/** Reachability / network analysis metrics for the right panel and feed. */
export const networkMetricsSchema = z.object({
  totalConnections: z.number().int(),
  firstDegree: z.number().int(),
  secondDegree: z.number().int(),
  reachableCompanies: z.number().int(),
  networkScore: z.number().min(0).max(100),
  referralScore: z.number().min(0).max(100),
});
export type NetworkMetrics = z.infer<typeof networkMetricsSchema>;

/** A company in the reachability heatmap. */
export const reachabilityCellSchema = z.object({
  company: z.string(),
  reachStrength: z.number().min(0).max(100),
  pathCount: z.number().int(),
  bestDegree: z.number().int(),
});
export type ReachabilityCell = z.infer<typeof reachabilityCellSchema>;

export const healthSchema = z.object({
  status: z.enum(['ok', 'degraded', 'down']),
  db: z.boolean(),
  redis: z.boolean(),
  ai: z.boolean(),
});
export type Health = z.infer<typeof healthSchema>;

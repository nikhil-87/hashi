import { z } from 'zod';
import { pathNodeSchema } from './referral.js';

/** Node for the React Flow network explorer. */
export const graphNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['self', 'person', 'company']),
  degree: z.number().int().min(0),
  company: z.string().optional(),
  /** Cluster key for company/skill clustering. */
  cluster: z.string().optional(),
  relationshipStrength: z.number().min(0).max(1).optional(),
});
export type GraphNode = z.infer<typeof graphNodeSchema>;

export const graphEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  strength: z.number().min(0).max(1),
  /** True when part of a highlighted referral path. */
  highlighted: z.boolean().default(false),
});
export type GraphEdge = z.infer<typeof graphEdgeSchema>;

export const networkGraphSchema = z.object({
  nodes: z.array(graphNodeSchema),
  edges: z.array(graphEdgeSchema),
});
export type NetworkGraph = z.infer<typeof networkGraphSchema>;

/** Re-export for convenience in graph contexts. */
export { pathNodeSchema };

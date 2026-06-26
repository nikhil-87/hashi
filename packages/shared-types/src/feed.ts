import { z } from 'zod';

/** The kinds of intelligence cards shown in the feed. */
export const feedItemTypeSchema = z.enum([
  'network_reach_increased',
  'new_alumni_opportunity',
  'referral_path_improvement',
  'network_opportunity_alert',
  'top_referral_target',
  'ai_suggestion',
  'company_insight',
]);
export type FeedItemType = z.infer<typeof feedItemTypeSchema>;

/** An action button on a feed card. */
export const feedActionSchema = z.object({
  label: z.string(),
  /** Client-side intent the FE knows how to route. */
  action: z.enum([
    'view_paths',
    'explore_network',
    'view_alumni',
    'generate_outreach',
    'compare_paths',
    'generate_message',
    'explore_opportunities',
    'view_profile',
    'generate_strategy',
  ]),
  /** Arbitrary payload (ids) for the action. */
  payload: z.record(z.string(), z.unknown()).optional(),
});
export type FeedAction = z.infer<typeof feedActionSchema>;

export const feedItemSchema = z.object({
  id: z.string(),
  type: feedItemTypeSchema,
  title: z.string(),
  insight: z.string(),
  reason: z.string().optional(),
  /** Optional before/after scores for "improvement" cards. */
  oldScore: z.number().optional(),
  newScore: z.number().optional(),
  /** Optional named subject (e.g. a top referral target). */
  subjectName: z.string().optional(),
  subjectScore: z.number().optional(),
  actions: z.array(feedActionSchema).default([]),
  createdAt: z.string().datetime(),
});
export type FeedItem = z.infer<typeof feedItemSchema>;

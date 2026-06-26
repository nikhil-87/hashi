import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  avatarUrl: z.string().url().nullable().optional(),
  createdAt: z.string().datetime(),
});
export type User = z.infer<typeof userSchema>;

export const registerRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
});
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof authTokensSchema>;

export const authResponseSchema = authTokensSchema.extend({
  user: userSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

/** The candidate's self-managed profile. */
export const profileSchema = z.object({
  id: z.string(),
  headline: z.string().optional(),
  location: z.string().optional(),
  currentCompany: z.string().optional(),
  currentTitle: z.string().optional(),
  skills: z.array(z.string()).default([]),
  schools: z.array(z.string()).default([]),
  /** Derived network/referral metrics shown in the right panel. */
  networkScore: z.number().min(0).max(100).optional(),
  referralScore: z.number().min(0).max(100).optional(),
});
export type Profile = z.infer<typeof profileSchema>;

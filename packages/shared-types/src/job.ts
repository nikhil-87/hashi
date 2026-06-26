import { z } from 'zod';
import { senioritySchema } from './connection.js';

export const companySchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string().optional(),
  industry: z.string().optional(),
  logoUrl: z.string().url().optional(),
});
export type Company = z.infer<typeof companySchema>;

/** Structured metadata parsed from a job description. */
export const jobSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: companySchema.optional(),
  companyName: z.string().optional(),
  seniority: senioritySchema.optional(),
  requiredSkills: z.array(z.string()).default([]),
  preferredSkills: z.array(z.string()).default([]),
  minYearsExperience: z.number().optional(),
  techStack: z.array(z.string()).default([]),
  industry: z.string().optional(),
  rawDescription: z.string().optional(),
  createdAt: z.string().datetime(),
});
export type Job = z.infer<typeof jobSchema>;

export const createJobRequestSchema = z.object({
  description: z.string().min(20),
  title: z.string().optional(),
  companyName: z.string().optional(),
});
export type CreateJobRequest = z.infer<typeof createJobRequestSchema>;

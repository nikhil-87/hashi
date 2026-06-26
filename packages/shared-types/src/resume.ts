import { z } from 'zod';
import { senioritySchema } from './connection.js';

export const educationSchema = z.object({
  school: z.string(),
  degree: z.string().optional(),
  field: z.string().optional(),
  startYear: z.number().int().optional(),
  endYear: z.number().int().optional(),
  cgpa: z.number().optional(),
  /** Clubs/societies the person was part of at this school. */
  societies: z.array(z.string()).default([]),
});
export type Education = z.infer<typeof educationSchema>;

export const experienceSchema = z.object({
  company: z.string(),
  title: z.string(),
  seniority: senioritySchema.optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isCurrent: z.boolean().default(false),
  description: z.string().optional(),
  skills: z.array(z.string()).default([]),
});
export type Experience = z.infer<typeof experienceSchema>;

export const projectSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  skills: z.array(z.string()).default([]),
  url: z.string().url().optional(),
});
export type Project = z.infer<typeof projectSchema>;

export const certificationSchema = z.object({
  name: z.string(),
  issuer: z.string().optional(),
  year: z.number().int().optional(),
});
export type Certification = z.infer<typeof certificationSchema>;

/** Structured data extracted from a resume, stored separately from the file. */
export const structuredResumeSchema = z.object({
  fullName: z.string().optional(),
  headline: z.string().optional(),
  email: z.string().email().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  education: z.array(educationSchema).default([]),
  experience: z.array(experienceSchema).default([]),
  projects: z.array(projectSchema).default([]),
  certifications: z.array(certificationSchema).default([]),
  skills: z.array(z.string()).default([]),
  achievements: z.array(z.string()).default([]),
  /** Sports / athletics involvement. */
  sports: z.array(z.string()).default([]),
  /** Volunteering and community work. */
  volunteering: z.array(z.string()).default([]),
  /** Personal interests / hobbies. */
  interests: z.array(z.string()).default([]),
  /** Spoken/written languages. */
  languages: z.array(z.string()).default([]),
  /** Total years of professional experience, derived. */
  yearsOfExperience: z.number().optional(),
});
export type StructuredResume = z.infer<typeof structuredResumeSchema>;

export const resumeStatusSchema = z.enum([
  'uploaded',
  'processing',
  'ready',
  'failed',
]);
export type ResumeStatus = z.infer<typeof resumeStatusSchema>;

export const resumeSchema = z.object({
  id: z.string(),
  fileUrl: z.string().url(),
  fileName: z.string(),
  status: resumeStatusSchema,
  structured: structuredResumeSchema.nullable(),
  createdAt: z.string().datetime(),
});
export type Resume = z.infer<typeof resumeSchema>;

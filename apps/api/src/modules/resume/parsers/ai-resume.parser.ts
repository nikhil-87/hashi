import {
  structuredResumeSchema,
  type StructuredResume,
} from '@hashi/shared-types';
import type { AIProvider } from '../../../core/ports/ai-provider.port';
import type {
  ResumeParser,
  StoredFileRef,
} from '../../../core/ports/resume-parser.port';
import { LocalResumeParser } from './local-resume.parser';

/**
 * AI-backed resume parser. Asks the configured AIProvider to return strict JSON
 * matching StructuredResume, and falls back to the local heuristic parser if AI
 * is unavailable or returns malformed output. Business logic only sees the
 * ResumeParser port.
 */
export class AiResumeParser implements ResumeParser {
  readonly name = 'ai';
  private readonly fallback = new LocalResumeParser();

  constructor(private readonly ai: AIProvider) {}

  async parse(file: StoredFileRef): Promise<StructuredResume> {
    if (!file.text) return this.fallback.parse(file);

    const system =
      'You extract structured data from resumes. Respond with ONLY valid ' +
      'JSON, no markdown fences, matching the requested schema.';
    const prompt = [
      'Extract this resume into JSON with keys: fullName, headline, email,',
      'location, education[] (school, degree, field, startYear, endYear, cgpa),',
      'experience[] (company, title, seniority, startDate, endDate, isCurrent,',
      'description, skills[]), projects[] (name, description, skills[], url),',
      'certifications[] (name, issuer, year), skills[], achievements[],',
      'yearsOfExperience (number).',
      '',
      'Resume text:',
      file.text.slice(0, 8000),
    ].join('\n');

    const result = await this.ai.complete({
      system,
      prompt,
      temperature: 0.1,
      maxTokens: 2048,
    });

    if (result.isFallback) return this.fallback.parse(file);

    try {
      const json = JSON.parse(stripFences(result.text));
      const parsed = structuredResumeSchema.safeParse(json);
      if (parsed.success) return parsed.data;
    } catch {
      // fall through to heuristic parser
    }
    return this.fallback.parse(file);
  }
}

function stripFences(text: string): string {
  return text
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
}

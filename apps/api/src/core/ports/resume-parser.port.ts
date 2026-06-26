import type { StructuredResume } from '@hashi/shared-types';

export interface StoredFileRef {
  url: string;
  fileName: string;
  /** Raw extracted text, when available, to aid parsing. */
  text?: string;
}

/**
 * Resume parsing abstraction. Implementations (Gemini, local heuristic, future
 * providers) all return the same StructuredResume. Business logic never depends
 * on a specific parser.
 */
export interface ResumeParser {
  readonly name: string;
  parse(file: StoredFileRef): Promise<StructuredResume>;
}

export const RESUME_PARSER = Symbol('RESUME_PARSER');

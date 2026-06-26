export interface AICompletionRequest {
  /** System framing / role instructions. */
  system?: string;
  /** The user prompt, already populated with structured data. */
  prompt: string;
  /** Soft cap on output length. */
  maxTokens?: number;
  temperature?: number;
}

export interface AICompletionResult {
  text: string;
  /** Which provider produced this (or 'null' for the deterministic fallback). */
  provider: string;
  /** True when produced by the deterministic fallback (AI unavailable). */
  isFallback: boolean;
}

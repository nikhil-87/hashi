import type {
  AICompletionRequest,
  AICompletionResult,
} from './ai.types';

/**
 * Vendor-agnostic AI port. Business logic depends only on this interface —
 * never on Gemini/OpenAI/Claude SDKs. Swapping providers is a config change.
 */
export interface AIProvider {
  readonly name: string;
  complete(request: AICompletionRequest): Promise<AICompletionResult>;
  isHealthy(): Promise<boolean>;
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');

import type { AIProvider } from '../../../core/ports/ai-provider.port';
import type {
  AICompletionRequest,
  AICompletionResult,
} from '../../../core/ports/ai.types';

/**
 * Deterministic fallback "AI". Used when no provider is configured or the real
 * provider fails. It echoes the structured prompt content so that core features
 * keep working — Hashi never hard-depends on AI availability.
 */
export class NullAIProvider implements AIProvider {
  readonly name = 'null';

  async complete(request: AICompletionRequest): Promise<AICompletionResult> {
    // The prompt is already built from structured, personalized data upstream,
    // so returning it verbatim yields a usable, non-generic result.
    return {
      text: request.prompt.trim(),
      provider: this.name,
      isFallback: true,
    };
  }

  async isHealthy(): Promise<boolean> {
    return true;
  }
}

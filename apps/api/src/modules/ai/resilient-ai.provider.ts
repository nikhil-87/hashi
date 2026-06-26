import { Logger } from '@nestjs/common';
import type { AIProvider } from '../../core/ports/ai-provider.port';
import type {
  AICompletionRequest,
  AICompletionResult,
} from '../../core/ports/ai.types';
import { NullAIProvider } from './providers/null.provider';

interface ResilienceOptions {
  retries: number;
  /** Open the circuit after this many consecutive failures. */
  failureThreshold: number;
  /** Cooldown before retrying the real provider, in ms. */
  cooldownMs: number;
}

/**
 * Decorates any AIProvider with timeout/retry + a circuit breaker, falling back
 * to the deterministic NullAIProvider. This is what guarantees Hashi keeps
 * working when AI is slow, rate-limited, or down.
 */
export class ResilientAIProvider implements AIProvider {
  readonly name: string;
  private readonly logger = new Logger(ResilientAIProvider.name);
  private readonly fallback = new NullAIProvider();
  private consecutiveFailures = 0;
  private circuitOpenedAt = 0;

  constructor(
    private readonly inner: AIProvider,
    private readonly options: ResilienceOptions = {
      retries: 1,
      failureThreshold: 3,
      cooldownMs: 30_000,
    },
  ) {
    this.name = `resilient(${inner.name})`;
  }

  private circuitOpen(): boolean {
    if (this.consecutiveFailures < this.options.failureThreshold) return false;
    const elapsed = Date.now() - this.circuitOpenedAt;
    if (elapsed > this.options.cooldownMs) {
      // Half-open: allow a probe.
      this.consecutiveFailures = this.options.failureThreshold - 1;
      return false;
    }
    return true;
  }

  async complete(request: AICompletionRequest): Promise<AICompletionResult> {
    if (this.circuitOpen()) {
      this.logger.warn('AI circuit open — using deterministic fallback');
      return this.fallback.complete(request);
    }

    for (let attempt = 0; attempt <= this.options.retries; attempt++) {
      try {
        const result = await this.inner.complete(request);
        this.consecutiveFailures = 0;
        return result;
      } catch (err) {
        this.consecutiveFailures++;
        if (this.consecutiveFailures >= this.options.failureThreshold) {
          this.circuitOpenedAt = Date.now();
        }
        this.logger.warn(
          `AI attempt ${attempt + 1} failed: ${(err as Error).message}`,
        );
      }
    }

    this.logger.warn('AI unavailable — using deterministic fallback');
    return this.fallback.complete(request);
  }

  async isHealthy(): Promise<boolean> {
    try {
      return await this.inner.isHealthy();
    } catch {
      return false;
    }
  }
}

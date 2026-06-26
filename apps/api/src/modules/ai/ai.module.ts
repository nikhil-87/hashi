import { Module } from '@nestjs/common';
import { AppConfig } from '../../common/config/app.config';
import { AI_PROVIDER } from '../../core/ports/ai-provider.port';
import type { AIProvider } from '../../core/ports/ai-provider.port';
import { GeminiProvider } from './providers/gemini.provider';
import { NullAIProvider } from './providers/null.provider';
import { ResilientAIProvider } from './resilient-ai.provider';

/**
 * Binds the configured AIProvider via a factory. Switching providers is purely
 * a matter of the AI_PROVIDER env var — no business-logic change required.
 * The chosen provider is always wrapped for resilience.
 */
@Module({
  providers: [
    {
      provide: AI_PROVIDER,
      inject: [AppConfig],
      useFactory: (config: AppConfig): AIProvider => {
        const inner = selectProvider(config);
        return new ResilientAIProvider(inner);
      },
    },
  ],
  exports: [AI_PROVIDER],
})
export class AiModule {}

function selectProvider(config: AppConfig): AIProvider {
  switch (config.aiProvider) {
    case 'gemini': {
      const key = config.get('GEMINI_API_KEY');
      if (!key) return new NullAIProvider();
      return new GeminiProvider(key, config.get('GEMINI_MODEL', 'gemini-2.0-flash'));
    }
    // openai | claude | local adapters slot in here identically.
    default:
      return new NullAIProvider();
  }
}

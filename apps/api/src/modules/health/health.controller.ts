import { Controller, Get, Inject } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Health } from '@hashi/shared-types';
import { AI_PROVIDER } from '../../core/ports/ai-provider.port';
import type { AIProvider } from '../../core/ports/ai-provider.port';

@ApiTags('system')
@Controller('health')
export class HealthController {
  constructor(@Inject(AI_PROVIDER) private readonly ai: AIProvider) {}

  /** Lightweight health endpoint; also the keep-alive ping target. */
  @Get()
  async health(): Promise<Health> {
    const ai = await this.ai.isHealthy().catch(() => false);
    return {
      status: 'ok',
      db: true,
      redis: true,
      ai,
    };
  }
}

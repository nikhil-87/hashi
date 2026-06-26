import {
  rawConnectionSchema,
  type RawConnection,
} from '@hashi/shared-types';
import type {
  ConnectionProvider,
  ImportContext,
} from '../../../core/ports/connection-provider.port';

/** Accepts a hand-entered RawConnection[] payload (single or multiple). */
export class ManualConnectionProvider implements ConnectionProvider {
  readonly source = 'manual' as const;

  async fetchConnections(ctx: ImportContext): Promise<RawConnection[]> {
    if (!Array.isArray(ctx.payload)) {
      throw new Error('Manual provider expects an array of connections');
    }
    return ctx.payload
      .map((c: unknown) => rawConnectionSchema.safeParse(c))
      .filter(
        (r): r is { success: true; data: RawConnection } => r.success,
      )
      .map((r) => r.data);
  }
}

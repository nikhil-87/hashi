import type { ConnectionSource, RawConnection } from '@hashi/shared-types';

export interface ImportContext {
  userId: string;
  /** csv: raw text | manual: RawConnection[] | mock: count. */
  payload: string | number | RawConnection[];
}

/**
 * Source-agnostic connection ingestion. Every source (CSV, manual, mock, and
 * future LinkedIn) maps to the canonical RawConnection[]. Business logic never
 * knows where connections came from, so the source can change at any time.
 */
export interface ConnectionProvider {
  readonly source: ConnectionSource;
  fetchConnections(ctx: ImportContext): Promise<RawConnection[]>;
}

export const CONNECTION_PROVIDER_REGISTRY = Symbol(
  'CONNECTION_PROVIDER_REGISTRY',
);

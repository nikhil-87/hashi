import { Injectable } from '@nestjs/common';
import type { ConnectionSource } from '@hashi/shared-types';
import type { ConnectionProvider } from '../../core/ports/connection-provider.port';
import { MockConnectionProvider } from './providers/mock.provider';
import { CsvConnectionProvider } from './providers/csv.provider';
import { ManualConnectionProvider } from './providers/manual.provider';

/**
 * Resolves a ConnectionProvider by source. Adding a new source (e.g. LinkedIn)
 * means registering one class here — zero changes to business logic.
 */
@Injectable()
export class ConnectionProviderRegistry {
  private readonly providers = new Map<ConnectionSource, ConnectionProvider>();

  constructor() {
    this.register(new MockConnectionProvider());
    this.register(new CsvConnectionProvider());
    this.register(new ManualConnectionProvider());
  }

  register(provider: ConnectionProvider): void {
    this.providers.set(provider.source, provider);
  }

  resolve(source: ConnectionSource): ConnectionProvider {
    const provider = this.providers.get(source);
    if (!provider) {
      throw new Error(`No connection provider registered for "${source}"`);
    }
    return provider;
  }
}

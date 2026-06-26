import { Global, Module } from '@nestjs/common';
import { DATA_STORE } from '../../core/ports/data-store.port';
import { InMemoryDataStore } from './in-memory.store';

/**
 * Binds the DataStore port. Defaults to the in-memory adapter for zero-infra,
 * demo-stable operation. A Prisma adapter implementing the same port can be
 * swapped in here when PERSISTENCE=prisma, with no change to any service.
 */
@Global()
@Module({
  providers: [
    InMemoryDataStore,
    { provide: DATA_STORE, useExisting: InMemoryDataStore },
  ],
  exports: [DATA_STORE],
})
export class PersistenceModule {}

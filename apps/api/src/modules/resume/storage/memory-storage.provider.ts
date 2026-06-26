import type {
  StorageProvider,
  StoredFile,
} from '../../../core/ports/storage-provider.port';

/**
 * In-memory storage adapter for zero-infra demos. Returns a data URL so the
 * uploaded file remains retrievable within the process without external infra.
 */
export class MemoryStorageProvider implements StorageProvider {
  readonly name = 'memory';

  async upload(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<StoredFile> {
    const base64 = buffer.toString('base64');
    return {
      url: `data:${mimeType};base64,${base64}`,
      fileName,
    };
  }
}

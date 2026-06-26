import type {
  StorageProvider,
  StoredFile,
} from '../../../core/ports/storage-provider.port';

/**
 * Cloudinary storage adapter (production). Uploads via the unsigned/basic REST
 * endpoint so the only Cloudinary coupling lives here. Business logic depends
 * on the StorageProvider port, never on this class.
 */
export class CloudinaryStorageProvider implements StorageProvider {
  readonly name = 'cloudinary';

  constructor(
    private readonly cloudName: string,
    private readonly apiKey: string,
    private readonly apiSecret: string,
  ) {}

  async upload(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<StoredFile> {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await this.sign(`timestamp=${timestamp}`);
    const form = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    form.append('file', blob, fileName);
    form.append('api_key', this.apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${this.cloudName}/auto/upload`,
      { method: 'POST', body: form },
    );
    if (!res.ok) throw new Error(`Cloudinary upload failed: ${res.status}`);
    const data = (await res.json()) as { secure_url: string };
    return { url: data.secure_url, fileName };
  }

  private async sign(params: string): Promise<string> {
    const { createHash } = await import('node:crypto');
    return createHash('sha1')
      .update(params + this.apiSecret)
      .digest('hex');
  }
}

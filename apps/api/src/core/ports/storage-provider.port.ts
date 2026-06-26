export interface StoredFile {
  url: string;
  fileName: string;
}

/** Storage abstraction (Cloudinary in prod, local/in-memory for demos). */
export interface StorageProvider {
  readonly name: string;
  upload(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<StoredFile>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

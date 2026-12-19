import type { StorageProgressCallback } from "@/lib/types";

export abstract class StorageProvider {
  abstract upload(
    blob: Blob,
    title: string,
    onProgress?: StorageProgressCallback,
  ): Promise<string>;

  abstract getUrl(id: string): string;

  abstract delete(id: string): Promise<void>;
}

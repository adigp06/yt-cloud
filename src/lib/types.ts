export interface Folder {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultFile {
  id: string;
  folderId: string | null;
  name: string;
  videoId: string;
  size: number;
  checksum: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFolderInput {
  name: string;
}

export interface SaveFileInput {
  folderId?: string | null;
  name: string;
  videoId: string;
  size: number;
  checksum: string;
}

export interface StorageProgressCallback {
  (pct: number): void;
}

export interface CodecResult {
  blob: Blob;
  checksum: string;
}

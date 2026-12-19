export interface Folder {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultFile {
  id: string;
  userId: string;
  folderId: string | null;
  name: string;
  mimeType: string;
  size: number;
  videoId: string;
  checksumSha256: string;
  blockSize: number;
  createdAt: string;
}


export interface CreateFolderInput {
  name: string;
}

export interface SaveFileInput {
  folderId?: string | null;
  name: string;
  mimeType: string;
  size: number;
  videoId: string;
  checksumSha256: string;
  blockSize: number;
}

export interface StorageProgressCallback {
  (pct: number): void;
}

export interface CodecResult {
  blob: Blob;
  checksum: string;
}

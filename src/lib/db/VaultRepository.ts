import { supabase } from "@/lib/supabase/client";
import type {
  CreateFolderInput,
  Folder,
  SaveFileInput,
  VaultFile,
} from "@/lib/types";

interface FolderRow {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

interface FileRow {
  id: string;
  user_id: string;
  folder_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  youtube_video_id: string;
  checksum_sha256: string;
  block_size: number;
  created_at: string;
}

export class VaultRepository {
  constructor(private readonly client = supabase) {}

  async listFolders(): Promise<Folder[]> {
    const { data, error } = await this.client.from("folders").select("*").order("created_at");
    if (error) throw error;
    return (data as FolderRow[]).map(this.toFolder);
  }

  async createFolder(input: CreateFolderInput): Promise<Folder> {
    const { data: { user }, error: userError } = await this.client.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error("You must be signed in to create a folder.");

    const { data, error } = await this.client
      .from("folders")
      .insert({ user_id: user.id, name: input.name })
      .select("*")
      .single();
    if (error) throw error;
    return this.toFolder(data as FolderRow);
  }

  async deleteFolder(id: string): Promise<void> {
    const { error } = await this.client.from("folders").delete().eq("id", id);
    if (error) throw error;
  }

  async listFiles(folderId?: string | null): Promise<VaultFile[]> {
    let query = this.client.from("files").select("*").order("created_at", { ascending: false });
    if (folderId === null) query = query.is("folder_id", null);
    else if (folderId) query = query.eq("folder_id", folderId);
    const { data, error } = await query;
    if (error) throw error;
    return (data as FileRow[]).map(this.toFile);
  }

  async saveFile(input: SaveFileInput): Promise<VaultFile> {
    const { data: { user }, error: userError } = await this.client.auth.getUser();
    if (userError) throw userError;
    if (!user) throw new Error("You must be signed in to save a file.");

    const { data, error } = await this.client
      .from("files")
      .insert({
        user_id: user.id,
        folder_id: input.folderId ?? null,
        name: input.name,
        mime_type: input.mimeType,
        size_bytes: input.size,
        youtube_video_id: input.videoId,
        checksum_sha256: input.checksumSha256,
        block_size: input.blockSize,
      })
      .select("*")
      .single();
    if (error) throw error;
    return this.toFile(data as FileRow);
  }

  async deleteFile(id: string): Promise<void> {
    const { error } = await this.client.from("files").delete().eq("id", id);
    if (error) throw error;
  }

  private readonly toFolder = (row: FolderRow): Folder => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  private readonly toFile = (row: FileRow): VaultFile => ({
    id: row.id,
    userId: row.user_id,
    folderId: row.folder_id,
    name: row.name,
    mimeType: row.mime_type,
    size: row.size_bytes,
    videoId: row.youtube_video_id,
    checksumSha256: row.checksum_sha256,
    blockSize: row.block_size,
    createdAt: row.created_at,
  });
}

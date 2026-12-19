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
  folder_id: string | null;
  name: string;
  video_id: string;
  size: number;
  checksum: string;
  created_at: string;
  updated_at: string;
}

export class VaultRepository {
  async listFolders(): Promise<Folder[]> {
    const { data, error } = await supabase.from("folders").select("*").order("created_at");
    if (error) throw error;
    return (data as FolderRow[]).map(this.toFolder);
  }

  async createFolder(input: CreateFolderInput): Promise<Folder> {
    const { data, error } = await supabase
      .from("folders")
      .insert({ name: input.name })
      .select("*")
      .single();
    if (error) throw error;
    return this.toFolder(data as FolderRow);
  }

  async deleteFolder(id: string): Promise<void> {
    const { error } = await supabase.from("folders").delete().eq("id", id);
    if (error) throw error;
  }

  async listFiles(folderId?: string | null): Promise<VaultFile[]> {
    let query = supabase.from("files").select("*").order("created_at", { ascending: false });
    if (folderId === null) query = query.is("folder_id", null);
    else if (folderId) query = query.eq("folder_id", folderId);
    const { data, error } = await query;
    if (error) throw error;
    return (data as FileRow[]).map(this.toFile);
  }

  async saveFile(input: SaveFileInput): Promise<VaultFile> {
    const { data, error } = await supabase
      .from("files")
      .insert({
        folder_id: input.folderId ?? null,
        name: input.name,
        video_id: input.videoId,
        size: input.size,
        checksum: input.checksum,
      })
      .select("*")
      .single();
    if (error) throw error;
    return this.toFile(data as FileRow);
  }

  async deleteFile(id: string): Promise<void> {
    const { error } = await supabase.from("files").delete().eq("id", id);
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
    folderId: row.folder_id,
    name: row.name,
    videoId: row.video_id,
    size: row.size,
    checksum: row.checksum,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

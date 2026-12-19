"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, FileArchive, FileCode2, FileImage, FileText, Folder, FolderPlus, Grid2X2, List, LogOut, MoreHorizontal, Search, Settings2, Upload, UserRound, Video } from "lucide-react";
import { motion } from "framer-motion";
import { DecodeModal } from "@/components/vault/DecodeModal";
import { UploadModal } from "@/components/vault/UploadModal";
import { SignInCard } from "@/components/vault/SignInCard";
import type { Folder as VaultFolder, VaultFile } from "@/lib/types";
import { VaultRepository } from "@/lib/db/VaultRepository";
import { YouTubeProvider } from "@/lib/storage/YouTubeProvider";
import { supabase } from "@/lib/supabase/client";
import type { Session } from "@supabase/supabase-js";

const repository = new VaultRepository();

function formatBytes(bytes: number) { if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`; if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`; return `${(bytes / 1024 ** 3).toFixed(1)} GB`; }
function formatDate(date: string) { return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(date)); }
function FileIcon({ name }: { name: string }) { const ext = name.split(".").pop()?.toLowerCase(); const Icon = ext === "zip" || ext === "tar" ? FileArchive : ["png", "jpg", "jpeg", "gif"].includes(ext ?? "") ? FileImage : ["ts", "tsx", "js", "json"].includes(ext ?? "") ? FileCode2 : ext === "mp4" ? Video : FileText; return <Icon size={19} strokeWidth={1.5}/>; }

export default function VaultPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [decodeFile, setDecodeFile] = useState<VaultFile | null>(null);
  const [menu, setMenu] = useState<string | null>(null);

  // Auth state management
  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setAuthLoading(false);
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextFolders, nextFiles] = await Promise.all([repository.listFolders(), repository.listFiles(folderId)]);
      setFolders(nextFolders);
      setFiles(nextFiles);
    } catch {
      setFolders([]);
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("vault-search")?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const accessToken = session?.provider_token;

  const currentFolder = folders.find((folder) => folder.id === folderId);
  const visibleFiles = useMemo(() => files.filter((file) => file.name.toLowerCase().includes(search.toLowerCase())), [files, search]);
  const totalSize = files.reduce((sum, file) => sum + file.size, 0);

  const createFolder = async () => {
    const name = window.prompt("Folder name");
    if (name?.trim()) {
      await repository.createFolder({ name: name.trim() });
      await load();
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const deleteFile = async (file: VaultFile) => {
    if (!window.confirm(`Delete ${file.name} from your vault?`)) return;
    if (!accessToken) {
      alert("No access token available. Please sign in again.");
      return;
    }
    try {
      await Promise.all([repository.deleteFile(file.id), new YouTubeProvider(accessToken).delete(file.videoId)]);
      await load();
    } catch {
      // keep item visible if provider deletion fails
    }
  };

  if (authLoading) {
    return <main className="flex min-h-screen items-center justify-center bg-background p-5"><p className="font-mono text-xs text-zinc-600">LOADING SESSION…</p></main>;
  }

  // Show sign-in card when not authenticated
  if (!session || !accessToken) {
    return <SignInCard />;
  }

  return <main className="min-h-screen bg-background text-foreground">
    <div className="flex min-h-screen">
      <aside className="hidden w-[250px] shrink-0 flex-col border-r border-white/[.07] bg-[#0c0c0f] p-5 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-7 items-center justify-center rounded-[8px] bg-white text-[10px] font-black text-black">
            <span className="absolute inset-[5px] rounded-[3px] border-[1.5px] border-black"/>
            <span className="absolute size-1.5 rounded-full bg-black"/>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-zinc-100">yt-cloud</span>
        </div>
        <button onClick={() => setUploadOpen(true)} className="mt-9 flex h-10 items-center justify-center gap-2 rounded-lg bg-white text-sm font-medium text-black hover:bg-zinc-200">
          <Upload size={15}/> Upload file
        </button>
        <button onClick={() => void createFolder()} className="mt-2 flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[.1] text-sm text-zinc-300 hover:bg-white/[.05]">
          <FolderPlus size={15}/> New folder
        </button>
        <div className="mt-8 rounded-xl border border-white/[.08] bg-white/[.025] p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">Storage stats</span>
            <Settings2 size={13} className="text-zinc-600"/>
          </div>
          <p className="mt-5 font-mono text-2xl text-zinc-100">{files.length.toString().padStart(2, "0")}</p>
          <p className="mt-1 text-xs text-zinc-500">files in current folder</p>
          <div className="mt-5 flex justify-between border-t border-white/[.07] pt-3 font-mono text-[10px]">
            <span className="text-zinc-600">ORIGINAL BYTES</span>
            <span className="text-zinc-300">{formatBytes(totalSize)}</span>
          </div>
          <div className="mt-3 flex justify-between font-mono text-[10px]">
            <span className="text-zinc-600">API QUOTA</span>
            <span className="text-zinc-300">{Math.min(files.length, 6)} / 6 uploads</span>
          </div>
          <div className="mt-2 h-1 rounded-full bg-white/[.07]">
            <div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min(files.length / 6 * 100, 100)}%` }}/>
          </div>
        </div>
        <div className="mt-auto border-t border-white/[.07] pt-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-full border border-white/[.1] bg-white/[.05]">
              <UserRound size={15} className="text-zinc-400"/>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-zinc-300">Google account</p>
              <p className="font-mono text-[10px] text-zinc-600">CONNECTED</p>
            </div>
            <button onClick={handleSignOut} aria-label="Sign out" className="text-zinc-600 hover:text-white">
              <LogOut size={14}/>
            </button>
          </div>
        </div>
      </aside>
      <section className="min-w-0 flex-1">
        <header className="border-b border-white/[.07] px-5 py-5 sm:px-8">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-mono text-xs">
              <button onClick={() => setFolderId(null)} className={`${folderId ? "text-zinc-500 hover:text-white" : "text-zinc-200"}`}>My Vault</button>
              {currentFolder && <>
                <ChevronRight size={13} className="text-zinc-700"/>
                <span className="text-zinc-200">{currentFolder.name}</span>
              </>}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative hidden sm:block">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600"/>
                <input id="vault-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search files" className="h-9 w-48 rounded-lg border border-white/[.08] bg-white/[.025] pl-9 pr-14 text-xs text-zinc-200 outline-none placeholder:text-zinc-600 focus:border-white/20"/>
                <kbd className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[9px] text-zinc-600">⌘ K</kbd>
              </div>
              <div className="flex rounded-lg border border-white/[.08] p-0.5">
                <button onClick={() => setView("grid")} className={`rounded-md p-1.5 ${view === "grid" ? "bg-white/[.1] text-white" : "text-zinc-600"}`} aria-label="Grid view">
                  <Grid2X2 size={14}/>
                </button>
                <button onClick={() => setView("list")} className={`rounded-md p-1.5 ${view === "list" ? "bg-white/[.1] text-white" : "text-zinc-600"}`} aria-label="List view">
                  <List size={14}/>
                </button>
              </div>
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-[1400px] p-5 sm:p-8">
          <div className="mb-7 flex items-end justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.18em] text-zinc-600">{folderId ? "Folder" : "Workspace"}</p>
              <h1 className="mt-2 text-2xl font-medium tracking-tight text-white">{currentFolder?.name ?? "My Vault"}</h1>
            </div>
            <p className="font-mono text-[10px] text-zinc-600">{visibleFiles.length} {visibleFiles.length === 1 ? "ITEM" : "ITEMS"}</p>
          </div>
          {loading ? <div className="py-20 text-center font-mono text-xs text-zinc-600">LOADING VAULT…</div> : !visibleFiles.length && !folders.length ? <div className="rounded-2xl border border-dashed border-white/[.1] py-24 text-center">
            <span className="mx-auto flex size-11 items-center justify-center rounded-xl border border-white/[.1] bg-white/[.03] text-zinc-500">
              <Upload size={18}/>
            </span>
            <h2 className="mt-5 text-sm font-medium text-zinc-200">Your vault is empty</h2>
            <p className="mt-2 text-xs text-zinc-600">Upload a file to create your first private backup.</p>
            <button onClick={() => setUploadOpen(true)} className="mt-6 rounded-lg bg-white px-4 py-2 text-xs font-medium text-black hover:bg-zinc-200">
              Upload your first file
            </button>
          </div> : <div className={view === "grid" ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "space-y-2"}>
            {folders.map((folder) => <button key={folder.id} onDoubleClick={() => setFolderId(folder.id)} className="group flex items-center gap-4 rounded-xl border border-white/[.08] bg-surface p-4 text-left hover:border-white/[.16] hover:bg-surface-hover">
              <span className="flex size-10 items-center justify-center rounded-lg bg-amber-400/10 text-amber-300">
                <Folder size={19}/>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-zinc-200">{folder.name}</span>
                <span className="mt-1 block font-mono text-[10px] text-zinc-600">FOLDER</span>
              </span>
            </button>)}
            {visibleFiles.map((file) => <motion.div layout key={file.id} className={`group relative rounded-xl border border-white/[.08] bg-surface p-4 hover:border-white/[.16] hover:bg-surface-hover ${view === "list" ? "flex items-center gap-4" : ""}`}>
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/[.08] bg-white/[.035] text-zinc-400">
                  <FileIcon name={file.name}/>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-zinc-200">{file.name}</p>
                  <p className="mt-1 font-mono text-[10px] text-zinc-600">{formatBytes(file.size)} · {formatDate(file.createdAt)}</p>
                </div>
                <button onClick={() => setMenu(menu === file.id ? null : file.id)} className="rounded-md p-1 text-zinc-600 hover:bg-white/[.08] hover:text-white" aria-label={`Actions for ${file.name}`}>
                  <MoreHorizontal size={17}/>
                </button>
                {menu === file.id && <div className="absolute right-3 top-12 z-10 w-44 rounded-lg border border-white/[.1] bg-[#1b1b1f] p-1 shadow-2xl">
                  <button onClick={() => { setDecodeFile(file); setMenu(null); }} className="block w-full rounded px-3 py-2 text-left text-xs text-zinc-300 hover:bg-white/[.07]">Decode / download</button>
                  <a href={accessToken ? new YouTubeProvider(accessToken).getUrl(file.videoId) : "#"} target="_blank" rel="noreferrer" className="block rounded px-3 py-2 text-left text-xs text-zinc-300 hover:bg-white/[.07]">Open on YouTube ↗</a>
                  <button onClick={() => { setMenu(null); void deleteFile(file); }} className="block w-full rounded px-3 py-2 text-left text-xs text-red-300 hover:bg-red-400/[.08]">Delete</button>
                </div>}
              </div>
            </motion.div>)}
          </div>}
        </div>
      </section>
    </div>
    <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} accessToken={accessToken} folderId={folderId} onComplete={() => void load()}/>
    <DecodeModal open={decodeFile !== null} onClose={() => setDecodeFile(null)} videoUrl={decodeFile ? new YouTubeProvider(accessToken).getUrl(decodeFile.videoId) : "#"} expectedChecksum={decodeFile?.checksumSha256 ?? ""}/>
  </main>;
}
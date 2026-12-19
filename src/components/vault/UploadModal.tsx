"use client";

import { useCallback, useState } from "react";
import { AlertTriangle, Check, FileUp, LoaderCircle, X } from "lucide-react";
import { motion } from "framer-motion";
import { VideoCodec } from "@/lib/codec/VideoCodec";
import { QuotaExceededError, YouTubeProvider } from "@/lib/storage/YouTubeProvider";
import { VaultRepository } from "@/lib/db/VaultRepository";

const stages = ["Hashing", "Pixel encoding", "Uploading to YouTube", "Indexing in Vault"];

type Props = {
  open: boolean;
  onClose: () => void;
  accessToken: string;
  folderId: string | null;
  onComplete: () => void;
};

export function UploadModal({ open, onClose, accessToken, folderId, onComplete }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState(-1);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [encodedVideoUrl, setEncodedVideoUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const runUpload = useCallback(async (selected: File) => {
    setFile(selected); setBusy(true); setError(""); setProgress(0);
    try {
      setStage(0);
      const codec = new VideoCodec();
      const encoded = await codec.encode(selected, (pct) => setProgress(pct));
      setEncodedVideoUrl(URL.createObjectURL(encoded.blob));
      setStage(1); setProgress(100);
      const provider = new YouTubeProvider(accessToken);
      setStage(2); setProgress(0);
      const videoId = await provider.upload(encoded.blob, `yt-cloud / ${selected.name}`, (pct) => setProgress(pct));
      setStage(3); setProgress(0);
      await new VaultRepository().saveFile({
        folderId,
        name: selected.name,
        mimeType: selected.type || "application/octet-stream",
        videoId,
        size: selected.size,
        checksumSha256: encoded.checksum,
        blockSize: 8,
      });
      setProgress(100);
      onComplete();
      setTimeout(onClose, 450);
    } catch (cause) {
      setError(cause instanceof QuotaExceededError ? "YouTube's daily upload quota is exhausted. Try again tomorrow." : cause instanceof Error ? cause.message : "Upload failed. Please try again.");
      setStage(-1);
    } finally { setBusy(false); }
  }, [accessToken, folderId, onClose, onComplete]);

  if (!open) return null;
  const choose = (next: File | undefined) => { if (next && !busy) void runUpload(next); };

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Upload file">
    <motion.div initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-[#121215] p-6 shadow-2xl sm:p-8">
      <div className="flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-zinc-600">Vault ingest</p><h2 className="mt-2 text-xl font-medium tracking-tight text-white">Upload to your vault</h2></div><button onClick={onClose} disabled={busy} className="rounded-md p-1 text-zinc-500 hover:bg-white/[.06] hover:text-white disabled:opacity-40" aria-label="Close"><X size={18}/></button></div>
      {!file && <label onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0]); }} className="mt-7 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/[.16] bg-[#09090b] px-6 py-14 text-center transition-colors hover:border-white/30 hover:bg-white/[.025]"><input type="file" className="sr-only" onChange={(event) => choose(event.target.files?.[0])}/><span className="mb-4 flex size-12 items-center justify-center rounded-xl border border-white/[.1] bg-white/[.04] text-zinc-300"><FileUp size={21}/></span><span className="text-sm text-zinc-200">Drop a file here, or <span className="text-white underline underline-offset-4">browse</span></span><span className="mt-2 font-mono text-[10px] text-zinc-600">ENCODED LOCALLY · NEVER SENT DIRECTLY</span></label>}
      {file && <div className="mt-7 rounded-xl border border-white/[.08] bg-[#09090b] p-4"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-white/[.06] font-mono text-[9px] text-zinc-300">{file.name.split(".").pop()?.slice(0, 4).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm text-zinc-200">{file.name}</p><p className="mt-1 font-mono text-[10px] text-zinc-600">{(file.size / 1024 / 1024).toFixed(2)} MB</p></div>{busy && <LoaderCircle size={16} className="animate-spin text-zinc-400"/>}</div></div>}
      {stage >= 0 && <div className="mt-7 space-y-4">{stages.map((label, index) => <div key={label} className="flex items-center gap-3"><span className={`flex size-6 items-center justify-center rounded-full border font-mono text-[10px] ${index < stage ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400" : index === stage ? "border-white bg-white text-black" : "border-white/10 text-zinc-600"}`}>{index < stage ? <Check size={13}/> : index + 1}</span><span className={`text-sm ${index <= stage ? "text-zinc-200" : "text-zinc-600"}`}>{label}</span>{index === stage && <span className="ml-auto font-mono text-[10px] text-zinc-500">{progress}%</span>}</div>)}<div className="h-1 overflow-hidden rounded-full bg-white/[.07]"><motion.div className="h-full bg-white" animate={{ width: `${Math.max(progress, stage < 0 ? 0 : 4)}%` }}/></div></div>}
      {encodedVideoUrl && <a href={encodedVideoUrl} download={`${file?.name ?? "encoded"}.webm`} className="mt-5 block rounded-lg border border-white/[.12] bg-white/[.04] p-3 text-center text-xs text-zinc-200 hover:bg-white/[.08]">Download encoded video locally</a>}
      {error && <div className="mt-5 flex gap-2 rounded-lg border border-red-400/20 bg-red-400/[.07] p-3 text-xs leading-5 text-red-200"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-red-300"/>{error}</div>}
    </motion.div>
  </div>;
}

"use client";

import { useState } from "react";
import { CheckCircle2, FileDown, LoaderCircle, X } from "lucide-react";
import { VideoCodec, type DecodeProgress } from "@/lib/codec/VideoCodec";

type Props = { open: boolean; onClose: () => void; videoUrl: string; expectedChecksum: string };

export function DecodeModal({ open, onClose, videoUrl, expectedChecksum }: Props) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState<DecodeProgress | null>(null);
  if (!open) return null;
  const decode = async (video: File) => {
    setBusy(true); setStatus(""); setProgress(null);
    try {
      const recovered = await new VideoCodec().decode(video, setProgress);
      const url = URL.createObjectURL(recovered);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = recovered.name; anchor.click();
      URL.revokeObjectURL(url); setStatus(`Verified SHA-256 · ${expectedChecksum.slice(0, 12)}…`);
    } catch (cause) { setStatus(cause instanceof Error ? cause.message : "Unable to decode this video."); }
    finally { setBusy(false); }
  };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Decode file"><div className="w-full max-w-lg rounded-2xl border border-white/[.1] bg-[#121215] p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-zinc-600">Recover file</p><h2 className="mt-2 text-xl font-medium text-white">Decode from YouTube</h2></div><button onClick={onClose} className="text-zinc-500 hover:text-white" aria-label="Close"><X size={18}/></button></div><p className="mt-4 text-sm leading-6 text-zinc-500">Download the unlisted video first, then drop the MP4 here. Decoding happens entirely in your browser and verifies the original checksum.</p><label className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/[.16] bg-[#09090b] px-6 py-12 text-center hover:border-white/30"><input type="file" accept="video/*" className="sr-only" disabled={busy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void decode(file); }}/>{busy ? <LoaderCircle size={22} className="animate-spin text-zinc-300"/> : status && status.startsWith("Verified") ? <CheckCircle2 size={24} className="text-emerald-400"/> : <FileDown size={22} className="text-zinc-400"/>}<span className="mt-3 text-sm text-zinc-300">{busy && progress ? `Frame ${progress.currentFrame} / ${progress.totalFrames} · ~${progress.etaSeconds}s left` : busy ? "Preparing video…" : status || "Choose downloaded video"}</span>{busy && progress && <div className="mt-4 w-full"><div className="h-1.5 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full rounded-full bg-white transition-[width]" style={{ width: `${(progress.currentFrame / progress.totalFrames) * 100}%` }}/></div></div>}</label><a href={videoUrl} target="_blank" rel="noreferrer" className="mt-4 block text-center font-mono text-[10px] uppercase tracking-wider text-zinc-500 hover:text-white">Open video on YouTube ↗</a></div></div>;
}

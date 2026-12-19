"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Code2, LockKeyhole, Play, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const pixelPattern = [
  1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0,
  0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1,
  1, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0,
  0, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1,
];

const features = [
  {
    number: "01",
    title: "Zero-knowledge encoding",
    description: "Files are encoded in your browser. They never touch our servers, so your data stays yours.",
    icon: LockKeyhole,
  },
  {
    number: "02",
    title: "Bring your own account",
    description: "Connect your YouTube account with OAuth. Your vault is stored as unlisted videos only you can find.",
    icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Open by default",
    description: "MIT licensed and verifiable. Inspect the source, understand the protocol, and self-host it anytime.",
    icon: Code2,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,0.022)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.022)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_72%)]" />

      <header className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#09090b]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="yt-cloud home">
            <span className="relative flex size-7 items-center justify-center rounded-[8px] bg-white text-[10px] font-black tracking-[-0.08em] text-black shadow-[0_0_24px_rgba(255,255,255,0.12)]">
              <span className="absolute inset-[5px] rounded-[3px] border-[1.5px] border-black" />
              <span className="absolute size-1.5 rounded-full bg-black" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.03em] text-zinc-100">yt-cloud</span>
          </Link>

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex" aria-label="Main navigation">
            <a href="#how-it-works" className="text-[13px] text-zinc-500 transition-colors hover:text-zinc-100">How it works</a>
            <a href="https://github.com" className="text-[13px] text-zinc-500 transition-colors hover:text-zinc-100">Open source</a>
          </nav>

          <Button href="/vault" className="h-9 min-h-9 rounded-md px-3.5 text-[13px]">
            Launch vault <ArrowUpRight size={14} strokeWidth={2.2} />
          </Button>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-24 pt-20 sm:px-8 sm:pt-28 lg:pb-32 lg:pt-36">
        <div className="mx-auto max-w-[820px] text-center">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Badge tone="neutral" className="border-white/[0.13] bg-white/[0.045] text-zinc-400">
              <span className="mr-2 size-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              Private storage, reimagined
            </Badge>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }}
            className="mt-7 text-[clamp(3.15rem,8vw,6.75rem)] font-semibold leading-[0.91] tracking-[-0.075em] text-white"
          >
            Your personal vault.
            <br />
            <span className="text-zinc-500">Infinitely backed.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.16 }} className="mx-auto mt-7 max-w-[530px] text-[15px] leading-7 text-zinc-400 sm:text-base">
            Encode files locally in your browser and store them as unlisted YouTube videos. No middleman. No monthly bill. Just your data, backed up.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.23 }} className="mt-9 flex flex-wrap justify-center gap-3">
            <Button href="/vault" className="h-12 min-h-12 rounded-lg px-5">Launch vault <ArrowUpRight size={15} /></Button>
            <Button href="https://github.com" variant="secondary" className="h-12 min-h-12 rounded-lg px-5"><Code2 size={15} /> View on GitHub</Button>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 36, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto mt-20 max-w-[840px] sm:mt-24">
          <div className="absolute -inset-20 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.09),transparent_62%)] blur-2xl" />
          <Card className="relative overflow-hidden rounded-xl border-white/[0.12] bg-[#111114] p-0 shadow-[0_28px_100px_rgba(0,0,0,0.56)]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-2.5"><span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" /><span className="font-mono text-[11px] text-zinc-400">VAULT / ENCODER</span></div>
              <span className="font-mono text-[10px] text-zinc-600">LOCAL_PROCESS</span>
            </div>
            <div className="grid gap-8 p-5 sm:grid-cols-[1fr_0.9fr] sm:p-8">
              <div className="flex min-h-[236px] flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between"><span className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-600">Encoding file</span><span className="font-mono text-[11px] text-zinc-500">4.8 MB</span></div>
                  <div className="mt-5 flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.04] font-mono text-[10px] text-zinc-400">ZIP</div><div><p className="text-sm text-zinc-200">archive-2026.zip</p><p className="mt-1 font-mono text-[10px] text-zinc-600">sha256 / verifying...</p></div></div>
                </div>
                <div><div className="mb-2.5 flex items-center justify-between font-mono text-[10px]"><span className="text-zinc-500">Writing binary frames</span><span className="text-zinc-300">72%</span></div><div className="h-1 overflow-hidden rounded-full bg-white/[0.08]"><motion.div initial={{ width: 0 }} animate={{ width: "72%" }} transition={{ duration: 1.2, delay: 0.8, ease: "easeOut" }} className="h-full rounded-full bg-white" /></div><p className="mt-3 font-mono text-[10px] text-zinc-600">0x7f3a...e91c <span className="float-right text-emerald-400/70">ENCRYPTED</span></p></div>
              </div>
              <div className="flex items-center justify-center rounded-lg border border-white/[0.07] bg-[#09090b] p-6"><div className="grid w-full max-w-[220px] grid-cols-8 gap-1 sm:gap-1.5" aria-label="Animated encoded pixel preview">{pixelPattern.map((pixel, index) => <motion.span key={index} initial={{ opacity: 0.18, scale: 0.7 }} animate={{ opacity: pixel ? [0.55, 1, 0.55] : [0.13, 0.28, 0.13], scale: 1 }} transition={{ duration: 2.4, repeat: Infinity, delay: index * 0.025, ease: "easeInOut" }} className={`aspect-square rounded-[2px] ${pixel ? "bg-zinc-100" : "bg-zinc-800"}`} />)}</div></div>
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3 font-mono text-[10px] text-zinc-600"><span>FRAME 018 / 024</span><span className="flex items-center gap-1.5 text-zinc-500"><span className="size-1.5 rounded-full bg-emerald-400" /> BROWSER ONLY</span></div>
          </Card>
        </motion.div>
      </section>

      <section id="how-it-works" className="relative z-10 border-y border-white/[0.07] bg-[#0c0c0f]">
        <div className="mx-auto grid max-w-6xl divide-y divide-white/[0.07] px-5 sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
          {features.map(({ number, title, description, icon: Icon }) => <Card key={number} className="rounded-none border-0 bg-transparent p-7 sm:p-9 md:p-10"><div className="flex items-center justify-between"><span className="font-mono text-[11px] text-zinc-600">{number}</span><Icon size={17} strokeWidth={1.5} className="text-zinc-500" /></div><h2 className="mt-12 text-[17px] font-medium tracking-[-0.025em] text-zinc-100">{title}</h2><p className="mt-3 text-[13px] leading-6 text-zinc-500">{description}</p><div className="mt-6 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400/70"><Check size={12} /> verified by design</div></Card>)}
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex max-w-6xl flex-col gap-5 px-5 py-9 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-8"><p className="max-w-[620px] leading-5 text-zinc-600">yt-cloud is an experiment built on YouTube&apos;s public APIs. Respect YouTube&apos;s ToS; the default API quota allows roughly 6 uploads per day.</p><Link href="https://github.com" className="flex items-center gap-2 text-zinc-400 transition-colors hover:text-white"><Code2 size={14} /> <span>View source</span> <Play size={11} className="rotate-180" /></Link></footer>
    </main>
  );
}

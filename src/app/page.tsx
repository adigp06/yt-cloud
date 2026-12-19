import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="flex h-20 items-center justify-between border-b border-white/[0.06] px-6 sm:px-10">
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-white text-xs font-bold text-zinc-950">
            YT
          </div>
          <span className="text-sm font-semibold tracking-tight">YT Cloud</span>
        </div>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" className="hidden sm:inline-flex">
            Docs
          </Button>
          <Button variant="secondary">Sign in</Button>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-20 sm:px-10 lg:py-28">
        <div className="max-w-3xl">
          <Badge tone="success">Ready when you are</Badge>
          <h1 className="mt-6 text-5xl font-semibold leading-[1.05] tracking-[-0.055em] text-white sm:text-7xl">
            Your videos,
            <br />
            <span className="text-zinc-500">without the wait.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-zinc-400">
            Upload, process, and ship video at the speed of your ideas. A clean
            workspace for the work that matters.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button className="min-h-12 px-6">Start processing</Button>
            <Button variant="ghost" className="min-h-12 px-6">
              Explore the workspace <span aria-hidden>→</span>
            </Button>
          </div>
        </div>

        <div className="mt-24 grid gap-4 sm:grid-cols-3">
          <Card interactive className="p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
              Active files
            </p>
            <p className="mt-8 font-mono text-4xl tracking-[-0.06em] text-white">
              00
            </p>
            <p className="mt-2 text-sm text-zinc-500">Nothing in the queue</p>
          </Card>
          <Card interactive className="p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
              Processing speed
            </p>
            <p className="mt-8 font-mono text-4xl tracking-[-0.06em] text-white">
              4.2<span className="text-xl text-emerald-400">×</span>
            </p>
            <p className="mt-2 text-sm text-zinc-500">Faster than local</p>
          </Card>
          <Card interactive className="p-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">
              Infrastructure
            </p>
            <div className="mt-8 flex items-center gap-2 text-sm text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#10B981]" />
              All systems operational
            </div>
            <p className="mt-2 font-mono text-xs text-zinc-600">US-EAST-1</p>
          </Card>
        </div>
      </section>

      <footer className="flex items-center justify-between border-t border-white/[0.06] px-6 py-6 text-xs text-zinc-600 sm:px-10">
        <span>Built for focus.</span>
        <span className="font-mono">YT / CLOUD</span>
      </footer>
    </main>
  );
}

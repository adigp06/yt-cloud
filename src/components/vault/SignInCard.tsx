"use client";

import { Archive } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export function SignInCard() {
  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        scopes: "https://www.googleapis.com/auth/youtube.upload",
        redirectTo: `${window.location.origin}/vault`,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-5">
      <div className="w-full max-w-md rounded-2xl border border-white/[.1] bg-[#121215] p-8 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-white text-black">
          <Archive size={22} />
        </span>
        <h1 className="mt-6 text-2xl font-medium text-white">Your private vault</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-500">
          Sign in with Google to connect the YouTube account that stores your encoded files.
        </p>
        <button
          onClick={() => void signInWithGoogle()}
          className="mt-7 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white text-sm font-medium text-black hover:bg-zinc-200"
        >
          <span className="font-semibold">G</span> Continue with Google
        </button>
        <p className="mt-4 font-mono text-[10px] text-zinc-600">
          REQUESTS YOUTUBE.UPLOAD · UNLISTED VIDEOS ONLY
        </p>
      </div>
    </main>
  );
}

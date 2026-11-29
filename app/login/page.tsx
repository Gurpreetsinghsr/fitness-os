"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Activity, ArrowRight, LoaderCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          },
        });
        if (authError) throw authError;

        if (data.session && data.user) {
          await supabase.from("profiles").upsert({
            id: data.user.id,
            display_name: name.trim() || email.split("@")[0],
          }, { onConflict: "id" });
          router.replace("/");
          router.refresh();
        } else {
          setMessage("Account created. Check your email to confirm your address, then sign in.");
          setMode("signin");
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        const next = searchParams.get("next");
        router.replace(next && next.startsWith("/") ? next : "/");
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#090d0c] px-4 py-10 text-[#f3f7f3]">
      <section className="w-full max-w-md rounded-3xl border border-[#24312b] bg-[#111816] p-7 shadow-2xl sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#b8f36b] text-[#10160d]"><Activity size={22}/></div>
          <div><div className="font-semibold tracking-wide">FITNESS OS</div><div className="text-[10px] tracking-[.2em] text-[#87958d]">PERSONAL PERFORMANCE</div></div>
        </div>
        <p className="mb-2 text-xs font-semibold tracking-[.18em] text-[#b8f36b]">YOUR DATA. YOUR PROGRESS.</p>
        <h1 className="text-3xl font-semibold tracking-tight">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-[#87958d]">{mode === "signin" ? "Sign in to access your private fitness dashboard." : "Start tracking nutrition, training and recovery in one place."}</p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "signup" && <label className="block text-sm">Name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={80} autoComplete="name" className="mt-2 w-full rounded-xl border border-[#304036] bg-[#0b100e] px-4 py-3 outline-none focus:border-[#b8f36b]" placeholder="Your name"/></label>}
          <label className="block text-sm">Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" className="mt-2 w-full rounded-xl border border-[#304036] bg-[#0b100e] px-4 py-3 outline-none focus:border-[#b8f36b]" placeholder="you@example.com"/></label>
          <label className="block text-sm">Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode==="signin"?"current-password":"new-password"} className="mt-2 w-full rounded-xl border border-[#304036] bg-[#0b100e] px-4 py-3 outline-none focus:border-[#b8f36b]" placeholder="At least 8 characters"/></label>
          {error && <p role="alert" className="rounded-xl border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-300">{error}</p>}
          {message && <p role="status" className="rounded-xl border border-[#304036] bg-[#17211c] p-3 text-sm text-[#b8f36b]">{message}</p>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b8f36b] px-4 py-3.5 font-semibold text-[#10160d] disabled:opacity-60">
            {busy ? <LoaderCircle className="animate-spin" size={18}/> : <>{mode === "signin" ? "Sign in" : "Create account"}<ArrowRight size={17}/></>}
          </button>
        </form>
        <div className="mt-6 border-t border-[#24312b] pt-5 text-center text-sm text-[#87958d]">
          {mode === "signin" ? "New to Fitness OS?" : "Already have an account?"}{" "}
          <button onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");setMessage("");}} className="font-semibold text-[#b8f36b]">
            {mode === "signin" ? "Create account" : "Sign in"}
          </button>
        </div>
        <p className="mt-6 text-center text-[11px] leading-5 text-[#65736b]">Your records are private to your account. Fitness OS provides tracking tools, not medical diagnosis or treatment.</p>
      </section>
    </main>
  );
}

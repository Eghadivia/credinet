"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

export default function CopyCodeView() {
  const params = useSearchParams();
  const code = (params.get("code") || "").replace(/\s/g, "");
  const [copied, setCopied] = useState(false);

  const spaced = useMemo(
    () => (code ? code.split("").join(" ") : ""),
    [code],
  );

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Verification code copied");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(
        "Could not copy automatically. Please copy the code manually.",
      );
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4ECFF] px-4 py-10">
      <div className="w-full max-w-[480px] rounded-[28px] bg-white p-8 shadow-[0_24px_60px_rgba(124,58,237,0.12)]">
        <img
          src="/assets/images/home-2/newlogo.png"
          alt="CrediNet"
          className="h-10 w-auto"
        />
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-[#A855F7]">
          Email verification
        </p>
        <h1 className="mt-2 text-[28px] font-extrabold leading-tight text-[#1E1B4B]">
          {copied ? "Code copied" : "Copy your code"}
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-slate-500">
          Paste this verification code in the CrediNet app. It is valid for 10
          minutes only.
        </p>

        <div className="mt-6 rounded-[20px] bg-[#F7F5FF] px-5 py-6 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Verification code
          </p>
          <p className="mt-3 font-sans text-[32px] font-extrabold tracking-[0.18em] text-[#111827]">
            {spaced || "—"}
          </p>
          <button
            type="button"
            onClick={() => void copyCode()}
            disabled={!code}
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#A144F7] px-5 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy code"}
          </button>
        </div>
      </div>
    </main>
  );
}

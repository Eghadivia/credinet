import { Suspense } from "react";
import CopyCodeView from "./copy-code-view";

export default function CopyCodePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F4ECFF] text-slate-500">
          Loading…
        </main>
      }
    >
      <CopyCodeView />
    </Suspense>
  );
}

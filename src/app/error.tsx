"use client";

import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Detect stale static JS chunks after new deployment
    const isChunkError =
      error.name === "ChunkLoadError" ||
      error.message?.includes("Failed to load chunk") ||
      error.message?.includes("Loading chunk");

    if (isChunkError) {
      const storageKey = "last_chunk_reload_time";
      const lastReload = sessionStorage.getItem(storageKey);
      const now = Date.now();

      // Auto-reload to fetch fresh JS bundle (throttled to 10s to prevent infinite loop if offline)
      if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
        sessionStorage.setItem(storageKey, now.toString());
        window.location.reload();
        return;
      }
    }
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <h2 className="text-2xl font-bold text-neutral-900 mb-2">
        Something went wrong!
      </h2>
      <p className="text-sm text-neutral-600 max-w-md mb-6">
        An unexpected error occurred while loading this page. Please try refreshing.
      </p>
      <div className="flex gap-4">
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 bg-[#ff5a57] text-white rounded-full font-semibold hover:opacity-90 transition cursor-pointer"
        >
          Reload page
        </button>
        <button
          onClick={() => reset()}
          className="px-5 py-2.5 bg-neutral-100 text-neutral-800 rounded-full font-semibold hover:bg-neutral-200 transition cursor-pointer"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

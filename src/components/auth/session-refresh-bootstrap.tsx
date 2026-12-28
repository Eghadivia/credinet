"use client";

import { useEffect } from "react";

import { resumeAccessTokenRefreshIfNeeded } from "@/lib/auth/schedule-access-token-refresh";
import { startInactivitySessionMonitor } from "@/lib/auth/session-activity";

export default function SessionRefreshBootstrap() {
  useEffect(() => {
    return startInactivitySessionMonitor({
      onResumeActiveSession: resumeAccessTokenRefreshIfNeeded,
    });
  }, []);

  return null;
}

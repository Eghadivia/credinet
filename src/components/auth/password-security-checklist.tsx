"use client";

import {
  passwordHasMinLength,
  passwordHasMix,
} from "@/lib/password-rules";

export default function PasswordSecurityChecklist({
  password,
}: {
  password: string;
}) {
  const hasLength = passwordHasMinLength(password);
  const hasMix = passwordHasMix(password);

  return (
    <div className="bg-[#f7f7f8] rounded-2xl p-4 space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Security Checklist
      </p>

      <div className="flex items-center gap-2">
        <div
          className={`w-4 h-4 rounded-full ${
            hasLength ? "bg-green-500" : "bg-gray-300"
          }`}
        />
        <span className="text-sm">At least 12 characters</span>
      </div>

      <div className="flex items-center gap-2">
        <div
          className={`w-4 h-4 rounded-full ${
            hasMix ? "bg-green-500" : "bg-gray-300"
          }`}
        />
        <span className="text-sm">Letters, numbers & symbols</span>
      </div>
    </div>
  );
}

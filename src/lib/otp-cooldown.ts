export const OTP_RESEND_COOLDOWN_SECONDS = 120;

function storageKey(email: string, type: "reset" | "register") {
  return `otp-cooldown:${type}:${email.trim().toLowerCase()}`;
}

export function startOtpCooldown(
  email: string,
  type: "reset" | "register",
  seconds = OTP_RESEND_COOLDOWN_SECONDS,
) {
  if (typeof window === "undefined" || !email) return;

  const expiresAt = Date.now() + seconds * 1000;
  localStorage.setItem(storageKey(email, type), String(expiresAt));
}

export function getOtpCooldownRemaining(
  email: string | null,
  type: "reset" | "register",
) {
  if (typeof window === "undefined" || !email) return 0;

  const raw = localStorage.getItem(storageKey(email, type));
  if (!raw) return 0;

  const expiresAt = Number(raw);
  if (!Number.isFinite(expiresAt)) {
    localStorage.removeItem(storageKey(email, type));
    return 0;
  }

  const remaining = Math.ceil((expiresAt - Date.now()) / 1000);
  if (remaining <= 0) {
    localStorage.removeItem(storageKey(email, type));
    return 0;
  }

  return remaining;
}

export function clearOtpCooldown(
  email: string,
  type: "reset" | "register",
) {
  if (typeof window === "undefined" || !email) return;
  localStorage.removeItem(storageKey(email, type));
}

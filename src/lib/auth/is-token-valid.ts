function base64UrlDecodeToString(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLen);
  if (typeof window !== "undefined") {
    try {
      return atob(padded);
    } catch {
      return "";
    }
  }
  return Buffer.from(padded, "base64").toString("utf8");
}

export function isTokenValid(token: string | undefined | null): boolean {
  if (!token) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  try {
    const payloadStr = base64UrlDecodeToString(parts[1]);
    if (!payloadStr) return false;
    const payload = JSON.parse(payloadStr);
    if (!payload?.exp) return true;
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

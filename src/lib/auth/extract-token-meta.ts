export type AuthTokenMeta = {
  accessTokenCreatedAt?: string;
  accessTokenExpiresAt?: string;
  refreshTokenCreatedAt?: string;
  refreshTokenExpiresAt?: string;
};

const META_KEYS = [
  "accessTokenCreatedAt",
  "accessTokenExpiresAt",
  "refreshTokenCreatedAt",
  "refreshTokenExpiresAt",
] as const;

function fromRecord(o: Record<string, unknown>): AuthTokenMeta | undefined {
  const meta: AuthTokenMeta = {};
  let found = false;

  for (const key of META_KEYS) {
    const value = o[key];
    if (typeof value === "string" && value.trim()) {
      meta[key] = value.trim();
      found = true;
    }
  }

  return found ? meta : undefined;
}

export function extractAuthTokenMeta(payload: unknown): AuthTokenMeta | undefined {
  const seen = new WeakSet<object>();

  function walk(node: unknown, depth: number): AuthTokenMeta | undefined {
    if (depth > 6 || node === null || node === undefined) return undefined;
    if (typeof node !== "object" || Array.isArray(node)) return undefined;
    if (seen.has(node as object)) return undefined;
    seen.add(node as object);

    const direct = fromRecord(node as Record<string, unknown>);
    if (direct) return direct;

    const o = node as Record<string, unknown>;
    for (const key of ["data", "payload", "result", "tokens"]) {
      if (key in o) {
        const found = walk(o[key], depth + 1);
        if (found) return found;
      }
    }

    return undefined;
  }

  return walk(payload, 0);
}

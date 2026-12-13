import { createHash, randomBytes } from "node:crypto";

const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";

/** Short, URL-safe, collision-resistant ids (10 chars ≈ 51 bits). */
export function newId(prefix = ""): string {
  const bytes = randomBytes(10);
  let out = "";
  for (let i = 0; i < 10; i += 1) {
    out += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return prefix ? `${prefix}_${out}` : out;
}

/**
 * We never store raw IP addresses. A salted hash is enough to rate-limit and
 * to notice abuse patterns, and it cannot be reversed into an address.
 */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "downshift-dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip") ?? "0.0.0.0";
}

// scripts/lib/hash.ts
import fs from "node:fs";
import { createHash } from "node:crypto";

export function sha256FileHex(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return createHash("sha256").update(buf).digest("hex");
}

export function sha256TextHex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// Canonical JSON hashing:
// - sorts object keys for stable output
// - supports BigInt by stringifying as "123n"
// - keeps arrays ordered
export function sha256JsonHex(value: unknown): string {
  const stable = stableStringify(value);
  return sha256TextHex(stable);
}

function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_k, v) => normalizeForJson(v));
}

function normalizeForJson(v: any): any {
  if (typeof v === "bigint") return `${v.toString()}n`;
  if (Array.isArray(v)) return v.map((x) => normalizeForJson(x));
  if (v && typeof v === "object") {
    const out: Record<string, any> = {};
    for (const k of Object.keys(v).sort()) out[k] = normalizeForJson(v[k]);
    return out;
  }
  return v;
}

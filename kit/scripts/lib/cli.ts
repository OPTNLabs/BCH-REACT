// scripts/lib/cli.ts
export type ArgMap = Record<string, string | boolean>;

export function parseArgs(argv: string[]): ArgMap {
  // Minimal flag parser:
  // --key value
  // --flag (boolean true)
  const out: ArgMap = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;

    const key = a.slice(2);
    const next = argv[i + 1];

    if (!next || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

export function requireString(args: ArgMap, key: string): string {
  const v = args[key];
  if (typeof v !== "string" || !v.trim()) {
    throw new Error(`Missing required arg: --${key}`);
  }
  return v;
}

export function optionalString(args: ArgMap, key: string): string | undefined {
  const v = args[key];
  return typeof v === "string" ? v : undefined;
}

export function optionalBool(args: ArgMap, key: string): boolean {
  return args[key] === true;
}

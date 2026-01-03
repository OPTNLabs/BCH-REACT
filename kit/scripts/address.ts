// scripts/address.ts
import path from "node:path";
import { Contract, ElectrumNetworkProvider } from "cashscript";
import { hexToBin } from "@bitauth/libauth";

import { parseArgs, requireString, optionalString } from "./lib/cli";
import { getConfig, resolveElectrumHostname } from "./lib/config";
import { ensureDir, readJson, writeJson, isFile } from "./lib/fs";
import { sha256JsonHex, sha256TextHex } from "./lib/hash";

type Artifact = {
  contractName: string;
  constructorInputs: { name: string; type: string }[];
  abi: unknown[];
  bytecode: string;
  source: string;
  compiler: { name: string; version: string };
  updatedAt: string;
  debug?: unknown;
};

type Manifest = {
  schema: 1;
  generatedAt: string;
  compiler: { name: string; version: string } | null;
  contracts: Record<
    string,
    {
      artifactPath: string;
      sourcePath: string;
      sha256: string;
    }
  >;
};

type Deployment = {
  schema: 1;
  // createdAt is the first time this (network,address) entry was written.
  createdAt: string;
  // updatedAt changes on subsequent runs even if the derived identity is the same.
  updatedAt: string;
  network: "mainnet" | "chipnet";
  contractName: string;
  addressType: "p2sh32";
  address: string;
  // Identity key for deterministic contracts (BCH-native):
  // uniqueness is (network, addressType, address)
  identity: {
    network: "mainnet" | "chipnet";
    addressType: "p2sh32";
    address: string;
  };
  artifact: {
    path: string;
    sha256: string;
  };
  constructorArgs: unknown[];
  constructorArgsHash: string;
  // Optional but useful when compiler metadata changes: hash of artifact.bytecode
  bytecodeHash: string;
  electrum: {
    hostname: string;
  };
};

function normalizeHex(s: string): string {
  const x = s.startsWith("0x") ? s.slice(2) : s;
  if (!/^[0-9a-fA-F]*$/.test(x) || x.length % 2 !== 0) {
    throw new Error(`Invalid hex string: ${s}`);
  }
  return x.toLowerCase();
}

function decodeArg(type: string, value: unknown): unknown {
  // Minimal decoder for common CashScript ABI input types
  // bytesN, bytes, pubkey, sig, datasig -> Uint8Array from hex
  // int -> bigint
  // bool -> boolean
  // string -> string
  if (type === "int") {
    if (typeof value === "bigint") return value;
    if (typeof value === "number") return BigInt(value);
    if (typeof value === "string") return BigInt(value);
    throw new Error(`Cannot decode int from: ${String(value)}`);
  }

  if (type === "bool") {
    if (typeof value === "boolean") return value;
    if (value === "true") return true;
    if (value === "false") return false;
    throw new Error(`Cannot decode bool from: ${String(value)}`);
  }

  if (type === "string") {
    if (typeof value !== "string")
      throw new Error(`Cannot decode string from: ${String(value)}`);
    return value;
  }

  const isBytesLike =
    type === "bytes" ||
    type === "pubkey" ||
    type === "sig" ||
    type === "datasig" ||
    /^bytes\d+$/.test(type);

  if (isBytesLike) {
    if (typeof value !== "string")
      throw new Error(`Expected hex string for ${type}`);
    const hex = normalizeHex(value);
    const bin = hexToBin(hex);

    // If bytesN, validate length
    const m = type.match(/^bytes(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (bin.length !== n)
        throw new Error(
          `Expected ${type} (${n} bytes), got ${bin.length} bytes`
        );
    }
    if (type === "pubkey" && !(bin.length === 33 || bin.length === 65)) {
      throw new Error(`Expected pubkey length 33 or 65, got ${bin.length}`);
    }
    return bin;
  }

  // Fallback: pass through (lets advanced types be handled by user)
  return value;
}

function decodeConstructorArgs(
  artifact: Artifact,
  rawArgs: unknown[]
): unknown[] {
  const inputs = artifact.constructorInputs ?? [];
  if (rawArgs.length !== inputs.length) {
    const sig = inputs.map((i) => `${i.name}:${i.type}`).join(", ");
    throw new Error(
      `Constructor args mismatch. Expected ${inputs.length} (${sig}), got ${rawArgs.length}`
    );
  }
  return rawArgs.map((v, i) => decodeArg(inputs[i].type, v));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const network = requireString(args, "network") as "mainnet" | "chipnet";
  const contractName = requireString(args, "contract");
  const argsJson = requireString(args, "args"); // JSON array
  const endpointId = optionalString(args, "endpoint");

  const cfg = getConfig();

  // Load manifest
  const manifestPath = path.resolve(cfg.paths.artifactsDir, "manifest.json");
  if (!isFile(manifestPath)) {
    throw new Error(
      `Missing manifest at ${manifestPath}. Run "npm run compile" first.`
    );
  }
  const manifest = readJson<Manifest>(manifestPath);

  const entry = manifest.contracts[contractName];
  if (!entry) {
    const known = Object.keys(manifest.contracts).join(", ");
    throw new Error(`Unknown contract "${contractName}". Known: ${known}`);
  }

  const artifactPath = path.resolve(entry.artifactPath);
  const artifact = readJson<Artifact>(artifactPath);

  // Decode constructor args using artifact.constructorInputs
  const raw = JSON.parse(argsJson) as unknown[];
  const decodedArgs = decodeConstructorArgs(artifact, raw);

  // Provider (host override via options object) :contentReference[oaicite:5]{index=5}
  const hostname = resolveElectrumHostname(network, endpointId);
  const provider = new ElectrumNetworkProvider(network, { hostname });

  // Contract instantiation requires options object with provider + addressType. :contentReference[oaicite:6]{index=6}
  // Enforce p2sh32
  const contract = new Contract(artifact as any, decodedArgs as any[], {
    provider,
    addressType: "p2sh32",
  });

  const outDir = path.resolve(
    cfg.paths.deploymentsDir,
    network,
    artifact.contractName
  );
  ensureDir(outDir);

  const addressSafe = contract.address.replace(/[^a-zA-Z0-9._-]+/g, ":");
  const outPath = path.join(outDir, `${addressSafe}.json`);

  // Maintain createdAt if this identity already exists (idempotent registry)
  const now = new Date().toISOString();
  const existingCreatedAt = isFile(outPath)
    ? (readJson<Partial<Deployment>>(outPath).createdAt as string | undefined)
    : undefined;

  const constructorArgsHash = sha256JsonHex(raw);
  const bytecodeHash = sha256TextHex(String((artifact as any).bytecode ?? ""));

  const deployment: Deployment = {
    schema: 1,
    createdAt: existingCreatedAt ?? now,
    updatedAt: now,
    network,
    contractName: artifact.contractName,
    addressType: "p2sh32",
    address: contract.address,
    identity: {
      network,
      addressType: "p2sh32",
      address: contract.address,
    },
    artifact: {
      path: entry.artifactPath,
      sha256: entry.sha256,
    },
    constructorArgs: raw,
    constructorArgsHash,
    bytecodeHash,
    electrum: { hostname },
  };

  writeJson(outPath, deployment);

  console.log(`\n${artifact.contractName} (${network})`);
  console.log(`addressType: p2sh32`);
  console.log(`address:     ${contract.address}`);
  console.log(`deployment:  ${path.relative(process.cwd(), outPath)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

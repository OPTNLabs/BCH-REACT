// kit/scripts/sync-web.ts
import path from "node:path";
import fs from "node:fs";
import config from "../bch.config";
import { copyDir, ensureDir, isFile, writeJson, readJson } from "./lib/fs";

type DeploymentIndexItem = {
  file: string; // relative to /bch/deployments
  network: "mainnet" | "chipnet";
  contractName: string;
  addressType: "p2sh32";
  address: string;
  createdAt?: string;
  updatedAt?: string;
  constructorArgsHash?: string;
  bytecodeHash?: string;
  artifactSha256?: string;
};

type DeploymentIndex = {
  schema: 1;
  generatedAt: string;
  items: DeploymentIndexItem[];
};

function listJsonFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listJsonFilesRecursive(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".json"))
      out.push(full);
  }
  return out;
}

function scorePath(fileRelToDeploymentsRoot: string): number {
  // Prefer the new registry layout: <network>/<contractName>/<file>.json
  // over legacy: <network>/<Contract>.json
  // More segments => higher score.
  const segs = fileRelToDeploymentsRoot.split("/").filter(Boolean);
  return segs.length;
}

function buildDeploymentsIndex(deploymentsSrc: string): DeploymentIndex {
  const itemsByKey = new Map<string, DeploymentIndexItem>();

  const all = listJsonFilesRecursive(deploymentsSrc);

  for (const filePath of all) {
    const rel = path.relative(deploymentsSrc, filePath).replaceAll("\\", "/"); // e.g. chipnet/P2PKH/<addr>.json

    // Only index chipnet/mainnet namespaces
    const network = rel.split("/")[0] as "chipnet" | "mainnet";
    if (network !== "chipnet" && network !== "mainnet") continue;

    // tolerant read
    const dep = readJson<any>(filePath);
    if (!dep?.address || !dep?.contractName) continue;

    const addressType: "p2sh32" = dep.addressType ?? "p2sh32";
    const key = `${network}|${addressType}|${dep.address}`;

    const candidate: DeploymentIndexItem = {
      file: rel,
      network,
      contractName: dep.contractName,
      addressType,
      address: dep.address,
      createdAt: dep.createdAt,
      updatedAt: dep.updatedAt,
      constructorArgsHash: dep.constructorArgsHash,
      bytecodeHash: dep.bytecodeHash,
      artifactSha256: dep.artifact?.sha256,
    };

    const existing = itemsByKey.get(key);
    if (!existing) {
      itemsByKey.set(key, candidate);
      continue;
    }

    // De-dupe rule: prefer more "registry-style" path (deeper),
    // then prefer most recent createdAt if available.
    const sNew = scorePath(candidate.file);
    const sOld = scorePath(existing.file);

    if (sNew > sOld) {
      itemsByKey.set(key, candidate);
      continue;
    }
    if (sNew < sOld) continue;

    // same depth: prefer newer createdAt
    const tNew =
      (candidate.updatedAt ? Date.parse(candidate.updatedAt) : 0) ||
      (candidate.createdAt ? Date.parse(candidate.createdAt) : 0);
    const tOld =
      (existing.updatedAt ? Date.parse(existing.updatedAt) : 0) ||
      (existing.createdAt ? Date.parse(existing.createdAt) : 0);
    if (tNew >= tOld) itemsByKey.set(key, candidate);
  }

  const items = [...itemsByKey.values()].sort((a, b) => {
    if (a.network !== b.network) return a.network.localeCompare(b.network);
    if (a.contractName !== b.contractName)
      return a.contractName.localeCompare(b.contractName);
    return a.file.localeCompare(b.file);
  });

  return {
    schema: 1,
    generatedAt: new Date().toISOString(),
    items,
  };
}

function main() {
  // Destination inside Vite public/
  const webRoot = path.resolve(process.cwd(), "..", "web", "public", "bch");
  const artifactsSrc = path.resolve(process.cwd(), "artifacts");
  const deploymentsSrc = path.resolve(process.cwd(), "deployments");

  ensureDir(webRoot);
  ensureDir(path.join(webRoot, "artifacts"));
  ensureDir(path.join(webRoot, "deployments"));

  // 1) Export browser-safe config
  const webConfig = {
    schema: 1,
    defaultNetwork: config.defaultNetwork,
    cashscript: config.cashscript, // addressType: "p2sh32"
    networks: config.networks,
  };
  writeJson(path.join(webRoot, "config.json"), webConfig);

  // 2) Copy manifest.json to web root
  const manifestSrc = path.join(artifactsSrc, "manifest.json");
  if (isFile(manifestSrc)) {
    fs.copyFileSync(manifestSrc, path.join(webRoot, "manifest.json"));
  }

  // 3) Copy artifacts + deployments
  copyDir(artifactsSrc, path.join(webRoot, "artifacts"));
  copyDir(deploymentsSrc, path.join(webRoot, "deployments"));

  // 4) Generate deployments index for the UI
  const index = buildDeploymentsIndex(deploymentsSrc);
  writeJson(path.join(webRoot, "deployments", "index.json"), index);

  console.log(
    `Synced BCH web data to: ${path.relative(process.cwd(), webRoot)}`
  );
  console.log(
    `Deployments indexed: ${index.items.length} -> web/public/bch/deployments/index.json`
  );
}

main();

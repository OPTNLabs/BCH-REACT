// scripts/compile.ts
import path from "node:path";
import { spawnSync } from "node:child_process";
import { getConfig } from "./lib/config";
import { ensureDir, walkDir, readJson, writeJson } from "./lib/fs";
import { sha256FileHex } from "./lib/hash";

type Artifact = {
  contractName: string;
  constructorInputs: { name: string; type: string }[];
  abi: { name: string; inputs: { name: string; type: string }[] }[];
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

function runCashc(inputCashFile: string, outputArtifactPath: string) {
  // Use local install if present.
  const res = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["--no-install", "cashc", inputCashFile, "--output", outputArtifactPath],
    { stdio: "inherit" }
  );
  if (res.status !== 0) {
    throw new Error(`cashc failed for ${inputCashFile}`);
  }
}

async function main() {
  const cfg = getConfig();

  const contractsDir = path.resolve(cfg.paths.contractsDir);
  const artifactsDir = path.resolve(cfg.paths.artifactsDir);

  ensureDir(artifactsDir);

  const cashFiles = walkDir(contractsDir, [".cash"]);
  if (cashFiles.length === 0) {
    console.log(`No .cash files found in ${cfg.paths.contractsDir}`);
    return;
  }

  const manifest: Manifest = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    compiler: null,
    contracts: {},
  };

  for (const cashFile of cashFiles) {
    const outName = path.basename(cashFile, ".cash") + ".json";
    const outPath = path.join(artifactsDir, outName);

    runCashc(cashFile, outPath);

    const artifact = readJson<Artifact>(outPath);
    const sha256 = sha256FileHex(outPath);

    if (!manifest.compiler) manifest.compiler = artifact.compiler;

    const relArtifact = path
      .relative(process.cwd(), outPath)
      .replaceAll("\\", "/");
    const relSource = path
      .relative(process.cwd(), cashFile)
      .replaceAll("\\", "/");

    manifest.contracts[artifact.contractName] = {
      artifactPath: relArtifact,
      sourcePath: relSource,
      sha256,
    };

    console.log(`Compiled ${artifact.contractName} -> ${relArtifact}`);
  }

  const manifestPath = path.join(artifactsDir, "manifest.json");
  writeJson(manifestPath, manifest);

  console.log(
    `\nWrote manifest: ${path.relative(process.cwd(), manifestPath)}`
  );
  console.log(
    `Tip: run "npm run kit:sync-web" to copy artifacts into ${cfg.paths.webDir}/ for the frontend.`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

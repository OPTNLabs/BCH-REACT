// web/src/bch/webData.ts
export type BCHNetwork = "mainnet" | "chipnet";

export type ElectrumEndpoint = {
  id: string;
  hostname: string;
  note?: string;
};

export type WebConfig = {
  schema: number;
  defaultNetwork: BCHNetwork;
  cashscript: { addressType: "p2sh32" };
  networks: Record<
    BCHNetwork,
    {
      displayName: string;
      electrum: {
        defaultEndpointId: string;
        endpoints: ElectrumEndpoint[];
      };
    }
  >;
};

export type Manifest = {
  schema: number;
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

export async function loadWebConfig(): Promise<WebConfig> {
  const res = await fetch("/bch/config.json");
  if (!res.ok)
    throw new Error(`Failed to load /bch/config.json (${res.status})`);
  return (await res.json()) as WebConfig;
}

export async function loadManifest(): Promise<Manifest> {
  const res = await fetch("/bch/manifest.json");
  if (!res.ok)
    throw new Error(`Failed to load /bch/manifest.json (${res.status})`);
  return (await res.json()) as Manifest;
}

export type DeploymentIndexItem = {
  file: string; // e.g. "chipnet/P2PKH.json"
  network: BCHNetwork;
  contractName: string;
  addressType: "p2sh32";
  address: string;
  createdAt?: string;
  updatedAt?: string;
  constructorArgsHash?: string;
  bytecodeHash?: string;
  artifactSha256?: string;
};

export type DeploymentIndex = {
  schema: number;
  generatedAt: string;
  items: DeploymentIndexItem[];
};

export type DeploymentFile = {
  schema: number;
  createdAt: string;
  updatedAt?: string;
  network: BCHNetwork;
  contractName: string;
  addressType: "p2sh32";
  address: string;
  identity?: {
    network: BCHNetwork;
    addressType: "p2sh32";
    address: string;
  };
  constructorArgs: unknown[];
  constructorArgsHash?: string;
  bytecodeHash?: string;
  artifact: { path: string; sha256: string };
  electrum: { hostname: string };
};

export async function loadDeploymentsIndex(): Promise<DeploymentIndex> {
  const res = await fetch("/bch/deployments/index.json");
  if (!res.ok)
    throw new Error(
      `Failed to load /bch/deployments/index.json (${res.status})`
    );
  return (await res.json()) as DeploymentIndex;
}

export async function loadDeploymentFile(
  file: string
): Promise<DeploymentFile> {
  const res = await fetch(`/bch/deployments/${file}`);
  if (!res.ok)
    throw new Error(`Failed to load /bch/deployments/${file} (${res.status})`);
  return (await res.json()) as DeploymentFile;
}

export async function loadArtifactJson(artifactPath: string): Promise<any> {
  // artifactPath is like "kit/artifacts/P2PKH.json" in kit; in web we copied to /bch/artifacts/<name>.json
  // Your manifest uses artifactPath relative to kit cwd; easiest is to take basename.
  const name = artifactPath.split("/").pop();
  const res = await fetch(`/bch/artifacts/${name}`);
  if (!res.ok)
    throw new Error(`Failed to load /bch/artifacts/${name} (${res.status})`);
  return await res.json();
}

export type BchNetwork = "chipnet" | "mainnet";

export type ElectrumEndpoint = {
  id: string; // stable key, e.g. "imaginary-chipnet-50004"
  label: string; // display name
  hostname: string; // e.g. "chipnet.imaginary.cash" or "electrum-chipnet.optnlabs.com"
  port: number; // e.g. 443 or 50004
  protocol: "ws" | "wss"; // browser-friendly
};

export type BchConfig = {
  defaultNetwork: BchNetwork;

  // locked defaults for safety/consistency:
  defaults: {
    addressType: "p2sh32"; // MUST BE p2sh32 (no p2sh20 allowed anywhere)
    electrumEndpointId: Partial<Record<BchNetwork, string>>; // which endpoint to use by default per network
  };

  networks: Record<
    BchNetwork,
    {
      electrum: ElectrumEndpoint[];
    }
  >;

  // paths (Hardhat-ish): where outputs go
  paths: {
    contractsDir: string; // "contracts"
    artifactsDir: string; // "artifacts"
    deploymentsDir: string; // "deployments"
  };
};

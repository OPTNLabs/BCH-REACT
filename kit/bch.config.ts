// bch.config.ts
// Single source of truth for networks + endpoints + build output paths.
// No .env by design — edit this file directly.

export type BCHNetwork = "mainnet" | "chipnet";

export type ElectrumEndpoint = {
  id: string;
  // CashScript's ElectrumNetworkProvider supports overriding hostname via an options object.
  // If you need non-default ports/transports, put it behind a reverse-proxy and expose a hostname.
  hostname: string;
  note?: string;
};

export type BCHReactConfig = {
  defaultNetwork: BCHNetwork;

  // Enforced: MUST be p2sh32 in this boilerplate.
  cashscript: {
    addressType: "p2sh32";
  };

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

  paths: {
    contractsDir: string;
    artifactsDir: string;
    deploymentsDir: string;

    // Web-readable copies for the Vite frontend (served from /public)
    webDir: string; // e.g. "public/bch"
  };
};

export const config: BCHReactConfig = {
  defaultNetwork: "chipnet",

  cashscript: {
    addressType: "p2sh32",
  },

  networks: {
    mainnet: {
      displayName: "Mainnet",
      electrum: {
        defaultEndpointId: "public-mainnet-1",
        endpoints: [
          // CHANGE THESE — they’re just defaults/placeholders
          { id: "public-mainnet-1", hostname: "bch.imaginary.cash" },
          { id: "public-mainnet-2", hostname: "electrum.imaginary.cash" },
          { id: "public-mainnet-3", hostname: "explorer.bch.ninja" },
        ],
      },
    },
    chipnet: {
      displayName: "Chipnet",
      electrum: {
        defaultEndpointId: "public-chipnet-1",
        endpoints: [
          // CHANGE THESE — they’re just defaults/placeholders
          { id: "public-chipnet-1", hostname: "chipnet.bch.ninja" },
          { id: "public-chipnet-2", hostname: "chipnet.imaginary.cash" },
          { id: "public-chipnet-3", hostname: "electrum-chipnet.optnlabs.com" },
        ],
      },
    },
  },

  paths: {
    contractsDir: "contracts",
    artifactsDir: "artifacts",
    deploymentsDir: "deployments",
    webDir: "public/bch",
  },
};

export default config;

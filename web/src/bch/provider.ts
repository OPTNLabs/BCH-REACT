// web/src/bch/provider.ts
import { ElectrumNetworkProvider } from "cashscript";
import type { BCHNetwork, WebConfig } from "./webData";

export function getSavedNetwork(fallback: BCHNetwork): BCHNetwork {
  const saved = localStorage.getItem("bch.network");
  return saved === "mainnet" || saved === "chipnet" ? saved : fallback;
}

export function saveNetwork(n: BCHNetwork) {
  localStorage.setItem("bch.network", n);
}

export function resolveHostname(cfg: WebConfig, n: BCHNetwork): string {
  const net = cfg.networks[n];
  const ep = net.electrum.endpoints.find(
    (e) => e.id === net.electrum.defaultEndpointId
  );
  if (!ep) throw new Error(`Missing default electrum endpoint for ${n}`);
  return ep.hostname;
}

export function makeProvider(cfg: WebConfig, n: BCHNetwork) {
  const hostname = resolveHostname(cfg, n);
  return { provider: new ElectrumNetworkProvider(n, { hostname }), hostname };
}

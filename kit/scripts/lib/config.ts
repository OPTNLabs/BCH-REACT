// scripts/lib/config.ts
import config, { BCHNetwork } from "../../bch.config";

export function getConfig() {
  if (config.cashscript.addressType !== "p2sh32") {
    throw new Error(
      `Invalid config: cashscript.addressType must be "p2sh32" (got "${config.cashscript.addressType}")`
    );
  }
  return config;
}

export function resolveElectrumHostname(
  network: BCHNetwork,
  endpointId?: string
): string {
  const cfg = getConfig();
  const n = cfg.networks[network];
  const id = endpointId ?? n.electrum.defaultEndpointId;
  const ep = n.electrum.endpoints.find((e) => e.id === id);
  if (!ep) {
    const known = n.electrum.endpoints.map((e) => e.id).join(", ");
    throw new Error(
      `Unknown endpoint id "${id}" for ${network}. Known: ${known}`
    );
  }
  return ep.hostname;
}

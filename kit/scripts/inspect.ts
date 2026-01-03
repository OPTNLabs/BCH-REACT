// scripts/inspect.ts
import { ElectrumNetworkProvider } from "cashscript";
import { parseArgs, requireString, optionalString } from "./lib/cli";
import { resolveElectrumHostname } from "./lib/config";
import { readJson, isFile } from "./lib/fs";
import path from "node:path";

type Deployment = {
  network: "mainnet" | "chipnet";
  address: string;
  electrum: { hostname: string };
};

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const network = requireString(args, "network") as "mainnet" | "chipnet";
  const endpointId = optionalString(args, "endpoint");

  const address = optionalString(args, "address");
  const deploymentPath = optionalString(args, "deployment");

  const hostname = resolveElectrumHostname(network, endpointId);
  const provider = new ElectrumNetworkProvider(network, { hostname });

  if (args["height"] === true) {
    const h = await provider.getBlockHeight();
    console.log(`blockHeight(${network}) = ${h}`);
    return;
  }

  let targetAddress = address;
  if (!targetAddress && deploymentPath) {
    const full = path.resolve(deploymentPath);
    if (!isFile(full)) throw new Error(`Deployment not found: ${full}`);
    const dep = readJson<Deployment>(full);
    targetAddress = dep.address;
  }

  if (!targetAddress) {
    throw new Error(
      `Provide one: --height OR --address <cashaddr> OR --deployment <file>`
    );
  }

  const utxos = await provider.getUtxos(targetAddress);
  const total = utxos.reduce((sum, u) => sum + u.satoshis, 0n);

  console.log(`address: ${targetAddress}`);
  console.log(`utxos:   ${utxos.length}`);
  console.log(`total:   ${total.toString()} sats`);
  console.log(
    `sample:  ${utxos
      .slice(0, 5)
      .map((u) => `${u.txid}:${u.vout}=${u.satoshis}`)
      .join("\n         ")}`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

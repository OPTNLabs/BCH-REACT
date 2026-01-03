// kit/test/p2pkh.test.ts
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

import {
  Contract,
  MockNetworkProvider,
  TransactionBuilder,
  SignatureTemplate,
  randomUtxo,
} from "cashscript";
import "cashscript/vitest";
import { alice, bob } from "./keys";

function loadArtifact(name: string) {
  const p = path.resolve(process.cwd(), "artifacts", `${name}.json`);
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function hash160(bin: Uint8Array): Uint8Array {
  const sha = createHash("sha256").update(bin).digest();
  const ripe = createHash("ripemd160").update(sha).digest();
  return new Uint8Array(ripe); // 20 bytes
}

describe("P2PKH (MockNetworkProvider)", () => {
  it("spend succeeds with matching pubkey hash + valid signature", async () => {
    const provider = new MockNetworkProvider();

    // Use deterministic keys derived from mnemonic (no WIF strings)
    const aliceSig = new SignatureTemplate(alice.priv);
    const alicePk = alice.pub;
    const alicePkh = alice.pkh;

    const artifact = loadArtifact("P2PKH");
    const contract = new Contract(artifact, [alicePkh], {
      provider,
      addressType: "p2sh32",
    });

    const contractUtxo = randomUtxo({ satoshis: 20_000n });
    provider.addUtxo(contract.address, contractUtxo);

    const tx = new TransactionBuilder({ provider })
      .addInput(contractUtxo, contract.unlock.spend(alicePk, aliceSig))
      .addOutput({ to: contract.address, amount: 10_000n });

    // Debug-eval should not fail any require
    expect(tx).not.toFailRequire();

    // And sending should resolve (local eval)
    await expect(tx.send()).resolves.not.toThrow();
  });

  it("fails when pubkey does not match stored pkh", () => {
    const provider = new MockNetworkProvider();

    const alicePkh = alice.pkh;
    const bobSig = new SignatureTemplate(bob.priv);
    const bobPk = bob.pub;

    const artifact = loadArtifact("P2PKH");
    const contract = new Contract(artifact, [alicePkh], {
      provider,
      addressType: "p2sh32",
    });

    const contractUtxo = randomUtxo({ satoshis: 20_000n });
    provider.addUtxo(contract.address, contractUtxo);

    const txWrongPk = new TransactionBuilder({ provider })
      .addInput(contractUtxo, contract.unlock.spend(bobPk, bobSig))
      .addOutput({ to: contract.address, amount: 10_000n });

    expect(txWrongPk).toFailRequire();
  });

  it("fails when signature does not match pubkey", () => {
    const provider = new MockNetworkProvider();

    const alicePk = alice.pub;
    const alicePkh = alice.pkh;
    const bobSig = new SignatureTemplate(bob.priv);

    const artifact = loadArtifact("P2PKH");
    const contract = new Contract(artifact, [alicePkh], {
      provider,
      addressType: "p2sh32",
    });

    const contractUtxo = randomUtxo({ satoshis: 20_000n });
    provider.addUtxo(contract.address, contractUtxo);

    // pubkey is Alice's, but signer template is Bob => checkSig should fail
    const txWrongSig = new TransactionBuilder({ provider })
      .addInput(contractUtxo, contract.unlock.spend(alicePk, bobSig))
      .addOutput({ to: contract.address, amount: 10_000n });

    expect(txWrongSig).toFailRequire();
  });
});

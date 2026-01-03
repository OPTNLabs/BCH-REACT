// kit/test/keys.ts
import { createHash } from "node:crypto";
import {
  deriveHdPrivateNodeFromSeed,
  deriveHdPath,
  deriveSeedFromBip39Mnemonic,
  encodeCashAddress,
  secp256k1,
} from "@bitauth/libauth";

function hash160(bin: Uint8Array): Uint8Array {
  const sha = createHash("sha256").update(bin).digest();
  const ripe = createHash("ripemd160").update(sha).digest();
  return new Uint8Array(ripe);
}

function toTokenCashaddr(prefix: "bchtest" | "bitcoincash", pkh: Uint8Array) {
  const res = encodeCashAddress({
    prefix,
    // token-aware P2PKH cashaddr type (safe for both token + non-token UTXOs)
    type: "p2pkhWithTokens" as any,
    payload: pkh,
    throwErrors: true,
  });
  return (res as any).address as string;
}

// A known-valid BIP39 test mnemonic (deterministic, do not use for real funds)
const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

// BCH coin type = 145
const BASE_PATH = "m/44'/145'/0'/0";

function deriveAccount(index: number) {
  const seed = deriveSeedFromBip39Mnemonic(MNEMONIC);
  const root = deriveHdPrivateNodeFromSeed(seed, {
    assumeValidity: true,
    throwErrors: true,
  });

  const node = deriveHdPath(root, `${BASE_PATH}/${index}`);
  if (typeof node === "string") throw new Error(node);

  const priv = node.privateKey;
  const pub = secp256k1.derivePublicKeyCompressed(priv) as Uint8Array;
  const pkh = hash160(pub);

  // Default to chipnet prefix for tests; MockNetworkProvider is local anyway.
  const address = toTokenCashaddr("bchtest", pkh);

  return { priv, pub, pkh, address };
}

export const alice = deriveAccount(0);
export const bob = deriveAccount(1);

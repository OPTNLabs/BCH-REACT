# @bch/kit — CashScript Dev Kit (Hardhat-like)

This workspace provides:

- Contract compilation (`cashc`) to JSON artifacts
- Artifact manifest generation with SHA256
- Deterministic address derivation (**P2SH32**) + “deployment” registry files
- Chain inspection utilities (block height, UTXOs)
- Web sync bridge (`sync-web`) exporting config/artifacts/deployments to `web/public/bch/`
- Vitest test suite using `MockNetworkProvider` (includes CashTokens FT/NFT flows)

> This kit intentionally does **not** broadcast transactions. It focuses on deterministic compilation, address derivation, indexing, and testing.

---

## Quickstart

From repo root:

```bash
npm install
npm run kit:compile
npm -w kit run test
```

---

## Configuration (no `.env`)

Edit:

- `kit/bch.config.ts`

This is the single source of truth for:

- default network
- electrum endpoints (explicit hostnames)
- CashScript policy (must remain P2SH32)

The web app uses a browser-safe export created by:

```bash
npm run kit:sync-web
```

---

## CLI scripts

### Compile contracts → artifacts + manifest

```bash
npm run kit:compile
```

Outputs:

- `kit/artifacts/<ContractName>.json`
- `kit/artifacts/manifest.json`

`manifest.json` includes:

- schema version
- generatedAt
- compiler info
- contracts map with `artifactPath`, `sourcePath`, and `sha256` of artifact

---

### Derive address (P2SH32) + write deployment record

```bash
npm run kit:address -- --network chipnet --contract P2PKH --args '["0011...2233"]'
```

Required flags:

- `--network` → `chipnet` | `mainnet`
- `--contract` → contract name (must exist in manifest)
- `--args` → JSON array of constructor args

Optional:

- `--endpoint` → select a specific electrum endpoint ID (if your config supports multiple)

Outputs a JSON file at:

```text
kit/deployments/<network>/<ContractName>/<cashaddr>.json
```

**Deterministic addresses**:

- Same contract + args → same address → same filename
- Re-running the same command re-writes the same path (expected)

Deployment JSON contains:

- network
- addressType: `p2sh32`
- derived address
- artifact path + sha256 (from manifest)
- constructor args (original JSON)
- electrum hostname used

---

### Inspect chain state (real network read)

Block height:

```bash
npm run kit:inspect -- --network chipnet --height
```

UTXOs for an address:

```bash
npm run kit:inspect -- --network chipnet --address bchtest:...
```

UTXOs via a deployment file:

```bash
npm run kit:inspect -- --network chipnet --deployment deployments/chipnet/P2PKH/<addr>.json
```

---

### Sync kit outputs into the web app

```bash
npm run kit:sync-web
```

Writes to:

- `web/public/bch/config.json`
- `web/public/bch/manifest.json`
- `web/public/bch/artifacts/*`
- `web/public/bch/deployments/**`
- `web/public/bch/deployments/index.json` (deduped index for UI)

Deployments index behavior:

- de-duplicates by `(network, addressType, address)`
- prefers “deeper” registry-style paths
- falls back to newest `createdAt` when ties exist

---

## Testing

Run once:

```bash
npm -w kit run test
```

Watch mode (optional; add if you want it):

```bash
# if you add "test:watch": "vitest -c vitest.config.ts" later
npm -w kit run test:watch
```

Tests use:

- deterministic keys derived from a test mnemonic (`test/keys.ts`)
- `MockNetworkProvider` to create UTXOs locally
- CashTokens tests create UTXO objects directly (no faucet needed)

### Included tests

- `test/p2pkh.test.ts`
  - valid spend
  - wrong pubkey (pkh mismatch)
  - wrong signature (checkSig failure)

- `test/cashtokens.test.ts`
  - FT: create token UTXO + partial transfer + change
  - NFT: minting NFT spend creates new NFTs + transfers

---

## Adding a new contract

1) Create a `.cash` file in:

```text
kit/contracts/
```

2) Compile:

```bash
npm run kit:compile
```

3) Derive an address:

```bash
npm run kit:address -- --network chipnet --contract <Name> --args '[...]'
```

4) Add tests under:

```text
kit/test/
```

---

## Notes / policies

- **P2SH32 only**. Do not change to P2SH20.
- No broadcasting; this kit is for deterministic address derivation + testing.
- Network support is mainnet + chipnet only.

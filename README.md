# BCH React Boilerplate (CashScript + CashTokens)

A “Hardhat-like” starter for Bitcoin Cash development with:

- **CashScript contracts**: compile to artifacts, deterministic address derivation, deployment registry
- **CashTokens testing**: FT + NFT minting/transfer using `MockNetworkProvider` (no funds required)
- **React + Vite web app**: renders basic chain data (block height, UTXO query) with network toggle
- **No `.env`**: endpoints are explicit and intended to be customized by users

This repo is a monorepo with two workspaces:

- `kit/` → CLI + contracts + artifacts + tests (Hardhat-ish)
- `web/` → frontend demo UI

---

## Folder structure

```text
bch-react/
  kit/
    contracts/         # .cash contracts
    scripts/           # compile/address/inspect/sync-web CLI tools
    artifacts/         # generated CashScript artifacts + manifest.json
    deployments/       # derived-address registry (by network/contract/address)
    test/              # vitest tests (MockNetworkProvider, CashTokens)
    bch.config.ts      # explicit network config (no .env)
  web/
    public/bch/        # synced config/artifacts/deployments for browser
    src/               # React app
```

---

## Prerequisites

- Node.js 18+ (recommended 20+)
- npm

Install dependencies:

```bash
npm install
```

---

## Quickstart (developer workflow)

### 1) Compile CashScript contracts (kit)

```bash
npm run kit:compile
```

### 2) Derive a contract address (deterministic) and write a deployment record

Example for `P2PKH` (constructor takes `bytes20 pkh`):

```bash
npm run kit:address -- --network chipnet --contract P2PKH --args '["00112233445566778899aabbccddeeff00112233"]'
npm run kit:address -- --network mainnet --contract P2PKH --args '["00112233445566778899aabbccddeeff00112233"]'
```

### 3) Sync artifacts + deployments into the web app

```bash
npm run kit:sync-web
```

### 4) Run the web app

```bash
npm run dev
```

---

## Testing (no funds required)

Runs local tests using CashScript `MockNetworkProvider`:

- P2SH32 contract spend tests
- CashTokens FT transfer + NFT minting/transfer tests

```bash
npm -w kit run test
```

---

## Key concepts (important BCH differences)

### Deterministic contract addresses

CashScript contract addresses are deterministic:

- Same artifact + same constructor args ⇒ same locking bytecode ⇒ same address.

Re-running `kit:address` for the same inputs yields the same result. This differs from ETH-style “deployments” which are transaction-based and produce new addresses.

### No “deployment broadcast” in this boilerplate

This boilerplate does **not** broadcast transactions.

“Deploy” here means: **derive address + record metadata**.

Funding/spending can be handled separately (and is intentionally out-of-scope for this boilerplate).

### P2SH32 only

This repo enforces **P2SH32** (no P2SH20).

### Networks supported

- `chipnet`
- `mainnet`

No regtest.

### Explicit config (no `.env`)

Electrum endpoints and defaults are configured in:

- `kit/bch.config.ts`

The `kit:sync-web` script exports a browser-safe subset into:

- `web/public/bch/config.json`

---

## Common commands (root)

```bash
npm run kit:compile
npm run kit:address -- --network chipnet --contract P2PKH --args '[...]'
npm run kit:inspect -- --network chipnet --height
npm run kit:inspect -- --network chipnet --address bchtest:...
npm run kit:sync-web

npm run web:dev
npm run web:build
npm run web:preview

npm run dev      # sync-web + web dev
npm run build    # sync-web + web build
```

---

## Where to look next

- `kit/README.md` → CLI details, config format, adding contracts, registry behavior, testing
- `web/README.md` → how the UI loads config/artifacts/deployments and toggles networks

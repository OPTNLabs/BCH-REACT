# @bch/web — React + Vite Demo UI

This workspace is a minimal frontend meant to:

- Load BCH configuration **without `.env`**
- Toggle network (mainnet / chipnet)
- Show basic chain status (electrum endpoint + block height)
- Query UTXOs for any address
- Consume synced artifacts + deployments from `public/bch/`

It’s intentionally small and easy to modify.

---

## How the web app gets its data

The `kit` workspace exports web-safe data to:

```text
web/public/bch/
  config.json
  manifest.json
  artifacts/
  deployments/
    index.json
```

To refresh this data:

```bash
npm run kit:sync-web
```

---

## Run the web app

From repo root:

```bash
npm run dev
```

Or directly:

```bash
npm -w web run dev
```

Build:

```bash
npm -w web run build
```

Preview:

```bash
npm -w web run preview
```

---

## Customizing endpoints (no `.env` by design)

Edit:

- `kit/bch.config.ts`

Then re-sync:

```bash
npm run kit:sync-web
```

The web app reads `public/bch/config.json` and uses it to create network providers.

---

## What to change first (common dev tasks)

### Show “known deployments” in the UI

Use:

- `public/bch/deployments/index.json`

Each entry points to a deployment file and includes:

- network
- contractName
- addressType
- address

A common UI upgrade is a dropdown that:

- lists known deployments
- lets users select one
- auto-fills the address input field

### Add more chain reads

The UI currently demonstrates:

- block height
- address UTXO query

You can extend it using the `cashscript` provider to add:

- token-aware UTXO display
- balance summary
- (later) transaction history if you add an indexer

---

## Design constraints (intentional)

- Only mainnet + chipnet (no regtest)
- Explicit hostnames (no `.env`)
- Kept minimal so developers can replace the UI quickly

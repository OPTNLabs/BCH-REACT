// src/utils/utxo.ts

// Matches CashScript NetworkProvider.getUtxos() shape. :contentReference[oaicite:8]{index=8}
export type Utxo = {
  txid: string;
  vout: number;
  satoshis: bigint;
  token?: unknown;
};

export function sortUtxosLargestFirst(utxos: Utxo[]): Utxo[] {
  return [...utxos].sort((a, b) =>
    a.satoshis === b.satoshis ? 0 : a.satoshis > b.satoshis ? -1 : 1
  );
}

export function sortUtxosSmallestFirst(utxos: Utxo[]): Utxo[] {
  return [...utxos].sort((a, b) =>
    a.satoshis === b.satoshis ? 0 : a.satoshis < b.satoshis ? -1 : 1
  );
}

// Greedy select: smallest-first to reach >= target (simple, predictable)
export function selectUtxosForAmount(
  utxos: Utxo[],
  targetSats: bigint
): { selected: Utxo[]; total: bigint } {
  let total = 0n;
  const selected: Utxo[] = [];
  for (const u of sortUtxosSmallestFirst(utxos)) {
    selected.push(u);
    total += u.satoshis;
    if (total >= targetSats) break;
  }
  return { selected, total };
}

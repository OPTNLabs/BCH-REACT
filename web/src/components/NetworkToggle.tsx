// src/components/NetworkToggle.tsx

import { type BCHNetwork } from "../bch/webData";

export function NetworkToggle(props: {
  value: BCHNetwork;
  onChange: (n: BCHNetwork) => void;
}) {
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <span>Network</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value as BCHNetwork)}
      >
        <option value="mainnet">Mainnet</option>
        <option value="chipnet">Chipnet</option>
      </select>
    </label>
  );
}

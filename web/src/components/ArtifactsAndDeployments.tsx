// web/src/components/ArtifactsAndDeployments.tsx
import { useEffect, useMemo, useState } from "react";
import {
  loadManifest,
  loadDeploymentsIndex,
  loadDeploymentFile,
  loadArtifactJson,
  type Manifest,
  type DeploymentIndex,
  type DeploymentFile,
  type BCHNetwork,
} from "../bch/webData";

function shortHash(h?: string, n = 10) {
  if (!h) return "";
  return h.length <= n ? h : `${h.slice(0, n)}…`;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // fallback: ignore (clipboard may be blocked)
  }
}

export function ArtifactsAndDeployments(props: {
  network: BCHNetwork;
  onInspectAddress: (addr: string) => void;
}) {
  const { network, onInspectAddress } = props;

  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [depIndex, setDepIndex] = useState<DeploymentIndex | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [selectedDepFile, setSelectedDepFile] = useState<string | null>(null);
  const [selectedDep, setSelectedDep] = useState<DeploymentFile | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<any | null>(null);

  // load manifest + deployments index
  useEffect(() => {
    let cancelled = false;
    setErr(null);

    (async () => {
      try {
        const [m, d] = await Promise.all([
          loadManifest(),
          loadDeploymentsIndex(),
        ]);
        if (cancelled) return;
        setManifest(m);
        setDepIndex(d);
      } catch (e: unknown) {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const deploymentsForNetwork = useMemo(() => {
    if (!depIndex) return [];
    return depIndex.items.filter((i) => i.network === network);
  }, [depIndex, network]);

  // when selecting a deployment, load it + its artifact
  useEffect(() => {
    let cancelled = false;
    setSelectedDep(null);
    setSelectedArtifact(null);

    if (!selectedDepFile) return;

    (async () => {
      try {
        const dep = await loadDeploymentFile(selectedDepFile);
        const art = await loadArtifactJson(dep.artifact.path);
        if (cancelled) return;
        setSelectedDep(dep);
        setSelectedArtifact(art);
      } catch (e: unknown) {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDepFile]);

  if (err) {
    return (
      <div
        style={{
          padding: 12,
          border: "1px solid #333",
          borderRadius: 8,
          color: "tomato",
        }}
      >
        {err}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ padding: 12, border: "1px solid #333", borderRadius: 8 }}>
        <b>Artifacts</b>
        <div style={{ fontSize: 12, opacity: 0.8 }}>
          From <code>/bch/manifest.json</code>
        </div>
        <div style={{ marginTop: 8, fontSize: 13 }}>
          {manifest ? Object.keys(manifest.contracts).length : "Loading…"}{" "}
          contracts compiled
        </div>
      </div>

      <div style={{ padding: 12, border: "1px solid #333", borderRadius: 8 }}>
        <b>Deployments ({network})</b>
        <div style={{ fontSize: 12, opacity: 0.8 }}>
          From <code>/bch/deployments/index.json</code>
        </div>

        <div style={{ marginTop: 10, display: "grid", gap: 6 }}>
          {deploymentsForNetwork.length === 0 ? (
            <div style={{ fontSize: 13, opacity: 0.8 }}>
              No deployments found for {network}. Run the kit command:
              <div>
                <code>
                  npm run kit:address -- --network {network} --contract ...
                  --args '[]'
                </code>
              </div>
              then <code>npm run kit:sync-web</code>.
            </div>
          ) : (
            deploymentsForNetwork.map((d) => (
              <button
                key={d.file}
                style={{
                  textAlign: "left",
                  padding: 8,
                  borderRadius: 6,
                  border:
                    selectedDepFile === d.file
                      ? "2px solid #666"
                      : "1px solid #444",
                  background: "transparent",
                  cursor: "pointer",
                }}
                onClick={() => setSelectedDepFile(d.file)}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <div>
                    <b>{d.contractName}</b>{" "}
                    <span style={{ opacity: 0.7 }}>({d.addressType})</span>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>
                    {d.createdAt ?? ""}
                  </div>
                </div>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  <code>{d.address}</code>
                </div>
                <div
                  style={{
                    marginTop: 6,
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap",
                    fontSize: 12,
                    opacity: 0.75,
                  }}
                >
                  {d.constructorArgsHash ? (
                    <span>
                      argsHash: <code>{shortHash(d.constructorArgsHash)}</code>
                    </span>
                  ) : null}
                  {d.artifactSha256 ? (
                    <span>
                      artifact: <code>{shortHash(d.artifactSha256)}</code>
                    </span>
                  ) : null}
                  {d.bytecodeHash ? (
                    <span>
                      bytecode: <code>{shortHash(d.bytecodeHash)}</code>
                    </span>
                  ) : null}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {selectedDep && (
        <div
          style={{
            padding: 12,
            border: "1px solid #333",
            borderRadius: 8,
            display: "grid",
            gap: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
            }}
          >
            <div>
              <b>Selected:</b> {selectedDep.contractName} ({selectedDep.network}
              )
            </div>
            <button onClick={() => copyText(selectedDep.address)}>
              Copy address
            </button>
            <button onClick={() => onInspectAddress(selectedDep.address)}>
              Inspect this address
            </button>
          </div>

          <div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>Address</div>
            <code>{selectedDep.address}</code>
          </div>

          <div style={{ display: "grid", gap: 4, fontSize: 12, opacity: 0.85 }}>
            <div>
              <b>createdAt</b>: <code>{selectedDep.createdAt}</code>
            </div>
            {selectedDep.updatedAt ? (
              <div>
                <b>updatedAt</b>: <code>{selectedDep.updatedAt}</code>
              </div>
            ) : null}
            {selectedDep.constructorArgsHash ? (
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <b>argsHash</b>:{" "}
                  <code>{selectedDep.constructorArgsHash}</code>
                </div>
                <button
                  onClick={() => copyText(selectedDep.constructorArgsHash!)}
                >
                  Copy argsHash
                </button>
              </div>
            ) : null}
            {selectedDep.artifact?.sha256 ? (
              <div>
                <b>artifactSha256</b>:{" "}
                <code>{selectedDep.artifact.sha256}</code>
              </div>
            ) : null}
            {selectedDep.bytecodeHash ? (
              <div>
                <b>bytecodeHash</b>: <code>{selectedDep.bytecodeHash}</code>
              </div>
            ) : null}
            <div>
              <b>electrum</b>: <code>{selectedDep.electrum?.hostname}</code>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>
              Constructor Args (raw)
            </div>
            <pre style={{ whiteSpace: "pre-wrap" }}>
              {JSON.stringify(selectedDep.constructorArgs, null, 2)}
            </pre>
          </div>

          {selectedArtifact && (
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ fontSize: 12, opacity: 0.8 }}>Artifact ABI</div>
              <div style={{ fontSize: 13 }}>
                <b>constructorInputs:</b>{" "}
                <code>
                  {(selectedArtifact.constructorInputs ?? [])
                    .map((i: any) => `${i.name}:${i.type}`)
                    .join(", ")}
                </code>
              </div>
              <div style={{ fontSize: 13 }}>
                <b>functions:</b>{" "}
                <code>
                  {(selectedArtifact.abi ?? [])
                    .map((f: any) => f.name)
                    .join(", ")}
                </code>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

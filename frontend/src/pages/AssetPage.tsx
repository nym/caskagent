import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import type {
  AngelsShareView,
  AssetView,
  IssueView,
  OperationView,
  ProvenanceView,
  WarehouseView,
} from "../api/types";
import { AssetDetail } from "../components/AssetDetail";

export function AssetPage() {
  const { slug } = useParams<{ slug: string }>();
  const [asset, setAsset] = useState<AssetView | null>(null);
  const [warehouseAssets, setWarehouseAssets] = useState<AssetView[]>([]);
  const [warehouse, setWarehouse] = useState<WarehouseView | null>(null);
  const [provenance, setProvenance] = useState<ProvenanceView[]>([]);
  const [issues, setIssues] = useState<IssueView[]>([]);
  const [operations, setOperations] = useState<OperationView[]>([]);
  const [angels, setAngels] = useState<AngelsShareView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    api.assetBySlug(slug).then(async (a) => {
      if (!a) { setError("Asset not found"); return; }
      setAsset(a);
      const [prov, iss, ang, scope, wh, ops] = await Promise.all([
        api.provenance(a.id),
        api.issues(a.id),
        api.angelsShare(a.id),
        a.warehouseId ? api.warehouseAssets(a.warehouseId, { limit: 100000 }) : Promise.resolve([a]),
        a.warehouseId ? api.warehouse(a.warehouseId) : Promise.resolve(null),
        api.operations(a.id),
      ]);
      setProvenance(prov);
      setIssues(iss);
      setAngels(ang);
      setOperations(ops);
      // The API caps warehouse assets at MAX_LIMIT, so the selected cask may
      // not be in `scope`. Prepend it if missing so the layout always places
      // it (ends up at the front-bottom-left slot, where the user can spot it).
      const ensured = scope.some((x) => x.id === a.id) ? scope : [a, ...scope];
      setWarehouseAssets(ensured);
      setWarehouse(wh);
    }).catch((e: Error) => setError(e.message));
  }, [slug]);

  if (error) return <div className="list">Error: {error}</div>;
  if (!asset) return <div className="list">Loading…</div>;
  return (
    <AssetDetail
      asset={asset}
      warehouseAssets={warehouseAssets}
      warehouse={warehouse}
      provenance={provenance}
      issues={issues}
      operations={operations}
      angels={angels}
    />
  );
}

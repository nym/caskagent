import type {
  AngelsShareView,
  AssetView,
  IssueView,
  Me,
  OperationView,
  ProvenanceView,
  StorageType,
  WarehouseTotals,
  WarehouseView,
} from "./types";

async function jsonGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { credentials: "include" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} on ${path}`);
  return (await res.json()) as T;
}

export interface WarehouseAssetParams {
  limit?: number;
  offset?: number;
  kind?: "whisky" | "rum";
  slug?: string;
  distillery?: string;
  region?: string;
  isPublic?: boolean;
  storageType?: StorageType;
}

function buildAssetQuery(params: WarehouseAssetParams): string {
  const q = new URLSearchParams();
  if (params.limit      !== undefined) q.set("limit",     String(params.limit));
  if (params.offset     !== undefined) q.set("offset",    String(params.offset));
  if (params.kind)                     q.set("kind",      params.kind);
  if (params.slug)                     q.set("slug",      params.slug);
  if (params.distillery)               q.set("distillery", params.distillery);
  if (params.region)                   q.set("region",    params.region);
  if (params.isPublic !== undefined)   q.set("is_public", String(params.isPublic));
  if (params.storageType)              q.set("storage_type", params.storageType);
  const qs = q.toString();
  return qs ? "?" + qs : "";
}

export const api = {
  me: () => jsonGet<Me>("/api/me"),
  listAssets: (params: { tag?: string; warehouseId?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.tag) q.set("tag", params.tag);
    if (params.warehouseId !== undefined) q.set("warehouse_id", String(params.warehouseId));
    const qs = q.toString();
    return jsonGet<AssetView[]>("/api/assets" + (qs ? "?" + qs : ""));
  },
  warehouses: () => jsonGet<WarehouseView[]>("/api/warehouses"),
  warehouse: (id: number) => jsonGet<WarehouseView>(`/api/warehouses/${id}`),
  warehouseTotals: () => jsonGet<WarehouseTotals>("/api/warehouses/totals"),
  warehouseAssets: (
    id: number,
    params: WarehouseAssetParams = {},
  ) => jsonGet<AssetView[]>(
    `/api/warehouses/${id}/assets` + buildAssetQuery(params),
  ),
  warehouseAssetsCount: (
    id: number,
    params: Omit<WarehouseAssetParams, "limit" | "offset"> = {},
  ) => jsonGet<{ total: number }>(
    `/api/warehouses/${id}/assets/count` + buildAssetQuery(params),
  ),
  asset: (id: number) => jsonGet<AssetView>(`/api/assets/${id}`),
  assetBySlug: async (slug: string): Promise<AssetView | undefined> => {
    const all = await jsonGet<AssetView[]>("/api/assets");
    return all.find((a) => a.slug === slug);
  },
  operations: (assetId: number) =>
    jsonGet<OperationView[]>(`/api/assets/${assetId}/operations`),
  provenance: (assetId: number) =>
    jsonGet<ProvenanceView[]>(`/api/assets/${assetId}/provenance`),
  angelsShare: (assetId: number) =>
    jsonGet<AngelsShareView>(`/api/assets/${assetId}/angels-share`),
  issues: (assetId: number) =>
    jsonGet<IssueView[]>(`/api/assets/${assetId}/issues`),
};

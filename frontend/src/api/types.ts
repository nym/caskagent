export type Kind = "whisky" | "rum";
export type StorageType = "racked" | "palletized" | "dunnage";

export interface Me {
  id: number;
  displayName: string;
}

export interface AssetDocument {
  name: string;
  url: string;
}

export interface DistilleryView {
  id: number;
  name: string;
  regionName: string | null;
  country: string | null;
}

export interface CustomerView {
  id: number;
  displayName: string;
  organizationId: number | null;
  organizationName: string | null;
}

export interface AssetView {
  id: number;
  ownerId: number;
  assetTypeId: number;
  kind: Kind;
  slug: string;
  title: string;
  poetry: string | null;
  photoUrl: string | null;
  isPublic: boolean;
  tags: string[];
  documents: AssetDocument[];
  warehouseId: number | null;
  rack: number | null;
  rowIdx: number | null;
  colIdx: number | null;
  storageType: StorageType | null;
  distillery: DistilleryView | null;
  customer: CustomerView | null;
  vintage: number | null;
  fillAbv: number | null;
  originalVolumeLitres: number | null;
}

export interface OperationView {
  id: number;
  assetId: number;
  type: "fill" | "disgorge" | "sample" | "regauge" | "re_rack";
  payload: Record<string, unknown>;
  at: string;
}

export interface ProvenanceView {
  id: number;
  operationId: number;
  summary: string;
  at: string;
}

export interface AngelsShareView {
  cumulativePct: number | null;
  lastRegaugeAt: string | null;
}

export interface IssueView {
  id: number;
  type: string;
  severity: "low" | "medium" | "high";
  detail: string | null;
  raisedAt: string;
  resolvedAt: string | null;
}

export interface WarehouseTotals {
  demo: number;
  offSite: number;
  all: number;
}

export interface WarehouseView {
  id: number;
  name: string;
  tagline: string | null;
  description: string | null;
  areaSqft: number | null;
  capacityCasks: number | null;
  currentCaskCount: number;
  storageTypes: string[] | null;
  storageMix: { racked: number; palletized: number; dunnage: number } | null;
}

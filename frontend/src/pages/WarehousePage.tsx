import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type WarehouseAssetParams } from "../api/client";
import type { AssetView, StorageType, WarehouseView } from "../api/types";
import { WarehouseLayoutScene } from "../components/WarehouseLayoutScene";
import { type CameraMode, type ColorMode } from "../components/WarehouseScene";

const PAGE_SIZE = 50;
const SCENE_LIMIT = 100000;
const TEXT_DEBOUNCE_MS = 300;

type SortKey =
  | "id"
  | "slug"
  | "kind"
  | "distillery"
  | "region"
  | "customer"
  | "rack"
  | "row"
  | "col"
  | "vintage"
  | "abv"
  | "volume"
  | "public";
type SortDir = "asc" | "desc";

interface Filters {
  slug: string;
  distillery: string;
  region: string;
  kind: "" | "whisky" | "rum";
  isPublic: "" | "true" | "false";
  storageType: "" | StorageType;
}

const EMPTY_FILTERS: Filters = {
  slug: "",
  distillery: "",
  region: "",
  kind: "",
  isPublic: "",
  storageType: "",
};

function filtersToParams(f: Filters): Omit<WarehouseAssetParams, "limit" | "offset"> {
  return {
    slug: f.slug || undefined,
    distillery: f.distillery || undefined,
    region: f.region || undefined,
    kind: f.kind || undefined,
    isPublic: f.isPublic === "" ? undefined : f.isPublic === "true",
    storageType: f.storageType || undefined,
  };
}

function filtersAreEmpty(f: Filters): boolean {
  return !f.slug && !f.distillery && !f.region && !f.kind && !f.isPublic && !f.storageType;
}

// Mirror of the backend's filter logic, used to pre-compute which casks
// should be dimmed in the 3D scene. The scene fetches unfiltered, so we have
// to apply the same predicate client-side to find non-matches.
function matchesFilters(a: AssetView, f: Filters): boolean {
  if (f.slug && !a.slug.toLowerCase().includes(f.slug.toLowerCase())) return false;
  if (f.distillery) {
    const name = a.distillery?.name?.toLowerCase() ?? "";
    if (!name.includes(f.distillery.toLowerCase())) return false;
  }
  if (f.region) {
    const region = a.distillery?.regionName?.toLowerCase() ?? "";
    if (!region.includes(f.region.toLowerCase())) return false;
  }
  if (f.kind && a.kind !== f.kind) return false;
  if (f.isPublic === "true" && !a.isPublic) return false;
  if (f.isPublic === "false" && a.isPublic) return false;
  if (f.storageType && a.storageType !== f.storageType) return false;
  return true;
}

function compare(a: AssetView, b: AssetView, key: SortKey, dir: 1 | -1): number {
  const cmpStr = (x: string | null | undefined, y: string | null | undefined) =>
    (x ?? "").localeCompare(y ?? "");
  const cmpNum = (x: number | null | undefined, y: number | null | undefined) =>
    (x ?? -Infinity) - (y ?? -Infinity);
  switch (key) {
    case "id":         return (a.id - b.id) * dir;
    case "slug":       return cmpStr(a.slug, b.slug) * dir;
    case "kind":       return cmpStr(a.kind, b.kind) * dir;
    case "distillery": return cmpStr(a.distillery?.name, b.distillery?.name) * dir;
    case "region":     return cmpStr(a.distillery?.regionName, b.distillery?.regionName) * dir;
    case "customer":   return cmpStr(a.customer?.displayName, b.customer?.displayName) * dir;
    case "rack":       return cmpNum(a.rack, b.rack) * dir;
    case "row":        return cmpNum(a.rowIdx, b.rowIdx) * dir;
    case "col":        return cmpNum(a.colIdx, b.colIdx) * dir;
    case "vintage":    return cmpNum(a.vintage, b.vintage) * dir;
    case "abv":        return cmpNum(a.fillAbv, b.fillAbv) * dir;
    case "volume":     return cmpNum(a.originalVolumeLitres, b.originalVolumeLitres) * dir;
    case "public":     return ((a.isPublic ? 1 : 0) - (b.isPublic ? 1 : 0)) * dir;
  }
}

export function WarehousePage() {
  const { id } = useParams<{ id: string }>();
  const warehouseId = Number(id);

  const [warehouse, setWarehouse] = useState<WarehouseView | null>(null);
  const [assets, setAssets] = useState<AssetView[] | null>(null);
  const [filteredTotal, setFilteredTotal] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [view, setView] = useState<"table" | "scene">("table");
  const [colorMode, setColorMode] = useState<ColorMode>("default");
  const [cameraMode, setCameraMode] = useState<CameraMode>("orbit");
  const [sceneAssets, setSceneAssets] = useState<AssetView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Two filter states: live (typed text drives this) and applied (debounced ↘ used for fetches)
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(EMPTY_FILTERS);

  // Reset on warehouse change
  useEffect(() => {
    setWarehouse(null);
    setAssets(null);
    setSceneAssets(null);
    setFilteredTotal(null);
    setPage(0);
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  }, [warehouseId]);

  // Debounce filters → appliedFilters
  useEffect(() => {
    const t = setTimeout(() => setAppliedFilters(filters), TEXT_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [filters]);

  // Reset page when applied filters change
  const filtersKey = JSON.stringify(appliedFilters);
  useEffect(() => {
    setPage(0);
  }, [filtersKey]);

  // Warehouse meta
  useEffect(() => {
    if (!warehouseId) return;
    api
      .warehouse(warehouseId)
      .then(setWarehouse)
      .catch((e: Error) => setError(e.message));
  }, [warehouseId]);

  // Page of assets
  useEffect(() => {
    if (!warehouseId) return;
    setAssets(null);
    api
      .warehouseAssets(warehouseId, {
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
        ...filtersToParams(appliedFilters),
      })
      .then(setAssets)
      .catch((e: Error) => setError(e.message));
  }, [warehouseId, page, filtersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Larger scene fetch: only when scene is open. Always fetches unfiltered —
  // filters in scene mode dim non-matching casks rather than removing them, so
  // the building stays visually intact and you can see what's filtered out.
  useEffect(() => {
    if (!warehouseId || view !== "scene") return;
    setSceneAssets(null);
    api
      .warehouseAssets(warehouseId, { limit: SCENE_LIMIT, offset: 0 })
      .then(setSceneAssets)
      .catch((e: Error) => setError(e.message));
  }, [warehouseId, view]);

  // Filtered total: when filters are empty, use the warehouse meta currentCaskCount;
  // otherwise hit the count endpoint.
  useEffect(() => {
    if (!warehouseId) return;
    if (filtersAreEmpty(appliedFilters)) {
      setFilteredTotal(null);
      return;
    }
    api
      .warehouseAssetsCount(warehouseId, filtersToParams(appliedFilters))
      .then(({ total }) => setFilteredTotal(total))
      .catch((e: Error) => setError(e.message));
  }, [warehouseId, filtersKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = useMemo(() => {
    if (!assets) return null;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...assets].sort((a, b) => compare(a, b, sortKey, dir));
  }, [assets, sortKey, sortDir]);

  // IDs that DON'T match the current filters — passed to the 3D scene so it
  // can dim them rather than hide them. Mirrors the backend filter logic so
  // the dim/non-dim split matches what the table would show.
  const dimmedIds = useMemo(() => {
    if (!sceneAssets || filtersAreEmpty(appliedFilters)) return null;
    const out = new Set<number>();
    for (const a of sceneAssets) if (!matchesFilters(a, appliedFilters)) out.add(a.id);
    return out;
  }, [sceneAssets, appliedFilters]);

  const total =
    filteredTotal !== null ? filteredTotal : warehouse?.currentCaskCount ?? null;
  const totalPages = total !== null ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : null;
  const showingFrom = sorted && sorted.length > 0 ? page * PAGE_SIZE + 1 : 0;
  const showingTo = sorted ? Math.min(page * PAGE_SIZE + sorted.length, total ?? Infinity) : 0;
  const filtersDirty = !filtersAreEmpty(appliedFilters);

  const headerClick = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  };

  const setFilter = <K extends keyof Filters>(k: K, v: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [k]: v }));

  if (error) return <div className="warehouses-list">Failed to load: {error}</div>;
  if (!warehouseId) return <div className="warehouses-list">Invalid warehouse id</div>;

  return (
    <div className="warehouses-list">
      <header className="warehouses-list-header warehouse-detail-header">
        <p className="muted breadcrumb">
          <Link to="/warehouses">← All warehouses</Link>
        </p>
        <h1>{warehouse?.name ?? `Warehouse ${warehouseId}`}</h1>
        {warehouse?.tagline && <p className="warehouse-tagline">{warehouse.tagline}</p>}
        <div className="warehouse-detail-stats">
          {warehouse?.capacityCasks != null && (
            <span><strong>{warehouse.capacityCasks.toLocaleString()}</strong> capacity</span>
          )}
          {warehouse?.currentCaskCount !== undefined && (
            <span>
              <strong>{warehouse.currentCaskCount.toLocaleString()}</strong> in custody
              {warehouse.capacityCasks
                ? ` (${((warehouse.currentCaskCount / warehouse.capacityCasks) * 100).toFixed(1)}%)`
                : null}
            </span>
          )}
          {warehouse?.areaSqft != null && (
            <span><strong>{warehouse.areaSqft.toLocaleString()}</strong> ft²</span>
          )}
          <button className="view-toggle" type="button" onClick={() => setView((v) => (v === "table" ? "scene" : "table"))}>
            {view === "table" ? "View 3D layout" : "View inventory table"}
          </button>
        </div>
      </header>

      <FilterBar
        filters={filters}
        setFilter={setFilter}
        onClear={() => setFilters(EMPTY_FILTERS)}
        dirty={filtersDirty}
        filteredTotal={filteredTotal}
      />

      {view === "scene" ? (
        <>
          <div className="scene-controls-bar">
            <label>
              <span>Colour by</span>
              <select value={colorMode} onChange={(e) => setColorMode(e.target.value as ColorMode)}>
                <option value="default">Kind (whisky / rum)</option>
                <option value="age">Age heatmap</option>
              </select>
            </label>
            <label>
              <span>Camera</span>
              <select value={cameraMode} onChange={(e) => setCameraMode(e.target.value as CameraMode)}>
                <option value="orbit">Orbit</option>
                <option value="static">Static</option>
              </select>
            </label>
            <span className="muted scene-hint">
              {sceneAssets
                ? `Rendering ${sceneAssets.length.toLocaleString()} cask${sceneAssets.length === 1 ? "" : "s"}${
                    sceneAssets.length >= SCENE_LIMIT ? ` (capped at ${SCENE_LIMIT.toLocaleString()})` : ""
                  }${dimmedIds ? ` · ${(sceneAssets.length - dimmedIds.size).toLocaleString()} match${sceneAssets.length - dimmedIds.size === 1 ? "" : "es"}` : ""}`
                : "Loading scene…"}
              {cameraMode === "orbit" && " · scroll to zoom"}
            </span>
          </div>
          {sceneAssets && warehouse ? (
            <WarehouseLayoutScene
              warehouse={warehouse}
              assets={sceneAssets}
              colorMode={colorMode}
              cameraMode={cameraMode}
              dimmedIds={dimmedIds}
            />
          ) : (
            <div className="muted">Loading…</div>
          )}
        </>
      ) : (
        <>
          <div className="warehouses-table-wrap">
            <table className="warehouses-table inventory-table">
              <thead>
                <tr>
                  <SortableTh label="#"          column="id"         sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Slug"       column="slug"       sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                  <SortableTh label="Kind"       column="kind"       sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                  <SortableTh label="Distillery" column="distillery" sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                  <SortableTh label="Region"     column="region"     sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                  <SortableTh label="Customer"   column="customer"   sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                  <SortableTh label="Rack"       column="rack"       sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Row"        column="row"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Col"        column="col"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Vintage"    column="vintage"    sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="ABV"        column="abv"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Vol (L)"    column="volume"     sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
                  <SortableTh label="Public"     column="public"     sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
                </tr>
              </thead>
              <tbody>
                {sorted === null ? (
                  <tr><td colSpan={13} className="muted center">Loading…</td></tr>
                ) : sorted.length === 0 ? (
                  <tr><td colSpan={13} className="muted center">No casks match these filters.</td></tr>
                ) : (
                  sorted.map((a) => (
                    <tr key={a.id}>
                      <td className="num muted">{a.id}</td>
                      <td className="slug"><Link to={`/assets/${a.slug}`}>{a.slug}</Link></td>
                      <td className="kind">{a.kind}</td>
                      <td>{a.distillery?.name ?? <span className="muted">—</span>}</td>
                      <td>{a.distillery?.regionName ?? <span className="muted">—</span>}</td>
                      <td className="customer">{a.customer?.displayName ?? <span className="muted">—</span>}</td>
                      <td className="num">{a.rack ?? <span className="muted">—</span>}</td>
                      <td className="num">{a.rowIdx ?? <span className="muted">—</span>}</td>
                      <td className="num">{a.colIdx ?? <span className="muted">—</span>}</td>
                      <td className="num">{a.vintage ?? <span className="muted">—</span>}</td>
                      <td className="num">{a.fillAbv != null ? `${a.fillAbv.toFixed(1)}%` : <span className="muted">—</span>}</td>
                      <td className="num">{a.originalVolumeLitres != null ? a.originalVolumeLitres.toFixed(1) : <span className="muted">—</span>}</td>
                      <td>{a.isPublic ? <span className="storage-chip">Public</span> : <span className="muted">—</span>}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {total !== null && totalPages !== null && (
            <nav className="pagination" aria-label="Pagination">
              <button type="button" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0 || sorted === null}>
                ← Prev
              </button>
              <span className="pagination-status">
                {showingFrom.toLocaleString()}–{showingTo.toLocaleString()} of{" "}
                {total.toLocaleString()}
                {filtersDirty && " (filtered)"}
                {" "}· page {page + 1} / {totalPages.toLocaleString()}
              </span>
              <button type="button" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page + 1 >= totalPages || sorted === null}>
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

interface FilterBarProps {
  filters: Filters;
  setFilter: <K extends keyof Filters>(k: K, v: Filters[K]) => void;
  onClear: () => void;
  dirty: boolean;
  filteredTotal: number | null;
}

function FilterBar({ filters, setFilter, onClear, dirty, filteredTotal }: FilterBarProps) {
  // useRef just to keep input focus stable across re-renders
  const slugRef = useRef<HTMLInputElement>(null);
  return (
    <div className="filter-bar" role="region" aria-label="Inventory filters">
      <label>
        <span>Slug</span>
        <input
          ref={slugRef}
          type="text"
          value={filters.slug}
          placeholder="e.g. macallan"
          onChange={(e) => setFilter("slug", e.target.value)}
        />
      </label>
      <label>
        <span>Distillery</span>
        <input
          type="text"
          value={filters.distillery}
          placeholder="e.g. Glenfiddich"
          onChange={(e) => setFilter("distillery", e.target.value)}
        />
      </label>
      <label>
        <span>Region</span>
        <input
          type="text"
          value={filters.region}
          placeholder="e.g. Islay"
          onChange={(e) => setFilter("region", e.target.value)}
        />
      </label>
      <label>
        <span>Kind</span>
        <select value={filters.kind} onChange={(e) => setFilter("kind", e.target.value as Filters["kind"])}>
          <option value="">Any</option>
          <option value="whisky">Whisky</option>
          <option value="rum">Rum</option>
        </select>
      </label>
      <label>
        <span>Public</span>
        <select value={filters.isPublic} onChange={(e) => setFilter("isPublic", e.target.value as Filters["isPublic"])}>
          <option value="">Any</option>
          <option value="true">Public only</option>
          <option value="false">Private only</option>
        </select>
      </label>
      <label>
        <span>Storage</span>
        <select value={filters.storageType} onChange={(e) => setFilter("storageType", e.target.value as Filters["storageType"])}>
          <option value="">Any</option>
          <option value="racked">Racked</option>
          <option value="palletized">Palletised</option>
          <option value="dunnage">Dunnage</option>
        </select>
      </label>
      <button type="button" className="filter-clear" onClick={onClear} disabled={!dirty}>
        Clear
      </button>
      {dirty && filteredTotal !== null && (
        <span className="filter-result">{filteredTotal.toLocaleString()} match{filteredTotal === 1 ? "" : "es"}</span>
      )}
    </div>
  );
}

interface SortableThProps {
  label: string;
  column: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onClick: (key: SortKey) => void;
  align?: "left" | "right";
}

function SortableTh({ label, column, sortKey, sortDir, onClick, align = "left" }: SortableThProps) {
  const isSorted = sortKey === column;
  return (
    <th
      onClick={() => onClick(column)}
      className={`sortable ${isSorted ? "sorted" : ""}`}
      style={{ textAlign: align }}
    >
      {label}
      <span className="sort-indicator" aria-hidden="true">
        {isSorted ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
      </span>
    </th>
  );
}

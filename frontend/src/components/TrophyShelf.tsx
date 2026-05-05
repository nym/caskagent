import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AssetView } from "../api/types";
import { WarehouseLayoutScene } from "./WarehouseLayoutScene";

interface Props {
  assets: AssetView[];
}

// ---------------------------------------------------------------------------
// Filter buckets

interface NumericBucket {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

const AGE_BUCKETS: NumericBucket[] = [
  { id: "any",   label: "Any age" },
  { id: "<5",    label: "Younger than 5 yr",         max: 4 },
  { id: "5-9",   label: "5–9 yr",          min: 5,   max: 9 },
  { id: "10-14", label: "10–14 yr",        min: 10,  max: 14 },
  { id: "15-19", label: "15–19 yr",        min: 15,  max: 19 },
  { id: "20+",   label: "20+ yr",          min: 20 },
];

const VALUE_BUCKETS: NumericBucket[] = [
  { id: "any",       label: "Any value" },
  { id: "<10k",      label: "Up to £10k",         max: 10_000 },
  { id: "10k-50k",   label: "£10k – £50k",        min: 10_000, max: 50_000 },
  { id: "50k-100k",  label: "£50k – £100k",       min: 50_000, max: 100_000 },
  { id: "100k-500k", label: "£100k – £500k",      min: 100_000, max: 500_000 },
  { id: "500k+",     label: "£500k+",             min: 500_000 },
];

// Industry cask-size names. The seed produces ~200–300 L casks so most fall
// in barrel/hogshead, but the buckets cover the full plausible range.
const SIZE_BUCKETS: NumericBucket[] = [
  { id: "any",      label: "Any size" },
  { id: "quarter",  label: "Quarter cask (≤ 80 L)",            max: 80 },
  { id: "barrel",   label: "Barrel (80–225 L)",     min: 80,   max: 225 },
  { id: "hogshead", label: "Hogshead (225–275 L)",  min: 225,  max: 275 },
  { id: "butt",     label: "Butt / Puncheon (275–550 L)", min: 275, max: 550 },
  { id: "gorda",    label: "Gorda / Drum (550+ L)", min: 550 },
];

const REFERENCE_YEAR = new Date().getFullYear();

// ---------------------------------------------------------------------------
// Asset-derived helpers

function ageYears(a: AssetView): number | null {
  return a.vintage != null ? REFERENCE_YEAR - a.vintage : null;
}

/** Synthetic GBP valuation: £60 per litre per year aged. Stand-in for a real
 *  valuation column; replace once one lands on AssetView. */
function valueGBP(a: AssetView): number {
  const age = ageYears(a) ?? 0;
  const litres = a.originalVolumeLitres ?? 0;
  return Math.round(Math.max(0, age) * litres * 60);
}

function fmtGBP(n: number): string {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `£${(n / 1_000).toFixed(1)}k`;
  return `£${n.toLocaleString()}`;
}

function inBucket(value: number, b: NumericBucket): boolean {
  if (b.min !== undefined && value < b.min) return false;
  if (b.max !== undefined && value > b.max) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Filter state

interface ShelfFilters {
  age: string;     // bucket id
  value: string;   // bucket id
  size: string;    // bucket id
  distilleries: Set<string>;
  regions: Set<string>;
}

const EMPTY_FILTERS: ShelfFilters = {
  age: "any", value: "any", size: "any",
  distilleries: new Set(),
  regions: new Set(),
};

function isDirty(f: ShelfFilters): boolean {
  return f.age !== "any" || f.value !== "any" || f.size !== "any"
    || f.distilleries.size > 0 || f.regions.size > 0;
}

function matches(a: AssetView, f: ShelfFilters): boolean {
  const ageBucket = AGE_BUCKETS.find((b) => b.id === f.age);
  if (ageBucket && f.age !== "any") {
    const age = ageYears(a) ?? 0;
    if (!inBucket(age, ageBucket)) return false;
  }
  const valBucket = VALUE_BUCKETS.find((b) => b.id === f.value);
  if (valBucket && f.value !== "any") {
    if (!inBucket(valueGBP(a), valBucket)) return false;
  }
  const sizeBucket = SIZE_BUCKETS.find((b) => b.id === f.size);
  if (sizeBucket && f.size !== "any") {
    const litres = a.originalVolumeLitres ?? -1;
    if (litres < 0 || !inBucket(litres, sizeBucket)) return false;
  }
  if (f.distilleries.size > 0) {
    const name = a.distillery?.name;
    if (!name || !f.distilleries.has(name)) return false;
  }
  if (f.regions.size > 0) {
    const region = a.distillery?.regionName;
    if (!region || !f.regions.has(region)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Sort

type SortKey = "id" | "title" | "distillery" | "region" | "age" | "size" | "abv" | "value";
type SortDir = "asc" | "desc";

function compare(a: AssetView, b: AssetView, key: SortKey, dir: 1 | -1): number {
  const cmpStr = (x: string | null | undefined, y: string | null | undefined) =>
    (x ?? "").localeCompare(y ?? "");
  const cmpNum = (x: number | null | undefined, y: number | null | undefined) =>
    (x ?? -Infinity) - (y ?? -Infinity);
  switch (key) {
    case "id":         return (a.id - b.id) * dir;
    case "title":      return cmpStr(a.title, b.title) * dir;
    case "distillery": return cmpStr(a.distillery?.name, b.distillery?.name) * dir;
    case "region":     return cmpStr(a.distillery?.regionName, b.distillery?.regionName) * dir;
    case "age":        return cmpNum(ageYears(a), ageYears(b)) * dir;
    case "size":       return cmpNum(a.originalVolumeLitres, b.originalVolumeLitres) * dir;
    case "abv":        return cmpNum(a.fillAbv, b.fillAbv) * dir;
    case "value":      return (valueGBP(a) - valueGBP(b)) * dir;
  }
}

// ---------------------------------------------------------------------------
// Component

export function TrophyShelf({ assets }: Props) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<ShelfFilters>(EMPTY_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  // Distillery / region option lists are built from the actual collection.
  const { distilleryOptions, regionOptions } = useMemo(() => {
    const dCounts = new Map<string, number>();
    const rCounts = new Map<string, number>();
    for (const a of assets) {
      const d = a.distillery?.name;
      const r = a.distillery?.regionName;
      if (d) dCounts.set(d, (dCounts.get(d) ?? 0) + 1);
      if (r) rCounts.set(r, (rCounts.get(r) ?? 0) + 1);
    }
    const sortByName = (a: [string, number], b: [string, number]) =>
      a[0].localeCompare(b[0]);
    return {
      distilleryOptions: [...dCounts.entries()].sort(sortByName),
      regionOptions: [...rCounts.entries()].sort(sortByName),
    };
  }, [assets]);

  const dirty = isDirty(filters);

  const dimmedIds = useMemo(() => {
    if (!dirty) return null;
    const out = new Set<number>();
    for (const a of assets) if (!matches(a, filters)) out.add(a.id);
    return out;
  }, [assets, filters, dirty]);

  const filteredRows = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    const list = dirty ? assets.filter((a) => matches(a, filters)) : assets;
    return [...list].sort((a, b) => compare(a, b, sortKey, dir));
  }, [assets, filters, dirty, sortKey, sortDir]);

  const synthetic = useMemo(
    () => ({
      areaSqft: 200,
      capacityCasks: Math.max(assets.length, 1),
      storageMix: { racked: 1, palletized: 0, dunnage: 0 },
    }),
    [assets.length],
  );

  const setF = <K extends keyof ShelfFilters>(k: K, v: ShelfFilters[K]) =>
    setFilters((prev) => ({ ...prev, [k]: v }));

  const toggleSetMember = (key: "distilleries" | "regions", value: string) => {
    setFilters((prev) => {
      const next = new Set(prev[key]);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return { ...prev, [key]: next };
    });
  };

  const headerClick = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir(key === "value" || key === "age" ? "desc" : "asc"); }
  };

  return (
    <div className="trophy-shelf">
      <ShelfFilterBar
        filters={filters}
        setF={setF}
        toggleMember={toggleSetMember}
        distilleryOptions={distilleryOptions}
        regionOptions={regionOptions}
        onClear={() => setFilters(EMPTY_FILTERS)}
        dirty={dirty}
        matchCount={filteredRows.length}
        totalCount={assets.length}
      />
      <div className="trophy-shelf-content">
        <div className="trophy-shelf-stage">
          <WarehouseLayoutScene
            warehouse={synthetic}
            assets={assets}
            cameraMode="static"
            className="trophy-shelf-frame"
            showZoneLabels={false}
            dimmedIds={dimmedIds}
            onSelect={(a) => navigate(`/assets/${a.slug}`)}
          />
        </div>
        <div className="collection-table-wrap">
          <table className="collection-table">
          <thead>
            <tr>
              <SortableTh label="Cask"       column="title"      sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
              <SortableTh label="Distillery" column="distillery" sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
              <SortableTh label="Region"     column="region"     sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
              <SortableTh label="Age"        column="age"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="Size (L)"   column="size"       sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="ABV"        column="abv"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="Valuation"  column="value"      sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr><td colSpan={7} className="muted center">No casks match these filters.</td></tr>
            ) : (
              filteredRows.map((a) => {
                const age = ageYears(a);
                return (
                  <tr key={a.id}>
                    <td className="name">
                      <Link to={`/assets/${a.slug}`}>{a.title}</Link>
                    </td>
                    <td>{a.distillery?.name ?? <span className="muted">—</span>}</td>
                    <td>{a.distillery?.regionName ?? <span className="muted">—</span>}</td>
                    <td className="num">{age != null ? `${age} yr` : <span className="muted">—</span>}</td>
                    <td className="num">{a.originalVolumeLitres != null ? a.originalVolumeLitres.toFixed(1) : <span className="muted">—</span>}</td>
                    <td className="num">{a.fillAbv != null ? `${a.fillAbv.toFixed(1)}%` : <span className="muted">—</span>}</td>
                    <td className="num value">{fmtGBP(valueGBP(a))}</td>
                  </tr>
                );
              })
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Filter bar

interface FilterBarProps {
  filters: ShelfFilters;
  setF: <K extends keyof ShelfFilters>(k: K, v: ShelfFilters[K]) => void;
  toggleMember: (key: "distilleries" | "regions", value: string) => void;
  distilleryOptions: [string, number][];
  regionOptions: [string, number][];
  onClear: () => void;
  dirty: boolean;
  matchCount: number;
  totalCount: number;
}

function ShelfFilterBar({
  filters, setF, toggleMember,
  distilleryOptions, regionOptions,
  onClear, dirty, matchCount, totalCount,
}: FilterBarProps) {
  return (
    <div className="filter-bar shelf-filter-bar" role="region" aria-label="Shelf filters">
      <label>
        <span>Age</span>
        <select value={filters.age} onChange={(e) => setF("age", e.target.value)}>
          {AGE_BUCKETS.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </label>
      <label>
        <span>Value</span>
        <select value={filters.value} onChange={(e) => setF("value", e.target.value)}>
          {VALUE_BUCKETS.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </label>
      <label>
        <span>Size</span>
        <select value={filters.size} onChange={(e) => setF("size", e.target.value)}>
          {SIZE_BUCKETS.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </label>
      <ChipMultiDropdown
        label="Distillery"
        options={distilleryOptions}
        selected={filters.distilleries}
        onToggle={(v) => toggleMember("distilleries", v)}
        onClear={() => setF("distilleries", new Set())}
      />
      <ChipMultiDropdown
        label="Region"
        options={regionOptions}
        selected={filters.regions}
        onToggle={(v) => toggleMember("regions", v)}
        onClear={() => setF("regions", new Set())}
      />
      <button type="button" className="filter-clear" onClick={onClear} disabled={!dirty}>
        Clear
      </button>
      <span className="filter-result">
        {dirty
          ? `${matchCount.toLocaleString()} of ${totalCount.toLocaleString()}`
          : `${totalCount.toLocaleString()} cask${totalCount === 1 ? "" : "s"}`}
      </span>
    </div>
  );
}

interface ChipMultiProps {
  label: string;
  options: [string, number][];
  selected: Set<string>;
  onToggle: (value: string) => void;
  onClear: () => void;
}

function ChipMultiDropdown({ label, options, selected, onToggle, onClear }: ChipMultiProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLabelElement>(null);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (options.length === 0) return null;

  const summary =
    selected.size === 0
      ? `Any ${label.toLowerCase()}`
      : selected.size === 1
        ? [...selected][0]
        : `${selected.size} selected`;

  return (
    <label className="chip-multi-dropdown" ref={ref}>
      <span>{label}</span>
      <button
        type="button"
        className={`chip-multi-trigger${selected.size > 0 ? " has-selection" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="chip-multi-summary">{summary}</span>
        <span className="caret" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="chip-multi-popover" role="dialog" aria-label={`${label} options`}>
          <div className="chip-multi-popover-header">
            <span>{selected.size > 0 ? `${selected.size} selected` : "Pick any"}</span>
            {selected.size > 0 && (
              <button type="button" className="chip-multi-clear" onClick={onClear}>
                Clear
              </button>
            )}
          </div>
          <div className="chip-multi-options">
            {options.map(([name, count]) => {
              const on = selected.has(name);
              return (
                <button
                  key={name}
                  type="button"
                  className={`chip-toggle${on ? " on" : ""}`}
                  onClick={() => onToggle(name)}
                  aria-pressed={on}
                >
                  {name} <small>{count}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Table sort header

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

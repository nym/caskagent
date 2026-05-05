import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { WarehouseTotals, WarehouseView } from "../api/types";

type SortKey = "id" | "name" | "capacity" | "occupied" | "occupancy" | "area";
type SortDir = "asc" | "desc";

function occupancyPct(w: WarehouseView): number {
  return w.capacityCasks && w.capacityCasks > 0
    ? (w.currentCaskCount / w.capacityCasks) * 100
    : 0;
}

function compare(a: WarehouseView, b: WarehouseView, key: SortKey, dir: 1 | -1): number {
  switch (key) {
    case "id":
      return (a.id - b.id) * dir;
    case "name":
      return a.name.localeCompare(b.name) * dir;
    case "capacity":
      return ((a.capacityCasks ?? 0) - (b.capacityCasks ?? 0)) * dir;
    case "occupied":
      return (a.currentCaskCount - b.currentCaskCount) * dir;
    case "occupancy":
      return (occupancyPct(a) - occupancyPct(b)) * dir;
    case "area":
      return ((a.areaSqft ?? 0) - (b.areaSqft ?? 0)) * dir;
  }
}

export function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<WarehouseView[] | null>(null);
  const [aggregates, setAggregates] = useState<WarehouseTotals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  useEffect(() => {
    Promise.all([api.warehouses(), api.warehouseTotals()])
      .then(([list, agg]) => {
        setWarehouses(list);
        setAggregates(agg);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const sorted = useMemo(() => {
    if (!warehouses) return null;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...warehouses].sort((a, b) => compare(a, b, sortKey, dir));
  }, [warehouses, sortKey, sortDir]);

  const totals = useMemo(() => {
    if (!warehouses || warehouses.length === 0) return null;
    const capacity = warehouses.reduce((s, w) => s + (w.capacityCasks ?? 0), 0);
    const occupied = warehouses.reduce((s, w) => s + w.currentCaskCount, 0);
    const area = warehouses.reduce((s, w) => s + (w.areaSqft ?? 0), 0);
    return { capacity, occupied, area, occupancy: capacity > 0 ? (occupied / capacity) * 100 : 0 };
  }, [warehouses]);

  const headerClick = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "id" || key === "name" ? "asc" : "desc");
    }
  };

  if (error) return <div className="warehouses-list">Failed to load: {error}</div>;
  if (sorted === null) return <div className="warehouses-list">Loading…</div>;
  if (sorted.length === 0)
    return <div className="warehouses-list">No warehouses configured.</div>;

  return (
    <div className="warehouses-list">
      <header className="warehouses-list-header">
        <h1>Warehouses</h1>
        {totals && (
          <p>
            {sorted.length} sites · {totals.occupied.toLocaleString()} of{" "}
            {totals.capacity.toLocaleString()} casks ({totals.occupancy.toFixed(1)}%) ·{" "}
            {totals.area.toLocaleString()} ft²
          </p>
        )}
        {aggregates && aggregates.offSite > 0 && (
          <p className="warehouses-offsite">
            <strong>{aggregates.offSite.toLocaleString()}</strong> additional casks held in
            off-site archive (not shown in this list).
          </p>
        )}
      </header>

      <div className="warehouses-table-wrap">
        <table className="warehouses-table">
          <thead>
            <tr>
              <SortableTh label="#"          column="id"        sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="Warehouse"  column="name"      sortKey={sortKey} sortDir={sortDir} onClick={headerClick} />
              <th>Tagline</th>
              <SortableTh label="Capacity"   column="capacity"  sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="In custody" column="occupied"  sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="Occupancy"  column="occupancy" sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <SortableTh label="Area"       column="area"      sortKey={sortKey} sortDir={sortDir} onClick={headerClick} align="right" />
              <th>Storage mix</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((w) => {
              const occupancy = occupancyPct(w);
              return (
                <tr key={w.id}>
                  <td className="num muted">{w.id}</td>
                  <td className="name">
                    <Link to={`/warehouses/${w.id}`}>{w.name}</Link>
                  </td>
                  <td className="tagline">{w.tagline ?? <span className="muted">—</span>}</td>
                  <td className="num">
                    {w.capacityCasks != null ? w.capacityCasks.toLocaleString() : <span className="muted">—</span>}
                  </td>
                  <td className="num">{w.currentCaskCount.toLocaleString()}</td>
                  <td className="num occupancy">
                    <span className="occupancy-pct">{occupancy.toFixed(1)}%</span>
                    {w.capacityCasks ? (
                      <span
                        className="occupancy-bar"
                        role="progressbar"
                        aria-valuenow={Math.round(occupancy)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <span style={{ width: `${Math.min(100, occupancy)}%` }} />
                      </span>
                    ) : null}
                  </td>
                  <td className="num">
                    {w.areaSqft != null
                      ? <>{w.areaSqft.toLocaleString()}<span className="muted"> ft²</span></>
                      : <span className="muted">—</span>}
                  </td>
                  <td className="storage">
                    {w.storageTypes && w.storageTypes.length > 0 ? (
                      w.storageTypes.map((t) => (
                        <span key={t} className="storage-chip">{t}</span>
                      ))
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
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

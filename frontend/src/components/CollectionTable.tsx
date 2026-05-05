import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fmtSampleDateShort, samplesForCask } from "../data/samples";

interface Cask {
  id: number;
  slug: string;
  name: string;
  distillery: string;
  region: string;
  type: "whisky" | "rum";
  year_filled: number;
  age_years: number;
  volume_litres: number;
  abv_pct: number;
  value_gbp: number;
  angels_share_pct: number;
}

type SortKey = "lot" | "name" | "region" | "age" | "value" | "for_sale" | "sampled";
type SortDir = "asc" | "desc";

const FOR_SALE_IDS = new Set([3, 9, 14, 18, 22, 27, 31, 35, 36, 38, 6, 11]);

function isForSale(c: Cask) {
  return FOR_SALE_IDS.has(c.id);
}

function fmtGBP(n: number) {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(2)}M`;
  return `£${Math.round(n).toLocaleString()}`;
}

interface Props {
  casks: Cask[];
}

export function CollectionTable({ casks }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("lot");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sorted = useMemo(() => {
    const list = [...casks];
    const dir = sortDir === "asc" ? 1 : -1;
    const lastSampleDate = (c: Cask) => {
      const s = samplesForCask(c);
      return s.length ? s[s.length - 1].date : "";
    };
    list.sort((a, b) => {
      switch (sortKey) {
        case "lot":
          return (a.id - b.id) * dir;
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "region":
          return a.region.localeCompare(b.region) * dir;
        case "age":
          return (a.age_years - b.age_years) * dir;
        case "value":
          return (a.value_gbp - b.value_gbp) * dir;
        case "for_sale":
          return ((isForSale(b) ? 1 : 0) - (isForSale(a) ? 1 : 0)) * dir;
        case "sampled":
          return lastSampleDate(a).localeCompare(lastSampleDate(b)) * dir;
      }
    });
    return list;
  }, [casks, sortKey, sortDir]);

  const headerClick = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "value" || key === "age" ? "desc" : "asc");
    }
  };

  return (
    <div className="collection-table-wrap">
      <table className="collection-table">
        <thead>
          <tr>
            <SortableTh
              label="Lot"
              column="lot"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
            />
            <SortableTh
              label="Cask"
              column="name"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
            />
            <SortableTh
              label="Origin"
              column="region"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
            />
            <SortableTh
              label="Age"
              column="age"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
              align="right"
            />
            <th className="trend-col">Trend</th>
            <SortableTh
              label="Last Sample"
              column="sampled"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
              align="right"
            />
            <SortableTh
              label="Valuation"
              column="value"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
              align="right"
            />
            <SortableTh
              label="Status"
              column="for_sale"
              sortKey={sortKey}
              sortDir={sortDir}
              onClick={headerClick}
              align="right"
            />
          </tr>
        </thead>
        <tbody>
          {sorted.map((c) => (
            <tr key={c.id}>
              <td className="lot">{String(c.id).padStart(3, "0")}</td>
              <td className="name">
                <Link to={`/assets/${c.slug}`}>{c.name}</Link>
              </td>
              <td className="origin">
                <span className="region">{c.region}</span>
                <span className="distillery"> · {c.distillery}</span>
              </td>
              <td className="num">{c.age_years} yr</td>
              <td className="trend-col">
                <Sparkline cask={c} />
              </td>
              <td className="num sampled">
                {(() => {
                  const samples = samplesForCask(c);
                  return samples.length
                    ? fmtSampleDateShort(samples[samples.length - 1].date)
                    : <span className="muted">—</span>;
                })()}
              </td>
              <td className="num value">{fmtGBP(c.value_gbp)}</td>
              <td className="status">
                {isForSale(c) ? (
                  <span className="badge sale">For Sale</span>
                ) : (
                  <span className="badge held">Held</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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

function Sparkline({ cask }: { cask: Cask }) {
  const W = 90;
  const H = 26;
  const points = useMemo(() => {
    const initial = cask.value_gbp / Math.pow(1.07, cask.age_years);
    const arr: number[] = [];
    const n = Math.max(cask.age_years + 1, 2);
    for (let i = 0; i < n; i++) {
      const wiggle = 1 + Math.sin(cask.year_filled * 1.3 + i) * 0.04;
      arr.push(initial * Math.pow(1.07, i) * wiggle);
    }
    arr[arr.length - 1] = cask.value_gbp;
    return arr;
  }, [cask.value_gbp, cask.age_years, cask.year_filled]);

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(max - min, 1);

  const path = points
    .map((v, i) => {
      const x = (W * i) / Math.max(points.length - 1, 1);
      const y = H - 2 - ((v - min) / range) * (H - 4);
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  const lastX = W;
  const lastY = H - 2 - ((points[points.length - 1] - min) / range) * (H - 4);

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Value over ${cask.age_years} years`}
    >
      <path d={path} fill="none" stroke="var(--dark-red)" strokeWidth="1.3" />
      <circle cx={lastX - 1} cy={lastY} r={1.6} fill="var(--dark-red)" />
    </svg>
  );
}

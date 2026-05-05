import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { AssetView, Me } from "../api/types";

interface PortfolioCask {
  id: number;
  slug: string;
  name: string;
  distillery: string;
  region: string;
  type: "whisky" | "rum";
  size: string;
  volume_litres: number;
  year_filled: number;
  purchase_year: number;
  purchase_price_gbp: number;
  current_value_gbp: number;
  abv_pct: number;
  angels_share_pct: number;
}

const CURRENT_YEAR = new Date().getFullYear();

/** Cask-size label by volume — same buckets as TrophyShelf. */
function caskSize(v: number): string {
  if (v <= 50) return "Octave";
  if (v <= 80) return "Quarter Cask";
  if (v <= 225) return "Barrel (ASB)";
  if (v <= 275) return "Hogshead";
  if (v <= 550) return "Butt / Puncheon";
  return "Gorda / Drum";
}

/** Map an API AssetView into the financial PortfolioCask shape. The schema
 *  has no real purchase price or valuation columns, so we synthesise:
 *    purchase_price = volume × £30  (typical new-fill cost per litre)
 *    current_value  = age × volume × £60  (matches TrophyShelf valuation)
 *  Replace these once a real valuations table lands. */
function fromAsset(a: AssetView): PortfolioCask {
  const vintage = a.vintage ?? CURRENT_YEAR;
  const age = Math.max(0, CURRENT_YEAR - vintage);
  const volume = a.originalVolumeLitres ?? 0;
  return {
    id: a.id,
    slug: a.slug,
    name: a.title,
    distillery: a.distillery?.name ?? "—",
    region: a.distillery?.regionName ?? "—",
    type: a.kind,
    size: caskSize(volume),
    volume_litres: volume,
    year_filled: vintage,
    purchase_year: vintage,
    purchase_price_gbp: Math.round(volume * 30),
    current_value_gbp: Math.round(age * volume * 60),
    abv_pct: a.fillAbv ?? 0,
    angels_share_pct: 0,
  };
}

function fmtGBP(n: number) {
  return `£${Math.round(n).toLocaleString()}`;
}

function cagr(c: PortfolioCask): number {
  const years = Math.max(CURRENT_YEAR - c.purchase_year, 1);
  return Math.pow(c.current_value_gbp / c.purchase_price_gbp, 1 / years) - 1;
}

/**
 * Synthesise a year-by-year value for one cask, growing geometrically from
 * its purchase price to its current value over the years held.
 */
function caskValueAt(c: PortfolioCask, year: number): number {
  if (year < c.purchase_year) return 0;
  const heldYears = Math.max(CURRENT_YEAR - c.purchase_year, 1);
  const total = Math.pow(c.current_value_gbp / c.purchase_price_gbp, 1 / heldYears);
  const offset = year - c.purchase_year;
  const wiggle = 1 + Math.sin(c.id * 1.7 + year * 0.5) * 0.03;
  return c.purchase_price_gbp * Math.pow(total, offset) * wiggle;
}

interface Props {
  width?: number;
  height?: number;
}

function PortfolioChart({
  series,
  invested,
  introductions,
  width = 720,
  height = 260,
}: {
  series: { year: number; value: number }[];
  invested: { year: number; value: number }[];
  /** Year-by-year cumulative count of casks introduced to the warehouse,
   *  paired with the year value where casks first appeared. Used to mark
   *  introduction events on the chart so you can see when stock joined. */
  introductions: { year: number; cumulative: number; introducedThisYear: string[] }[];
} & Props) {
  if (series.length === 0) {
    return <p className="portfolio-empty">No casks match those filters.</p>;
  }
  const padX = 56;
  const padY = 28;
  const maxV = Math.max(...series.map((p) => p.value), ...invested.map((p) => p.value));
  const minV = 0;
  const xAt = (i: number) =>
    padX + ((width - 2 * padX) * i) / Math.max(series.length - 1, 1);
  const yAt = (v: number) =>
    height - padY - ((height - 2 * padY) * (v - minV)) / Math.max(maxV - minV, 1);
  const path = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`)
    .join(" ");
  const fillPath = `${path} L ${xAt(series.length - 1).toFixed(1)} ${height - padY} L ${xAt(0).toFixed(1)} ${height - padY} Z`;
  const investedPath = invested
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(p.value).toFixed(1)}`)
    .join(" ");

  // Match introductions to the series x-index by year so markers anchor on
  // the correct vertical line.
  const yearToIndex = new Map(series.map((p, i) => [p.year, i]));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="portfolio-chart"
      role="img"
      aria-label="Portfolio value over time"
    >
      <defs>
        <linearGradient id="pgrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#7c1310" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#7c1310" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line
        x1={padX}
        x2={width - padX}
        y1={height - padY}
        y2={height - padY}
        stroke="#301f00"
        strokeWidth="1"
      />
      <path d={fillPath} fill="url(#pgrad)" />
      <path d={investedPath} fill="none" stroke="#a0825a" strokeWidth="1.6" strokeDasharray="5 5" />
      <path d={path} fill="none" stroke="#7c1310" strokeWidth="2.4" strokeLinejoin="round" />

      {/* Cask-introduction markers: vertical tick + diamond at each year a */}
      {/* new cask entered the warehouse, sitting on the value curve. */}
      {introductions.map(({ year, introducedThisYear }) => {
        const i = yearToIndex.get(year);
        if (i === undefined || introducedThisYear.length === 0) return null;
        const x = xAt(i);
        const yOnValue = yAt(series[i].value);
        return (
          <g key={year}>
            <line
              x1={x}
              x2={x}
              y1={height - padY}
              y2={yOnValue}
              stroke="rgba(124, 19, 16, 0.35)"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <polygon
              points={`${x},${yOnValue - 5} ${x + 4},${yOnValue} ${x},${yOnValue + 5} ${x - 4},${yOnValue}`}
              fill="#ffd166"
              stroke="#7c1310"
              strokeWidth="1"
            >
              <title>
                {year}: filled {introducedThisYear.length === 1 ? introducedThisYear[0] : `${introducedThisYear.length} casks`}
              </title>
            </polygon>
          </g>
        );
      })}

      <circle cx={xAt(series.length - 1)} cy={yAt(series[series.length - 1].value)} r="4" fill="#7c1310" />
      {series.length > 1 && (
        <>
          <text x={xAt(0)} y={height - 8} fill="#301f00" fontSize="13" fontWeight="500">
            {series[0].year}
          </text>
          <text
            x={xAt(series.length - 1)}
            y={height - 8}
            fill="#301f00"
            fontSize="13"
            textAnchor="end"
            fontWeight="500"
          >
            {series[series.length - 1].year}
          </text>
          <text x={6} y={padY + 4} fill="#301f00" fontSize="13" fontWeight="500">
            £{maxV >= 1000 ? `${(maxV / 1000).toFixed(0)}k` : Math.round(maxV)}
          </text>
          <text x={6} y={height - padY + 4} fill="#301f00" fontSize="13" fontWeight="500">
            £0
          </text>
        </>
      )}
    </svg>
  );
}

export function PortfolioPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [assets, setAssets] = useState<AssetView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<string>("all");

  useEffect(() => {
    Promise.all([api.me(), api.listAssets()])
      .then(([meRes, all]) => {
        setMe(meRes);
        setAssets(all.filter((a) => a.ownerId === meRes.id));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const portfolio = useMemo<PortfolioCask[]>(
    () => (assets ?? []).map(fromAsset),
    [assets],
  );

  const years = Array.from(new Set(portfolio.map((c) => c.year_filled))).sort();
  const regions = Array.from(new Set(portfolio.map((c) => c.region))).sort();
  const distilleries = Array.from(new Set(portfolio.map((c) => c.distillery))).sort();

  const filtered = useMemo(() => {
    return portfolio.filter((c) => {
      if (yearFilter !== "all" && String(c.year_filled) !== yearFilter) return false;
      if (regionFilter !== "all" && c.region !== regionFilter) return false;
      if (originFilter !== "all" && c.distillery !== originFilter) return false;
      return true;
    });
  }, [portfolio, yearFilter, regionFilter, originFilter]);

  const totals = useMemo(() => {
    const invested = filtered.reduce((s, c) => s + c.purchase_price_gbp, 0);
    const current = filtered.reduce((s, c) => s + c.current_value_gbp, 0);
    return {
      invested,
      current,
      gain: current - invested,
      gainPct: invested > 0 ? ((current - invested) / invested) * 100 : 0,
    };
  }, [filtered]);

  const chartData = useMemo(() => {
    if (filtered.length === 0) return { value: [], invested: [], introductions: [] };
    // Span the chart from the earliest fill year (when the first cask entered
    // the warehouse) through today.
    const startYear = Math.min(...filtered.map((c) => c.year_filled));
    const endYear = CURRENT_YEAR;
    const value: { year: number; value: number }[] = [];
    const invested: { year: number; value: number }[] = [];
    for (let y = startYear; y <= endYear; y++) {
      value.push({
        year: y,
        value: filtered.reduce((s, c) => s + caskValueAt(c, y), 0),
      });
      invested.push({
        year: y,
        value: filtered
          .filter((c) => c.purchase_year <= y)
          .reduce((s, c) => s + c.purchase_price_gbp, 0),
      });
    }
    if (value.length > 0) {
      value[value.length - 1].value = filtered.reduce((s, c) => s + c.current_value_gbp, 0);
    }

    // Introductions: for each year, names of casks first warehoused that year.
    const introMap = new Map<number, string[]>();
    for (const c of filtered) {
      const list = introMap.get(c.year_filled) ?? [];
      list.push(c.name);
      introMap.set(c.year_filled, list);
    }
    let cumulative = 0;
    const introductions: { year: number; cumulative: number; introducedThisYear: string[] }[] = [];
    for (let y = startYear; y <= endYear; y++) {
      const introducedThisYear = introMap.get(y) ?? [];
      cumulative += introducedThisYear.length;
      introductions.push({ year: y, cumulative, introducedThisYear });
    }
    return { value, invested, introductions };
  }, [filtered]);

  const topPerformer = useMemo(() => {
    if (filtered.length === 0) return null;
    return [...filtered].sort((a, b) => cagr(b) - cagr(a))[0];
  }, [filtered]);

  if (error) return <div className="portfolio-page"><p>Failed to load portfolio: {error}</p></div>;
  if (assets === null) return <div className="portfolio-page"><p>Loading portfolio…</p></div>;

  // "Investing since" derived from the earliest vintage in the user's casks.
  const since = portfolio.length > 0 ? Math.min(...portfolio.map((c) => c.purchase_year)) : CURRENT_YEAR;
  const handle = me ? `@${me.displayName.replace(/\s+/g, "").toLowerCase()}` : "";

  return (
    <div className="portfolio-page">
      <header className="portfolio-hero">
        <p className="portfolio-eyebrow">Portfolio</p>
        <h1 className="portfolio-title">{me?.displayName ?? "—"}</h1>
        <p className="portfolio-handle">
          Investing in cask since {since}
          {handle ? ` · ${handle}` : ""}
        </p>
      </header>

      <section className="portfolio-totals">
        <div className="portfolio-stat portfolio-stat-feature">
          <span className="portfolio-stat-label">Current Value</span>
          <span className="portfolio-stat-value">{fmtGBP(totals.current)}</span>
          <span className="portfolio-stat-foot">across {filtered.length} casks</span>
        </div>
        <div className="portfolio-stat">
          <span className="portfolio-stat-label">Invested</span>
          <span className="portfolio-stat-value">{fmtGBP(totals.invested)}</span>
        </div>
        <div className="portfolio-stat">
          <span className="portfolio-stat-label">Gain</span>
          <span className="portfolio-stat-value portfolio-gain">
            {totals.gain >= 0 ? "+" : ""}
            {fmtGBP(totals.gain)}
          </span>
          <span className="portfolio-stat-foot">
            {totals.gainPct >= 0 ? "+" : ""}
            {totals.gainPct.toFixed(1)}%
          </span>
        </div>
      </section>

      <section className="portfolio-filters">
        <label>
          <span>Year filled</span>
          <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Region</span>
          <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
            <option value="all">All regions</option>
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Origin</span>
          <select value={originFilter} onChange={(e) => setOriginFilter(e.target.value)}>
            <option value="all">All distilleries</option>
            {distilleries.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="filter-clear"
          onClick={() => {
            setYearFilter("all");
            setRegionFilter("all");
            setOriginFilter("all");
          }}
          disabled={yearFilter === "all" && regionFilter === "all" && originFilter === "all"}
        >
          Clear
        </button>
      </section>

      <section className="portfolio-section">
        <header className="portfolio-section-head">
          <h2>Investment gains over time</h2>
          <p className="portfolio-legend">
            <span className="legend-line value" /> Portfolio value
            <span className="legend-line invested" /> Capital invested
          </p>
        </header>
        <PortfolioChart
          series={chartData.value}
          invested={chartData.invested}
          introductions={chartData.introductions}
        />
      </section>

      {topPerformer && (
        <section className="portfolio-section">
          <header className="portfolio-section-head">
            <h2>Top performer</h2>
          </header>
          <div className="top-performer">
            <div className="top-performer-main">
              <p className="top-performer-name">{topPerformer.name}</p>
              <p className="top-performer-meta">
                {topPerformer.distillery} · {topPerformer.region} ·{" "}
                {topPerformer.size} ({topPerformer.volume_litres} L)
              </p>
            </div>
            <div className="top-performer-stats">
              <div>
                <span className="top-performer-label">CAGR</span>
                <span className="top-performer-value">
                  +{(cagr(topPerformer) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="top-performer-label">Held</span>
                <span className="top-performer-value">
                  {CURRENT_YEAR - topPerformer.purchase_year} yr
                </span>
              </div>
              <div>
                <span className="top-performer-label">Gain</span>
                <span className="top-performer-value">
                  {fmtGBP(topPerformer.current_value_gbp - topPerformer.purchase_price_gbp)}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="portfolio-section">
        <header className="portfolio-section-head">
          <h2>Holdings ({filtered.length})</h2>
        </header>
        <HoldingsTable rows={filtered} />
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Holdings datatable (sortable)

type HoldingsSortKey =
  | "name"
  | "origin"
  | "size"
  | "year_filled"
  | "purchase_year"
  | "cost"
  | "now"
  | "cagr";
type SortDir = "asc" | "desc";

function compareHolding(
  a: PortfolioCask,
  b: PortfolioCask,
  key: HoldingsSortKey,
  dir: 1 | -1,
): number {
  const cmpStr = (x: string, y: string) => x.localeCompare(y) * dir;
  const cmpNum = (x: number, y: number) => (x - y) * dir;
  switch (key) {
    case "name":          return cmpStr(a.name, b.name);
    case "origin":        return cmpStr(`${a.region} ${a.distillery}`, `${b.region} ${b.distillery}`);
    case "size":          return cmpNum(a.volume_litres, b.volume_litres);
    case "year_filled":   return cmpNum(a.year_filled, b.year_filled);
    case "purchase_year": return cmpNum(a.purchase_year, b.purchase_year);
    case "cost":          return cmpNum(a.purchase_price_gbp, b.purchase_price_gbp);
    case "now":           return cmpNum(a.current_value_gbp, b.current_value_gbp);
    case "cagr":          return cmpNum(cagr(a), cagr(b));
  }
}

function HoldingsTable({ rows }: { rows: PortfolioCask[] }) {
  const [sortKey, setSortKey] = useState<HoldingsSortKey>("now");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => compareHolding(a, b, sortKey, dir));
  }, [rows, sortKey, sortDir]);

  const click = (key: HoldingsSortKey) => {
    if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      // Money / performance columns default to desc; everything else asc.
      setSortDir(["cost", "now", "cagr"].includes(key) ? "desc" : "asc");
    }
  };

  return (
    <table className="portfolio-table">
      <thead>
        <tr>
          <SortTh label="Cask"   col="name"          sortKey={sortKey} sortDir={sortDir} onClick={click} />
          <SortTh label="Origin" col="origin"        sortKey={sortKey} sortDir={sortDir} onClick={click} />
          <SortTh label="Size"   col="size"          sortKey={sortKey} sortDir={sortDir} onClick={click} />
          <SortTh label="Filled" col="year_filled"   sortKey={sortKey} sortDir={sortDir} onClick={click} />
          <SortTh label="Bought" col="purchase_year" sortKey={sortKey} sortDir={sortDir} onClick={click} />
          <SortTh label="Cost"   col="cost"          sortKey={sortKey} sortDir={sortDir} onClick={click} align="right" />
          <SortTh label="Now"    col="now"           sortKey={sortKey} sortDir={sortDir} onClick={click} align="right" />
          <SortTh label="CAGR"   col="cagr"          sortKey={sortKey} sortDir={sortDir} onClick={click} align="right" />
          <th className="actions-col" aria-label="Actions" />
        </tr>
      </thead>
      <tbody>
        {sorted.map((c) => (
          <tr key={c.id}>
            <td>
              <Link to={`/assets/${c.slug}`} className="portfolio-cask-link">
                {c.name}
              </Link>
            </td>
            <td>
              {c.distillery} <span className="muted">· {c.region}</span>
            </td>
            <td>
              {c.size} <span className="muted">{c.volume_litres} L</span>
            </td>
            <td>{c.year_filled}</td>
            <td>{c.purchase_year}</td>
            <td className="num">{fmtGBP(c.purchase_price_gbp)}</td>
            <td className="num">{fmtGBP(c.current_value_gbp)}</td>
            <td className="num gain">+{(cagr(c) * 100).toFixed(1)}%</td>
            <td className="actions-col">
              <CaskActions cask={c} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SortTh({
  label, col, sortKey, sortDir, onClick, align = "left",
}: {
  label: string;
  col: HoldingsSortKey;
  sortKey: HoldingsSortKey;
  sortDir: SortDir;
  onClick: (k: HoldingsSortKey) => void;
  align?: "left" | "right";
}) {
  const isSorted = sortKey === col;
  return (
    <th
      onClick={() => onClick(col)}
      className={`sortable ${isSorted ? "sorted" : ""}`}
      style={{ textAlign: align, cursor: "pointer", userSelect: "none" }}
    >
      {label}
      <span className="sort-indicator" aria-hidden="true">
        {" "}{isSorted ? (sortDir === "asc" ? "↑" : "↓") : "↕"}
      </span>
    </th>
  );
}

function CaskActions({ cask }: { cask: PortfolioCask }) {
  const run = (action: string) => () => {
    window.alert(ACTION_PROMPTS[action](cask));
  };

  return (
    <div className="cask-actions">
      <button className="cask-action" onClick={run("sample")} type="button">
        Order sample
      </button>
      <button className="cask-action primary" onClick={run("bottle")} type="button">
        Bottle this
      </button>
    </div>
  );
}

const ACTION_PROMPTS: Record<string, (c: PortfolioCask) => string> = {
  sample: (c) =>
    `Order sample from ${c.name}\n\nA 50ml draw will be drawn at the next scheduled sampling and dispatched to your address. Lab fee: £85.`,
  bottle: (c) =>
    `Bottle ${c.name}\n\nMinimum batch is the full cask (${c.volume_litres} L) at cask strength. Our partner bottlers will quote on labelling, duty, and shipping within 48 hours.`,
};

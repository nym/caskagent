import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { AssetView, Me } from "../api/types";
import { MiniCask } from "../components/MiniCask";
import { CollectionTable } from "../components/CollectionTable";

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

const CURRENT_YEAR = new Date().getFullYear();

/** Synthetic GBP valuation matching TrophyShelf / Portfolio: £60/L/year aged. */
function valueGBP(volumeLitres: number, age: number): number {
  return Math.round(Math.max(0, age) * Math.max(0, volumeLitres) * 60);
}

/** Map an API AssetView into the page's existing Cask shape. Per-cask angels'
 *  share isn't fetched on the list call (it'd be 1+N requests); approximated
 *  as 1.5%/year aged, capped at 35%, until a real list endpoint exists. */
function fromAsset(a: AssetView): Cask {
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
    year_filled: vintage,
    age_years: age,
    volume_litres: volume,
    abv_pct: a.fillAbv ?? 0,
    value_gbp: valueGBP(volume, age),
    angels_share_pct: Math.min(35, age * 1.5),
  };
}

function fmtGBP(n: number): string {
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `£${Math.round(n).toLocaleString()}`;
  return `£${n}`;
}

interface Stats {
  totalCasks: number;
  totalWorth: number;
  avgAge: number;
  oldest: number;
  youngest: number;
  distilleries: number;
  regions: number;
  totalVolume: number;
  avgAngels: number;
}

function computeStats(casks: Cask[]): Stats {
  if (casks.length === 0) {
    return { totalCasks: 0, totalWorth: 0, avgAge: 0, oldest: 0, youngest: 0,
             distilleries: 0, regions: 0, totalVolume: 0, avgAngels: 0 };
  }
  const ages = casks.map((c) => c.age_years);
  const values = casks.map((c) => c.value_gbp);
  const totalWorth = values.reduce((a, b) => a + b, 0);
  const totalVolume = casks.reduce((sum, c) => sum + c.volume_litres, 0);
  const avgAngels = casks.reduce((sum, c) => sum + c.angels_share_pct, 0) / casks.length;
  const distilleries = new Set(casks.map((c) => c.distillery));
  const regions = new Set(casks.map((c) => c.region));
  return {
    totalCasks: casks.length,
    totalWorth,
    avgAge: ages.reduce((a, b) => a + b, 0) / ages.length,
    oldest: Math.max(...ages),
    youngest: Math.min(...ages),
    distilleries: distilleries.size,
    regions: regions.size,
    totalVolume,
    avgAngels,
  };
}

export function CollectionPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [assets, setAssets] = useState<AssetView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.me(), api.listAssets()])
      .then(([meRes, all]) => {
        setMe(meRes);
        setAssets(all.filter((a) => a.ownerId === meRes.id));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const casks = useMemo<Cask[]>(
    () => (assets ?? []).map(fromAsset),
    [assets],
  );

  if (error) return <div className="collection-page mag"><p>Failed to load: {error}</p></div>;
  if (assets === null) return <div className="collection-page mag"><p>Loading…</p></div>;

  const stats = computeStats(casks);
  const sortedByValue = [...casks].sort((a, b) => b.value_gbp - a.value_gbp);
  const top3 = sortedByValue.slice(0, 3);
  const since = casks.length > 0 ? Math.min(...casks.map((c) => c.year_filled)) : CURRENT_YEAR;
  const handle = me ? `@${me.displayName.replace(/\s+/g, "").toLowerCase()}` : "";

  return (
    <div className="collection-page mag">
      <section className="mag-masthead">
        <header className="mag-hero">
          <p className="mag-eyebrow">Private Collection · Volume I</p>
          <h1 className="mag-title">{me?.displayName ?? "—"}</h1>
          <div className="mag-fleuron" aria-hidden="true">
            <span></span>
            <em>※</em>
            <span></span>
          </div>
          <p className="mag-handle">
            Cask custodian since {since}
            {handle ? ` · ${handle}` : ""}
          </p>
        </header>
        <div className="mag-stats">
          <div className="mag-stat mag-stat-feature">
            <span className="mag-stat-label">Total Worth</span>
            <span className="mag-stat-value display">{fmtGBP(stats.totalWorth)}</span>
            <span className="mag-stat-foot">across {stats.totalCasks} casks</span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Average Age</span>
            <span className="mag-stat-value">{stats.avgAge.toFixed(1)}<sub> yr</sub></span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Oldest</span>
            <span className="mag-stat-value">{stats.oldest}<sub> yr</sub></span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Youngest</span>
            <span className="mag-stat-value">{stats.youngest}<sub> yr</sub></span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Distilleries</span>
            <span className="mag-stat-value">{stats.distilleries}</span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Regions</span>
            <span className="mag-stat-value">{stats.regions}</span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Volume</span>
            <span className="mag-stat-value">
              {stats.totalVolume.toLocaleString()}<sub> L</sub>
            </span>
          </div>
          <div className="mag-stat">
            <span className="mag-stat-label">Avg Angels'</span>
            <span className="mag-stat-value">{stats.avgAngels.toFixed(1)}<sub>%</sub></span>
          </div>
        </div>
      </section>

      <section className="mag-section mag-top3">
        <header className="mag-section-head mag-section-head-centered">
          <p className="mag-eyebrow">Featured</p>
          <h2 className="mag-section-title">Notable Lots</h2>
          <p className="mag-section-deck">
            Three lots of distinction, ordered by valuation.
          </p>
        </header>
        <ol className="mag-top3-grid">
          {top3.map((c, i) => {
            const low = Math.round((c.value_gbp * 0.95) / 100) * 100;
            const high = Math.round((c.value_gbp * 1.1) / 100) * 100;
            return (
              <li key={c.id} className="mag-top3-card">
                <Link to={`/assets/${c.slug}`} className="mag-top3-link">
                  <p className="mag-top3-lot">Lot {String(i + 1).padStart(2, "0")}</p>
                  <div className="mag-top3-cask">
                    <MiniCask />
                  </div>
                  <h3 className="mag-top3-name">{c.name}</h3>
                  <p className="mag-top3-distillery">
                    {c.distillery} · {c.region}
                  </p>
                  <p className="mag-top3-age">{c.age_years} years matured</p>
                  <div className="mag-top3-valuation-block">
                    <p className="mag-top3-valuation-label">Valuation</p>
                    <p className="mag-top3-value">{fmtGBP(c.value_gbp)}</p>
                    <p className="mag-top3-estimate">
                      est. {fmtGBP(low)}–{fmtGBP(high)}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mag-section mag-table-section">
        <header className="mag-section-head mag-section-head-centered">
          <p className="mag-eyebrow">Holdings</p>
          <h2 className="mag-section-title">The Full Cellar</h2>
          <p className="mag-section-deck">
            All {casks.length} casks under custody, sortable by status, age, valuation,
            or origin.
          </p>
        </header>
        <CollectionTable casks={casks} />
      </section>


    </div>
  );
}

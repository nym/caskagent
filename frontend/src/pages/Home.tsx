import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { WarehouseTotals, WarehouseView } from "../api/types";

function fmtN(n: number): string {
  return n.toLocaleString();
}

interface Highlight {
  title: string;
  description: string;
  href: string;
  cta: string;
}

const HIGHLIGHTS: Highlight[] = [
  {
    title: "Portfolio",
    description:
      "Financial view of every cask you own — cost, current value, CAGR, and a year-by-year chart of capital invested vs portfolio value.",
    href: "/portfolio",
    cta: "Open portfolio",
  },

  {
    title: "Collection",
    description:
      "Browse your collection as another buyer, with access to filters for origin, region, age, valuation, and trend lines for all your casks. 40 cask demo subset of entire 1M cask demo collection.",
    href: "/collection",
    cta: "Browse collection",
  },
    {
    title: "My shelf",
    description:
      "A 3D rendering of your personal collection alongside a sortable, filterable inventory of every cask under your name.",
    href: "/me",
    cta: "View my shelf",
  },
];

export function Home() {
  const [warehouses, setWarehouses] = useState<WarehouseView[] | null>(null);
  const [aggregates, setAggregates] = useState<WarehouseTotals | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.warehouses(), api.warehouseTotals()])
      .then(([list, agg]) => {
        setWarehouses(list);
        setAggregates(agg);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const totals = useMemo(() => {
    if (!warehouses) return null;
    return {
      warehouses: warehouses.length,
      capacity: warehouses.reduce((s, w) => s + (w.capacityCasks ?? 0), 0),
      inCustody: warehouses.reduce((s, w) => s + (w.currentCaskCount ?? 0), 0),
      areaSqft: warehouses.reduce((s, w) => s + (w.areaSqft ?? 0), 0),
    };
  }, [warehouses]);

  if (error) return <div className="portfolio-page"><p>Failed to load: {error}</p></div>;

  return (
    <div className="portfolio-page">
      <header className="portfolio-hero">
        <p className="portfolio-eyebrow">Welcome</p>
        <h1 className="portfolio-title">CaskAgent</h1>
        <p className="portfolio-handle">
          A demo portal into the world of whisky investment and management.
        </p>
      </header>

      {totals && (
        <section className="portfolio-totals">
          <div className="portfolio-stat portfolio-stat-feature">
            <span className="portfolio-stat-label">Casks under custody</span>
            <span className="portfolio-stat-value">{fmtN(totals.inCustody)}</span>
            <span className="portfolio-stat-foot">
              across {totals.warehouses} demo warehouse{totals.warehouses === 1 ? "" : "s"}
            </span>
          </div>
          <div className="portfolio-stat">
            <span className="portfolio-stat-label">Total capacity</span>
            <span className="portfolio-stat-value">{fmtN(totals.capacity)}</span>
            <span className="portfolio-stat-foot">casks</span>
          </div>
          {aggregates && aggregates.offSite > 0 && (
            <div className="portfolio-stat">
              <span className="portfolio-stat-label">Off-site archive</span>
              <span className="portfolio-stat-value">{fmtN(aggregates.offSite)}</span>
              <span className="portfolio-stat-foot">
                casks held off the demo estate
              </span>
            </div>
          )}
        </section>
      )}

      <section className="portfolio-section">
        <header className="portfolio-section-head">
          <h2>Where to start</h2>
        </header>
        <div className="welcome-grid">
          {HIGHLIGHTS.map((h) => (
            <Link key={h.href} to={h.href} className="welcome-card">
              <h3>{h.title}</h3>
              <p>{h.description}</p>
              <span className="welcome-cta">{h.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      {warehouses && warehouses.length > 0 && (
        <section className="portfolio-section">
          <header className="portfolio-section-head">
            <h2>Featured estate</h2>
          </header>
                      <p>Tour the estate. Each warehouse renders to scale with rack, pallet, and dunnage zones; filter to find any specific cask.</p>

          <ul className="welcome-warehouse-list ">
            {warehouses.slice(0, 5).map((w) => (
              <li key={w.id}>
                <Link to={`/warehouses/${w.id}`} className='welcome-warehouse welcome-card'>
                  <h3 className="welcome-warehouse-name">{w.name}</h3>
                  {w.tagline && <span className="welcome-warehouse-tagline">{w.tagline}</span>}
                  <span className="welcome-warehouse-stats">
                    {w.capacityCasks != null && <>{fmtN(w.capacityCasks)} cap</>}
                    {w.currentCaskCount != null && (
                      <>
                        {" · "}
                        {fmtN(w.currentCaskCount)} in custody
                      </>
                    )}
                    {w.areaSqft != null && <> · {fmtN(w.areaSqft)} ft²</>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

import { useState } from "react";
import type {
  AngelsShareView,
  AssetView,
  IssueView,
  OperationView,
  ProvenanceView,
  WarehouseView,
} from "../api/types";
import { CaskDetailScene } from "./CaskDetailScene";
import { MapBackground } from "./MapBackground";
import { ValueOverTimeChart } from "./ValueOverTimeChart";
import { WarehouseLayoutScene } from "./WarehouseLayoutScene";
import { DISTILLERIES } from "../data/distilleries";
import { REGIONS } from "../data/regions";

interface Props {
  asset: AssetView;
  warehouseAssets: AssetView[];
  warehouse: WarehouseView | null;
  provenance: ProvenanceView[];
  issues: IssueView[];
  operations: OperationView[];
  angels: AngelsShareView | null;
}

const FALLBACK_WAREHOUSE = {
  areaSqft: 200,
  capacityCasks: 35,
  storageMix: { racked: 1, palletized: 0, dunnage: 0 },
};

const CURRENT_YEAR = new Date().getFullYear();
const UK_INFLATION = 0.029;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type Tab = "overview" | "warehouse" | "log";

function fmtGBP(n: number): string {
  return `£${Math.round(n).toLocaleString()}`;
}

/** Synthetic GBP valuation matching TrophyShelf: £60/L/year aged. */
function valueGBP(volumeLitres: number, age: number): number {
  return Math.round(Math.max(0, age) * Math.max(0, volumeLitres) * 60);
}

function caskSize(volumeLitres: number): string {
  if (volumeLitres <= 50) return "Octave";
  if (volumeLitres <= 80) return "Quarter Cask";
  if (volumeLitres <= 225) return "Barrel (ASB)";
  if (volumeLitres <= 275) return "Hogshead";
  if (volumeLitres <= 550) return "Butt / Puncheon";
  return "Gorda / Drum";
}

function distillationDate(yearFilled: number, id: number): string {
  const month = (id * 7) % 12;
  return `${MONTHS[month]} ${yearFilled}`;
}

export function AssetDetail({
  asset, warehouseAssets, warehouse, provenance, issues, operations, angels,
}: Props) {
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <div className="asset-detail">
      <nav className="asset-detail-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "overview"}
          className={tab === "overview" ? "active" : ""}
          onClick={() => setTab("overview")}
        >
          {asset.title}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "log"}
          className={tab === "log" ? "active" : ""}
          onClick={() => setTab("log")}
        >
          Provenance log
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "warehouse"}
          className={tab === "warehouse" ? "active" : ""}
          onClick={() => setTab("warehouse")}
        >
          Warehouse
        </button>
      </nav>

      {tab === "overview" && (
        <OverviewTab asset={asset} angels={angels} provenance={provenance} />
      )}
      {tab === "warehouse" && (
        <WarehouseTab
          asset={asset}
          warehouseAssets={warehouseAssets}
          warehouse={warehouse}
          provenance={provenance}
          issues={issues}
          operations={operations}
          angels={angels}
        />
      )}
      {tab === "log" && (
        <ProvenanceLogTab
          asset={asset}
          operations={operations}
          provenance={provenance}
        />
      )}
    </div>
  );
}

interface OverviewProps {
  asset: AssetView;
  angels: AngelsShareView | null;
  provenance: ProvenanceView[];
}

/** Cask-detail-style panel for an AssetView, mirroring /collection/:id. */
function OverviewTab({ asset, angels, provenance }: OverviewProps) {
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const vintage = asset.vintage ?? CURRENT_YEAR;
  const ageYears = Math.max(0, CURRENT_YEAR - vintage);
  const volumeLitres = asset.originalVolumeLitres ?? 0;
  const abvPct = asset.fillAbv ?? 0;
  const angelsSharePct = angels?.cumulativePct ?? 0;
  const value = valueGBP(volumeLitres, ageYears);

  const purchasePrice = value / Math.pow(1.07, Math.max(ageYears, 1));
  const annualGrowth =
    (Math.pow(value / Math.max(purchasePrice, 1), 1 / Math.max(ageYears, 1)) - 1) * 100;
  const inflationFactor = Math.pow(1 + UK_INFLATION, ageYears);
  const purchaseInTodayPounds = purchasePrice * inflationFactor;
  const realGain = value - purchaseInTodayPounds;
  const realAnnualReturn =
    (Math.pow(value / Math.max(purchaseInTodayPounds, 1), 1 / Math.max(ageYears, 1)) - 1) * 100;

  const lpa = (volumeLitres * abvPct) / 100;
  const remainingLitres = volumeLitres * (1 - angelsSharePct / 100);

  const distilleryName = asset.distillery?.name;
  const regionName = asset.distillery?.regionName;
  const region = regionName ? REGIONS[regionName] : undefined;
  const distillery = distilleryName ? DISTILLERIES[distilleryName] : undefined;

  return (
    <div className="cask-detail">
      {regionName && <MapBackground region={regionName} />}
      <div className="cask-detail-stage">
        <CaskDetailScene label={asset.title} />
      </div>
      <aside className="cask-detail-panel">
        <h1>{asset.title}</h1>
        <p className="distillery">
          {distilleryName ?? "—"}
          {regionName ? ` · ${regionName}` : ""}
          {region ? `, ${region.country}` : ""}
        </p>
        <p className="big-value">{fmtGBP(value)}</p>
        <p className="growth">+{annualGrowth.toFixed(1)}% / yr since fill</p>

        <h2>Historical Value</h2>
        <ValueOverTimeChart
          yearFilled={vintage}
          ageYears={ageYears}
          currentValue={value}
        />

        <h2>Real Return After Inflation</h2>
        <dl className="cask-stats inflation-stats">
          <dt>Nominal annual return</dt>
          <dd>+{annualGrowth.toFixed(1)}%</dd>
          <dt>Real annual return</dt>
          <dd>+{realAnnualReturn.toFixed(1)}%</dd>
          <dt>Original outlay</dt>
          <dd>{fmtGBP(purchasePrice)}</dd>
          <dt>Outlay in today's £</dt>
          <dd>{fmtGBP(purchaseInTodayPounds)}</dd>
          <dt>Gain above inflation</dt>
          <dd className="gain">{fmtGBP(realGain)}</dd>
        </dl>
        <p className="inflation-note">
          Calculated against UK CPI of {(UK_INFLATION * 100).toFixed(1)}% / yr
          over {ageYears} years.
        </p>

        <h2>Place of Origin</h2>
        {region && regionName ? (
          <div className="origin-block">
            <p className="origin-coords">
              {regionName}, {region.country} ·{" "}
              {region.lat.toFixed(2)}°N, {Math.abs(region.lng).toFixed(2)}°
              {region.lng < 0 ? "W" : "E"}
            </p>
            <p className="origin-description">{region.description}</p>
          </div>
        ) : (
          <p className="origin-description">
            {regionName ?? "Unknown region"} &mdash; provenance details on request.
          </p>
        )}

        <h2>The Distillery</h2>
        {distillery && distilleryName ? (
          <div className="distillery-block">
            <p className="distillery-meta">
              {distilleryName} &middot; est. {distillery.founded} &middot;{" "}
              {distillery.location}
            </p>
            <p className="distillery-paragraph">{distillery.paragraph}</p>
          </div>
        ) : (
          <p className="distillery-paragraph">
            {distilleryName ?? "Distillery"} &mdash; further detail on request.
          </p>
        )}

        <h2>Provenance Log</h2>
        {provenance.length === 0 ? (
          <p className="sample-empty">No provenance events recorded yet.</p>
        ) : (
          <ol className="sample-list">
            {provenance.map((p) => (
              <li key={p.id} className="sample-entry">
                <p className="sample-date">{new Date(p.at).toLocaleString()}</p>
                <p className="sample-notes">{p.summary}</p>
              </li>
            ))}
          </ol>
        )}

        <h2>Angels' Share</h2>
        <div className="angels-share-summary">
          <p className="angels-share-value">
            {angels?.lastRegaugeAt && angels.cumulativePct != null
              ? `${angels.cumulativePct.toFixed(1)}%`
              : "Not yet gauged"}
          </p>
          <p className="angels-share-meta">
            {angels?.lastRegaugeAt
              ? `Last gauged ${new Date(angels.lastRegaugeAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}`
              : "No regauge recorded for this cask yet."}
          </p>
          {!angels?.lastRegaugeAt && (
            orderPlaced ? (
              <p className="order-confirmed">✓ Regauge ordered — operations will schedule it on the next site visit.</p>
            ) : (
              <button
                type="button"
                className="order-gauge-btn"
                onClick={() => setShowOrderModal(true)}
              >
                Order regauge
              </button>
            )
          )}
        </div>

        {showOrderModal && (
          <OrderRegaugeModal
            assetTitle={asset.title}
            onCancel={() => setShowOrderModal(false)}
            onConfirm={() => {
              setOrderPlaced(true);
              setShowOrderModal(false);
            }}
          />
        )}

        <h2>Cask Details</h2>
        <dl className="cask-stats">
          <dt>Distilled</dt>
          <dd>{distillationDate(vintage, asset.id)}</dd>
          <dt>Age</dt>
          <dd>{ageYears} years</dd>
          <dt>Type</dt>
          <dd className="capitalize">{asset.kind}</dd>
          <dt>Storage</dt>
          <dd className="capitalize">{asset.storageType ?? "—"}</dd>
          <dt>Cask size</dt>
          <dd>
            {caskSize(volumeLitres)} &middot; {volumeLitres} L
          </dd>
          <dt>Liquid (original)</dt>
          <dd>{volumeLitres} L</dd>
          <dt>Liquid (current)</dt>
          <dd>{remainingLitres.toFixed(0)} L</dd>
          <dt>ABV</dt>
          <dd>{abvPct.toFixed(1)}%</dd>
          <dt>LPA</dt>
          <dd>{lpa.toFixed(1)} L</dd>
          <dt>Angels' share</dt>
          <dd>{angelsSharePct.toFixed(1)}%</dd>
        </dl>
      </aside>
    </div>
  );
}

/** Original asset-detail layout: warehouse diorama + raw metadata. */
function WarehouseTab({ asset, warehouseAssets, warehouse, provenance, issues, angels }: Props) {
  return (
    <div className="detail-grid">
      <WarehouseLayoutScene
        warehouse={warehouse ?? FALLBACK_WAREHOUSE}
        assets={warehouseAssets}
        selectedId={asset.id}
        cameraMode="orbit"
      />
      <div>
        <h2>{asset.title}</h2>
        <p className="warehouse-location warehouse-location-prominent">
          {warehouse?.name ?? "Warehouse"}
          {asset.storageType && <> · <span className="capitalize">{asset.storageType}</span></>}
          {(asset.rack != null || asset.rowIdx != null || asset.colIdx != null) && (
            <>
              {" · "}
              {asset.rack != null && <>Rack {asset.rack}</>}
              {asset.rowIdx != null && <>{asset.rack != null ? " / " : ""}Row {asset.rowIdx}</>}
              {asset.colIdx != null && <>{(asset.rack != null || asset.rowIdx != null) ? " / " : ""}Col {asset.colIdx}</>}
            </>
          )}
        </p>

        <h3>Provenance</h3>
        <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "0.25rem 1rem" }}>
          {asset.distillery && (
            <>
              <dt>Distillery</dt>
              <dd>
                {asset.distillery.name}
                {asset.distillery.regionName && (
                  <small> — {asset.distillery.regionName}, {asset.distillery.country}</small>
                )}
              </dd>
            </>
          )}
          {asset.vintage !== null && (<><dt>Vintage</dt><dd>{asset.vintage}</dd></>)}
          {asset.fillAbv !== null && (<><dt>Fill ABV</dt><dd>{asset.fillAbv}%</dd></>)}
          {asset.originalVolumeLitres !== null && (
            <><dt>Original volume</dt><dd>{asset.originalVolumeLitres} L</dd></>
          )}
          {asset.customer && (
            <>
              <dt>Customer</dt>
              <dd>
                {asset.customer.displayName}
                {asset.customer.organizationName && (
                  <small> — {asset.customer.organizationName}</small>
                )}
              </dd>
            </>
          )}
        </dl>

        {asset.photoUrl && (
          <img src={asset.photoUrl} alt={asset.title} style={{ width: "100%", borderRadius: 6 }} />
        )}
        {asset.poetry && <blockquote>{asset.poetry}</blockquote>}

        <h3>Angels' share</h3>
        <p>
          {angels?.cumulativePct !== null && angels?.cumulativePct !== undefined
            ? `${angels.cumulativePct}%`
            : "—"}
          {angels?.lastRegaugeAt && (
            <small> (last regauge {new Date(angels.lastRegaugeAt).toLocaleDateString()})</small>
          )}
        </p>

        <h3>Documents</h3>
        {asset.documents.length === 0 ? (
          <p>No documents.</p>
        ) : (
          <ul className="timeline">
            {asset.documents.map((d, i) => (
              <li key={i}>
                <a href={d.url} target="_blank" rel="noreferrer">{d.name}</a>
              </li>
            ))}
          </ul>
        )}

        <h3>Issues</h3>
        {issues.length === 0 ? (
          <p>No flags.</p>
        ) : (
          <ul className="timeline">
            {issues.map((i) => (
              <li key={i.id}>
                <strong>{i.type}</strong> [{i.severity}] — {i.detail}
                <br />
                <small>{new Date(i.raisedAt).toLocaleString()}</small>
              </li>
            ))}
          </ul>
        )}

        <h3>Provenance</h3>
        <ul className="timeline">
          {provenance.map((p) => (
            <li key={p.id}>
              {p.summary}
              <br />
              <small>{new Date(p.at).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Provenance log tab

interface LogProps {
  asset: AssetView;
  operations: OperationView[];
  provenance: ProvenanceView[];
}

interface LogEntry {
  id: string;
  kind: "fill" | "sample" | "regauge" | "disgorge" | "re_rack" | "stack-off" | "stack-on" | "note";
  at: string;
  label: string;
  detail?: string;
}

const OP_LABELS: Record<OperationView["type"], string> = {
  fill: "Filled",
  sample: "Sample drawn",
  regauge: "Regauged",
  disgorge: "Bottled",
  re_rack: "Re-racked",
};

/** Operations that require physically pulling the cask off its stack. */
const NEEDS_STACK_MOVE = new Set<OperationView["type"]>(["sample", "regauge", "disgorge"]);

function readNum(payload: Record<string, unknown>, key: string): number | undefined {
  const v = payload[key];
  return typeof v === "number" ? v : undefined;
}

function readStr(payload: Record<string, unknown>, key: string): string | undefined {
  const v = payload[key];
  return typeof v === "string" ? v : undefined;
}

function summariseOperation(op: OperationView): string | undefined {
  const p = op.payload ?? {};
  switch (op.type) {
    case "fill": {
      const vol = readNum(p, "volume_litres");
      const abv = readNum(p, "abv");
      if (vol != null && abv != null) return `${vol.toFixed(1)} L at ${abv.toFixed(1)}% ABV`;
      if (vol != null) return `${vol.toFixed(1)} L`;
      return undefined;
    }
    case "sample": {
      const vol = readNum(p, "volume_ml") ?? readNum(p, "volume_millilitres");
      return vol != null ? `${vol.toFixed(0)} mL drawn` : undefined;
    }
    case "regauge": {
      const vol = readNum(p, "volume_litres") ?? readNum(p, "remaining_litres");
      const abv = readNum(p, "abv");
      if (vol != null && abv != null) return `${vol.toFixed(1)} L · ${abv.toFixed(1)}% ABV`;
      if (vol != null) return `${vol.toFixed(1)} L remaining`;
      return undefined;
    }
    case "disgorge": {
      const vol = readNum(p, "volume_litres");
      const bottles = readNum(p, "bottles");
      if (bottles != null) return `${bottles.toLocaleString()} bottles drawn`;
      if (vol != null) return `${vol.toFixed(1)} L bottled`;
      return undefined;
    }
    case "re_rack": {
      const from = readStr(p, "from") ?? readStr(p, "previous");
      const to = readStr(p, "to") ?? readStr(p, "destination");
      if (from && to) return `${from} → ${to}`;
      if (to) return `to ${to}`;
      return undefined;
    }
  }
}

function buildLogEntries(operations: OperationView[]): LogEntry[] {
  const out: LogEntry[] = [];
  for (const op of operations) {
    const baseTime = new Date(op.at).getTime();
    if (NEEDS_STACK_MOVE.has(op.type)) {
      out.push({
        id: `op-${op.id}-off`,
        kind: "stack-off",
        at: new Date(baseTime - 60_000).toISOString(),
        label: "Pulled off stack",
        detail:
          op.type === "disgorge"
            ? "for bottling"
            : op.type === "regauge"
              ? "for regauge"
              : "for sampling",
      });
    }
    out.push({
      id: `op-${op.id}`,
      kind: op.type,
      at: op.at,
      label: OP_LABELS[op.type],
      detail: summariseOperation(op),
    });
    if (op.type === "sample" || op.type === "regauge") {
      out.push({
        id: `op-${op.id}-on`,
        kind: "stack-on",
        at: new Date(baseTime + 60_000).toISOString(),
        label: "Returned to stack",
      });
    }
  }
  // Newest first.
  out.sort((a, b) => b.at.localeCompare(a.at));
  return out;
}

function ProvenanceLogTab({ asset, operations, provenance }: LogProps) {
  const entries = buildLogEntries(operations);
  const docs = asset.documents ?? [];
  const distilleryName = asset.distillery?.name;
  const regionName = asset.distillery?.regionName;

  return (
    <div className="cask-detail">
      <div className="cask-detail-stage">
        <CaskDetailScene label={asset.title} />
      </div>
      <aside className="cask-detail-panel">
        <h1>{asset.title}</h1>
        <p className="distillery">
          {distilleryName ?? "—"}
          {regionName ? ` · ${regionName}` : ""}
        </p>

        <h2>Documents</h2>
        {docs.length === 0 ? (
          <p className="sample-empty">No documents on file.</p>
        ) : (
          <div className="document-buttons">
            {docs.map((d, i) => (
              <a
                key={i}
                className="document-btn"
                href={d.url}
                target="_blank"
                rel="noreferrer"
              >
                <span aria-hidden="true">📄</span>
                <span>{d.name}</span>
              </a>
            ))}
          </div>
        )}

        <h2>Operations</h2>
        {entries.length === 0 ? (
          <p className="sample-empty">No operations recorded for this cask yet.</p>
        ) : (
          <ol className="op-timeline">
            {entries.map((e) => (
              <li key={e.id} className={`op-entry op-${e.kind}`}>
                <span className="op-when">
                  {new Date(e.at).toLocaleString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="op-label">{e.label}</span>
                {e.detail && <span className="op-detail">{e.detail}</span>}
              </li>
            ))}
          </ol>
        )}

        {provenance.length > 0 && (
          <>
            <h2>Provenance Notes</h2>
            <ol className="op-timeline">
              {provenance.map((p) => (
                <li key={p.id} className="op-entry op-note">
                  <span className="op-when">
                    {new Date(p.at).toLocaleString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="op-label">Note</span>
                  <span className="op-detail">{p.summary}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Order-regauge confirmation modal

function OrderRegaugeModal({
  assetTitle,
  onCancel,
  onConfirm,
}: {
  assetTitle: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  // Close on Escape for accessibility.
  // (Could also trap focus; minimal here.)
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>Order regauge?</h3>
        <p>
          Schedule a regauge service for <strong>{assetTitle}</strong>. Operations
          will pull it off its stack, take a fresh volume + ABV measurement, and
          return it to the same slot.
        </p>
        <div className="modal-actions">
          <button type="button" className="modal-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="modal-btn primary" onClick={onConfirm}>
            Confirm order
          </button>
        </div>
      </div>
    </div>
  );
}

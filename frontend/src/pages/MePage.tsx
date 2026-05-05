import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { AssetView, Me } from "../api/types";
import { TrophyShelf } from "../components/TrophyShelf";

export function MePage() {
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

  if (error) return <div className="list">Error: {error}</div>;
  if (!me || !assets) return <div className="list">Loading…</div>;
  return (
    <div>
      <TrophyShelf assets={assets} />
    </div>
  );
}

import { REGIONS } from "../data/regions";

interface Props {
  region: string;
}

const MAPBOX_STYLE = "mapbox/satellite-streets-v12";
const SIZE = "1600x900";

/**
 * Mapbox Static Images API as a fixed background. Add a token to
 * frontend/.env.local as VITE_MAPBOX_TOKEN to enable. Without one,
 * renders nothing (cream page bg shows through).
 */
export function MapBackground({ region }: Props) {
  const token = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
  const info = REGIONS[region];
  if (!token || !info) {
    return <div className="map-bg map-bg-fallback" aria-hidden="true" />;
  }
  const url = `https://api.mapbox.com/styles/v1/${MAPBOX_STYLE}/static/${info.lng},${info.lat},${info.zoom},0/${SIZE}@2x?access_token=${token}`;
  return (
    <div
      className="map-bg"
      aria-hidden="true"
      style={{ backgroundImage: `url(${url})` }}
    />
  );
}

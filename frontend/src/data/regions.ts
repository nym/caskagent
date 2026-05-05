export interface RegionInfo {
  lat: number;
  lng: number;
  zoom: number;
  description: string;
  country: string;
}

export const REGIONS: Record<string, RegionInfo> = {
  Speyside: {
    lat: 57.45,
    lng: -3.32,
    zoom: 8,
    country: "Scotland",
    description:
      "The valley of the River Spey, principal seat of Scotch malt whisky. More than half of Scotland's distilleries lie within the watershed; the style is honeyed, fruit-forward, and malt-driven, often refined further in sherry oak.",
  },
  Highland: {
    lat: 57.0,
    lng: -4.5,
    zoom: 7,
    country: "Scotland",
    description:
      "Scotland's largest whisky region, spanning coastal cliffs and inland glens. The breadth of terroir means a corresponding breadth of style — light and floral one valley, robust and lightly peated the next.",
  },
  Islay: {
    lat: 55.78,
    lng: -6.18,
    zoom: 9,
    country: "Scotland",
    description:
      "An Inner Hebridean island whose peat-rich water and salt-laced air give Islay whiskies their characteristic smoke and brine. Few square miles of land have left such a deep mark on global palate.",
  },
  Island: {
    lat: 57.4,
    lng: -5.6,
    zoom: 7,
    country: "Scotland",
    description:
      "The Inner and Outer Hebrides, plus Orkney to the north — maritime whiskies marked by peat, salt, and the imprint of weather. Each island distillery wears its geography on its sleeve.",
  },
  Campbeltown: {
    lat: 55.43,
    lng: -5.6,
    zoom: 9,
    country: "Scotland",
    description:
      "A historic port on the Kintyre peninsula, briefly the whisky capital of the world. Casks here often show oily texture, brine, and a touch of smoke — a style preserved by the few stills that remain.",
  },
  Jamaica: {
    lat: 18.1,
    lng: -77.3,
    zoom: 8,
    country: "Jamaica",
    description:
      "Born of high-ester pot stills and a tropical climate that drives angels' share fast and high. Funky, rich, and unmistakable; estates such as Hampden and Worthy Park trade on intensity.",
  },
  Barbados: {
    lat: 13.2,
    lng: -59.55,
    zoom: 11,
    country: "Barbados",
    description:
      "The cradle of rum, where pot and column blends produce balanced, almost claret-like spirit. Foursquare and Mount Gay are standard-bearers for elegance and integrity in cane.",
  },
  Trinidad: {
    lat: 10.6,
    lng: -61.27,
    zoom: 9,
    country: "Trinidad & Tobago",
    description:
      "Heavy tropical maturation. Caroni's silent stills produced rums of legendary depth marked by petroleum-tinged power; what remains in cask is increasingly rare and prized.",
  },
  Guyana: {
    lat: 6.8,
    lng: -58.18,
    zoom: 8,
    country: "Guyana",
    description:
      "Demerara — the river region — preserves wooden stills (Port Mourant double, the Versailles still) producing rich, dark, molasses-thick rums that mature in the equatorial heat at remarkable pace.",
  },
};

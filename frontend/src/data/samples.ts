export interface Sample {
  date: string; // ISO yyyy-mm-dd
  notes: string;
}

const NOTES_BY_REGION: Record<string, string[]> = {
  Speyside: [
    "Honeyed orchard fruit; baking spice and a wisp of sherry oak. Long, gentle finish.",
    "Beeswax, dried apricot and toasted almond; oak well integrated and bright on the palate.",
    "Christmas cake, orange peel and clove; rich but composed.",
    "Malted biscuit, manuka honey and stewed pear; soft tannin and a clean cereal close.",
  ],
  Highland: [
    "Heather honey and red apple; a salt note on the close hints at coastal influence.",
    "Toasted barley and dark fruit; firm tannin balanced by warm caramel.",
    "Vanilla, soft peat smoke and stewed plums; lingering, drying finish.",
    "Wild herbs, dark chocolate and orange marmalade; rounded oak.",
  ],
  Islay: [
    "Maritime smoke, brine and iodine; long, mineral finish.",
    "Bonfire ash and lemon oil; phenolic but elegant. Salted dark chocolate on the close.",
    "Tar, kippers and seaweed; sweet barley underneath holds it together.",
    "Smouldering peat, chargrilled lemon and oyster shell; intensely coastal.",
  ],
  Island: [
    "Sea spray, white pepper and honey; smoke is present but restrained.",
    "Heather, vanilla and a coil of peat smoke; saline finish.",
    "Brine, beach pebbles and dark honey; gentle smoke throughout.",
  ],
  Campbeltown: [
    "Oily texture, brine and a touch of smoke; classic dunnage character throughout.",
    "Fruit gum, hessian and cured meat; long, savoury finish.",
    "Wax polish, sea-salt caramel and a wisp of bonfire; complex and slow.",
  ],
  Jamaica: [
    "High esters — overripe banana, glue and tropical fruit; long, funky finish.",
    "Pineapple, varnish and molasses; powerful, unmistakably Jamaican.",
    "Acetone top notes giving way to mango, clove and burnt sugar.",
  ],
  Barbados: [
    "Toffee, banana bread and oak spice; balanced and refined.",
    "Honeyed cane, almond and dried fruit; long, almost claret-like finish.",
    "Coconut, vanilla and brown sugar; restrained and elegant.",
  ],
  Trinidad: [
    "Petrol, dark chocolate and coffee; muscular and slow-developing.",
    "Tarry, oily and rich; deep old-bottle character throughout.",
    "Diesel, leather and prune; the silent stills' fingerprint.",
  ],
  Guyana: [
    "Demerara molasses, leather and spice; deeply rich, dark fruits throughout.",
    "Dark sugar, prune and tobacco; the wooden stills shine through.",
    "Treacle, walnut and aniseed; powerful and rounded by tropical maturation.",
  ],
};

function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}

interface CaskInput {
  id: number;
  region: string;
  year_filled: number;
  age_years: number;
}

/**
 * Deterministically derive a sample history for a cask. Casks under 8 years
 * old return no samples; older casks gain a sample at year ~5 of maturation
 * and roughly every 7 years thereafter.
 */
export function samplesForCask(cask: CaskInput): Sample[] {
  if (cask.age_years < 8) return [];
  const pool = NOTES_BY_REGION[cask.region] ?? NOTES_BY_REGION.Highland;
  const samples: Sample[] = [];
  let year = cask.year_filled + 5;
  let i = 0;
  while (year <= cask.year_filled + cask.age_years) {
    const month = ((cask.id * 7 + i * 11) % 12) + 1;
    const day = ((cask.id * 13 + i * 5) % 27) + 1;
    samples.push({
      date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      notes: pick(pool, cask.id + i * 3),
    });
    year += 7;
    i++;
  }
  return samples;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function fmtSampleDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
}

export function fmtSampleDateShort(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

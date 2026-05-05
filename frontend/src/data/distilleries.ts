export interface DistilleryInfo {
  founded: number;
  location: string;
  paragraph: string;
}

export const DISTILLERIES: Record<string, DistilleryInfo> = {
  Macallan: {
    founded: 1824,
    location: "Craigellachie, Speyside",
    paragraph:
      "Founded in 1824 on a plateau above the River Spey, Macallan is the byword for sherry-cask whisky. The distillery contracts directly with bodegas in Jerez to season custom oak casks for years before they ever see spirit, and pays for that obsession in the secondary market — a six-figure auction result for an old Macallan barely makes the news any more. Famously small stills produce a heavy, viscous spirit that takes oak with grace.",
  },
  Lagavulin: {
    founded: 1816,
    location: "Port Ellen, Islay",
    paragraph:
      "Lagavulin sits in a sheltered bay on Islay's south coast, a stone's throw from Ardbeg and Laphroaig. Distilled slowly — among the longest fermentation and distillation runs on the island — it produces a deep, rich peat smoke that mellows with time. The 16-year-old has been a benchmark of single malt since the 1980s, when its release in the original Classic Malts series introduced peated whisky to a generation.",
  },
  "Highland Park": {
    founded: 1798,
    location: "Kirkwall, Orkney",
    paragraph:
      "Britain's northernmost distillery, perched on a hill above Kirkwall, Highland Park is one of only a handful of distilleries still floor-malting a portion of its own barley — and uniquely uses heather-rich Orkney peat in the kiln, giving the smoke a softer, almost floral edge. Sherry oak maturation lends warmth; the maritime climate adds salinity. The result is among Scotch whisky's most balanced and elegant smoked malts.",
  },
  Talisker: {
    founded: 1830,
    location: "Carbost, Isle of Skye",
    paragraph:
      "The only distillery on Skye, Talisker stands beside Loch Harport in the shadow of the Cuillins. Its spirit is famously peppery — a note that comes from the swan-necked stills with their distinctive lyne arm purifiers, which return some of the heavier spirit for redistillation. RLS called it \"the king o' drinks\" in 1880; the modern incarnation continues to deliver maritime smoke, brine, and that signature warming pepper.",
  },
  Glenfiddich: {
    founded: 1887,
    location: "Dufftown, Speyside",
    paragraph:
      "Built by William Grant and his children with their own hands, Glenfiddich pioneered the modern single malt category in 1963 by bottling its 8-year-old as a stand-alone product when most distilleries still sold their whisky to blenders. Still family-owned, it is now the world's best-selling single malt — fragrant, pear-driven, and made in unusually small stills that the family has copied exactly through every expansion.",
  },
  Bowmore: {
    founded: 1779,
    location: "Bowmore, Islay",
    paragraph:
      "Islay's oldest licensed distillery and one of only a handful in Scotland still operating a working malting floor. The No. 1 Vaults, partly below sea level, is among the most evocative warehouses in whisky — the tide visibly seeping through stonework, and the casks visibly seasoning to it. Bowmore's style sits between the heavily-peated south-shore distilleries and the lighter northern ones, with tropical fruit notes that emerge with age.",
  },
  Springbank: {
    founded: 1828,
    location: "Campbeltown",
    paragraph:
      "The last distillery in Scotland that produces every drop of its whisky on-site — from floor-malting through bottling — Springbank is also one of only three operating distilleries in what was once the whisky capital of the world. Three different malt styles are produced (Springbank, Longrow, Hazelburn) using different peating levels and distillation regimes; the result is a cult following willing to queue overnight for new releases.",
  },
  Ardbeg: {
    founded: 1815,
    location: "Port Ellen, Islay",
    paragraph:
      "The southernmost of Islay's south-shore peat heavyweights and a fixture of the island's smoky reputation. Ardbeg's spirit still has an unusual purifier on the lyne arm of its wash still that creates a more delicate, oily distillate than its peat would suggest — letting tar and bonfire smoke share space with citrus and saline. Mothballed twice in the 20th century; revived by Glenmorangie in 1997 and now flourishing.",
  },
  Glenlivet: {
    founded: 1824,
    location: "Glenlivet, Speyside",
    paragraph:
      "The first distillery to take out a licence under the 1823 Excise Act, transforming itself overnight from smuggler to legal pioneer. \"The Glenlivet\" became such a byword for quality that other distilleries appended the name to their own; the original took the matter to court in 1880. Still produces an elegant, fruit-forward malt that is the world's second-best-selling single malt.",
  },
  Dalmore: {
    founded: 1839,
    location: "Alness, Easter Ross",
    paragraph:
      "Set on the shore of the Cromarty Firth, the Dalmore is unusual in operating stills of two different sizes paired together — the smaller wash still feeding two larger spirit stills, with water-jacketed cooling on some. Owned for over a century by the Mackenzie family (who emblazoned their stag emblem on every bottle), Dalmore is famed for its sherry-cask programme and for some of the most expensive single malts ever sold.",
  },
  "Caol Ila": {
    founded: 1846,
    location: "Port Askaig, Islay",
    paragraph:
      "Built into the cliff above the Sound of Islay with a stillhouse that frames a postcard view of the Paps of Jura, Caol Ila is the largest distillery on the island and the workhorse for several blenders — much of its peated spirit goes to Johnnie Walker. Lighter and more medicinal than its south-shore cousins, with a clean lemon-zest character that has made its independent bottlings a fixture of specialist whisky bars.",
  },
  "Glen Grant": {
    founded: 1840,
    location: "Rothes, Speyside",
    paragraph:
      "Tall, slender stills and unique purifiers give Glen Grant one of the lightest, fruitiest spirits in Speyside — apples and pears at every age. Major Grant, the Victorian owner, planted a celebrated garden in the glen behind the distillery and filled it with rare plants brought back from his travels. Hugely popular in Italy, where it is the best-selling single malt; quietly excellent everywhere else.",
  },
  Mortlach: {
    founded: 1823,
    location: "Dufftown, Speyside",
    paragraph:
      "The original Dufftown distillery, and one of the most idiosyncratic stillhouses in Scotland: six stills of different shapes and sizes, run on a partial 2.81-times distillation regime that has resisted simplification for over a century. The result is a heavy, meaty, sulphury spirit known to the trade as \"the Beast of Dufftown\" — long a stalwart of blenders, now finally bottled as a single malt in its own right.",
  },
  Clynelish: {
    founded: 1968,
    location: "Brora, Sutherland",
    paragraph:
      "The modern Clynelish was built next to the original, which was renamed Brora and shut in 1983 — though Brora has since been reopened. Clynelish's signature is a waxy, oily texture that comes from intentionally not cleaning the spirit-still feints receivers, building up a coating that adds character over years. A blender's secret — much of it goes into Johnnie Walker Gold — and a connoisseur's favourite when bottled solo.",
  },
  Bunnahabhain: {
    founded: 1881,
    location: "Port Askaig, Islay",
    paragraph:
      "The northern outlier of Islay's distilleries, Bunnahabhain (\"mouth of the river\") is mostly unpeated — the exception that proves the rule of Islay smoke. Its remote position above a rocky shore on the Sound of Islay gives it a maritime character without the heavy peat. The 12-year-old is a nutty, sea-salt malt; the heavily-peated Toiteach line satisfies those who insist on smoke from the island.",
  },
  Glenfarclas: {
    founded: 1836,
    location: "Ballindalloch, Speyside",
    paragraph:
      "Family-owned by the Grants of Glenfarclas for six generations — among the last of the truly independent Speyside distilleries. Direct-fired stills (rare in modern Scotland) and a long-standing relationship with Spanish bodegas for sherry oak give Glenfarclas a thick, rich, dried-fruit character. The Family Cask series releases a single year from each vintage going back decades.",
  },
  GlenAllachie: {
    founded: 1967,
    location: "Aberlour, Speyside",
    paragraph:
      "A relatively young distillery that spent most of its life as a blending workhorse, GlenAllachie was bought in 2017 by industry veteran Billy Walker (formerly of GlenDronach) and a small team. Walker began bottling the existing stock as single malt and applying his cask-finishing playbook; the distillery has rocketed from anonymity to a fixture of new-release lists in just a few years.",
  },
  Tomatin: {
    founded: 1897,
    location: "Tomatin, Highland",
    paragraph:
      "High in the Monadhliath mountains south of Inverness, Tomatin sits at over 1,000 feet of elevation — the cool climate slows maturation and develops a soft, fruity spirit. Once the largest distillery in Scotland by capacity (23 stills) before contractions in the 1980s; today owned by a Japanese consortium that has invested in the single-malt programme.",
  },
  "Old Pulteney": {
    founded: 1826,
    location: "Wick, Caithness",
    paragraph:
      "The \"Maritime Malt\" — built in what was once Europe's busiest herring port. Pulteney's stills are unusual in having flat tops (they were too tall for the original stillhouse and had to be sawn off) and one boil ball, giving heavier reflux and a salty, characterful spirit. The closeness of the warehouses to the North Sea is audible from inside, and tasteable in the glass.",
  },
  Aberlour: {
    founded: 1879,
    location: "Aberlour, Speyside",
    paragraph:
      "Sat where the Lour burn meets the Spey, Aberlour produces a classic sherry-influenced Speyside with a notably high proportion of first-fill oloroso casks. The cask-strength A'bunadh series — bottled directly from sherry butts at natural strength, batch by batch — has a devoted following. Quietly one of the largest-selling single malts in the world, with strong brand pull in France in particular.",
  },
  Glendronach: {
    founded: 1826,
    location: "Forgue, Highland (Speyside-adjacent)",
    paragraph:
      "An old farm distillery on the eastern edge of Speyside, GlenDronach runs almost exclusively in ex-sherry casks — and ages them in dunnage warehouses with earth floors that retain humidity beautifully. The deep cherry-and-dark-chocolate house style was a closely-held secret in the blender's vaults until the 2000s; now widely celebrated, with vintage releases that command premium prices.",
  },
  Tobermory: {
    founded: 1798,
    location: "Tobermory, Isle of Mull",
    paragraph:
      "The only distillery on the Isle of Mull, in the colourful little harbour town that gives it its name. Tobermory produces both an unpeated malt (Tobermory) and a heavily-peated one (Ledaig) on the same stills, swapping production seasonally. The remoteness slows maturation; the maritime air leaves its mark on every cask.",
  },
  Edradour: {
    founded: 1825,
    location: "Pitlochry, Highland",
    paragraph:
      "For decades Scotland's smallest legal distillery — two tiny stills producing a weekly output that other distilleries make in a morning. Operated by hand, with original Victorian equipment still in use. Its Ballechin line, peated and made in the same tiny stills, is a regular cult release; the standard Edradour is a creamy, sherry-led farmhouse malt.",
  },
  Kilkerran: {
    founded: 2004,
    location: "Campbeltown",
    paragraph:
      "Made at the Glengyle distillery, mothballed for nearly a century and reopened in 2004 by the Mitchell family of Springbank in part to keep Campbeltown's status as a recognised whisky region. Kilkerran is a more accessible cousin to Springbank — slightly lighter, lightly peated — and has earned a fierce reputation for value among connoisseurs.",
  },
  "Appleton Estate": {
    founded: 1749,
    location: "Nassau Valley, Jamaica",
    paragraph:
      "Jamaica's longest continuously-operating sugar estate, Appleton has been distilling rum from molasses since at least the mid-18th century. Master Blender Joy Spence — the first woman in any spirit category to hold the title — has run the blending programme since 1997, and her 21-year-old has set the bar for tropical-aged Caribbean rum.",
  },
  Foursquare: {
    founded: 1996,
    location: "St Philip, Barbados",
    paragraph:
      "A young distillery, but built on an estate with rum-making roots stretching back to the 17th century. Master Distiller Richard Seale has become one of rum's most articulate advocates for unsweetened, additive-free aging; the Exceptional Cask Selection series of single-blended rums has won every prize the spirit world hands out, often more than once.",
  },
  Plantation: {
    founded: 2000,
    location: "Cognac, France (Trinidad sourcing)",
    paragraph:
      "Maison Ferrand's negociant rum house, sourcing aged stock from distilleries across the Caribbean and finishing the casks in French cognac cellars. Plantation has been instrumental in raising the profile of long-aged Trinidadian rum from the silent Caroni stills, repackaged for a connoisseur audience. The name is being phased out — for obvious reasons — in favour of \"Planteray.\"",
  },
  "Mount Gay": {
    founded: 1703,
    location: "St Lucy, Barbados",
    paragraph:
      "The world's oldest commercial rum brand, with a deed of sale from 1703 still on file naming the estate. Mount Gay's signature character comes from a coral-stone-filtered water source and a traditional copper pot/column blend. The XO and 1703 expressions are perennial mainstays of the back bar; older single-cask releases are increasingly collectable.",
  },
  "El Dorado": {
    founded: 1670,
    location: "Demerara, Guyana",
    paragraph:
      "Demerara Distillers Limited operates the last working wooden stills in commercial use anywhere in the world — the Port Mourant double pot, the Versailles single, the Enmore wooden coffey. Each produces a recognisably different spirit, and DDL has consolidated the legacy of nearly every shuttered Demerara distillery into one site. The El Dorado branded line is the polished commercial face; the unblended marques are a connoisseur's deep dive.",
  },
  "Worthy Park": {
    founded: 1670,
    location: "Lluidas Vale, Jamaica",
    paragraph:
      "A 17th-century estate that had its own distillery for centuries, then closed it in 1962, then rebuilt from scratch in 2005 — fully traditional, double-retort pot stills, no column. Worthy Park has rapidly become one of the most respected Jamaican rum producers, with a knack for pure, high-ester pot rums that need only a tropical climate and a few years to bloom.",
  },
  "Hampden Estate": {
    founded: 1753,
    location: "Trelawny, Jamaica",
    paragraph:
      "The classic high-ester Jamaican distillery, with marks (DOK, C<>H, OWH, LROK) that have been used by blenders for generations and have only recently been bottled under the estate's own name. Hampden's open-air dunder pits and wild-yeast fermentations push esters into the four-figure range; the resulting rum is some of the most pungent, characterful spirit made anywhere.",
  },
  Caroni: {
    founded: 1918,
    location: "Caroni, Trinidad",
    paragraph:
      "The legendary Trinidadian distillery, closed in 2002 when the Caroni sugar industry collapsed. The remaining stocks were quietly bought up — most notably by Velier — and have become some of the most sought-after rums in the world. The diesel-and-tar tropical style is irreplaceable; every bottle from a closed distillery is, by definition, a finite resource, and the Caroni vault is gradually emptying.",
  },
};

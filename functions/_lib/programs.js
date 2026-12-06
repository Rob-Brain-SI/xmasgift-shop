// Shop grouping for /go/<slug> and static affiliate program status.
export function shopOf(slug) {
  const s = String(slug || "");
  const rules = [
    ["home-inn-candle", (x) => x === "home-inn-candle" || x === "homeinn" || x.startsWith("homeinn-")],
    ["apiary-gear", (x) => x === "apiary-gear" || x.startsWith("apiary-")],
    ["herbworld", (x) => x === "herbworld" || x.startsWith("herbworld-") || x.startsWith("herb-")],
    ["zazzle", (x) => x === "zazzle" || x.startsWith("zazzle-")],
    ["enjoy-the-wood", (x) => x === "enjoy-the-wood" || x.startsWith("enjoy-the-wood-")],
    ["usa-heritage-craft", (x) => x === "usa-heritage-craft" || x.startsWith("usa-heritage-craft-") || x.startsWith("uhc-")],
    ["hund-haus", (x) => x === "hund-haus" || x.startsWith("hund-haus-") || x.startsWith("hundhaus-")],
    ["found-my-animal", (x) => x === "found-my-animal" || x.startsWith("found-my-animal-") || x.startsWith("fma-")],
    ["infancie", (x) => x === "infancie" || x.startsWith("infancie-")],
    ["ecodunia", (x) => x === "ecodunia" || x.startsWith("ecodunia-")],
    ["wild-one", (x) => x === "wild-one" || x.startsWith("wild-one-")],
    ["nomad", (x) => x === "nomad" || x.startsWith("nomad-")],
    ["viator", (x) => x === "viator" || x.startsWith("viator-")],
    ["sharperimage", (x) => x === "sharperimage" || x.startsWith("sharperimage-")],
    ["sillbird", (x) => x === "sillbird" || x.startsWith("sillbird-")],
  ];
  for (const [id, test] of rules) {
    if (test(s)) return id;
  }
  return s;
}

export const PROGRAM_STATUS = [
  {
    id: "home-inn-candle",
    name: "Home Inn Candle",
    network: "UpPromote",
    status: "live",
    detail: "Live, 20% commission, 10-day cookie (since Dec 5, 2026). 4 candle gifts plus a shop link online.",
  },
  {
    id: "apiary-gear",
    name: "Apiary Gear",
    network: "GoAffPro",
    status: "live",
    detail: "Live via GoAffPro, 10% (ref=DANIELSCHINDLER carried by the links). 3 products plus a shop link online.",
  },
  {
    id: "herbworld",
    name: "Herb World",
    network: "UpPromote",
    status: "live",
    detail: "Live. 61 products with an affiliate link online (watches, glasses, perfume, bags, bracelets, and others).",
  },
  {
    id: "zazzle",
    name: "Zazzle",
    network: "Zazzle Cross Promotion",
    status: "live",
    detail: "Live, 15% commission. 66 products plus a shop link online.",
  },
  {
    id: "enjoy-the-wood",
    name: "Enjoy The Wood",
    network: "UpPromote",
    status: "applied",
    detail: "Application sent, waiting for approval. No affiliate link yet.",
  },
  {
    id: "usa-heritage-craft",
    name: "USA Heritage Craft",
    network: "UpPromote",
    status: "live",
    detail: "Live, 13% commission in the program description (the detail modal lists 10% at tier 1), 30-day cookie. 12 products plus a shop link online (leather bags and leather care).",
  },
  {
    id: "hund-haus",
    name: "HÜND HAUS",
    network: "UpPromote",
    status: "live",
    detail: "Live, 20% commission (since Nov 21, 2026). 14 products with an affiliate link online (collars, leashes, harnesses, toys).",
  },
  {
    id: "found-my-animal",
    name: "Found My Animal",
    network: "UpPromote",
    status: "live",
    detail: "Live, 20% commission, 30-day cookie (since Nov 21, 2026). 12 products with an affiliate link online (leashes, collars, harnesses, pajamas, toys, gift card).",
  },
  {
    id: "infancie",
    name: "INFANCIE",
    network: "GoAffPro",
    status: "live",
    detail: "Live, 30% commission (since Nov 21, 2026). 15 products with an affiliate link online (gift sets, blankets, towels, nursing and car-seat covers, socks, fitted sheets).",
  },
  {
    id: "viator",
    name: "Viator",
    network: "Viator",
    status: "live",
    detail: "Live, 8% commission (partner ID P00331868). 15 US experiences plus a USA landing page, gift card, and experience entry point with an affiliate link online.",
  },
  {
    id: "sharperimage",
    name: "Sharper Image",
    network: "Rakuten",
    status: "live",
    detail: "Live via Rakuten (MID 815), 2% last-click. 15 in-stock products plus a shop link online (wellness, tech, cozy gifts). List prices as of Nov 23, 2026; no coupon codes published.",
  },
  {
    id: "ecodunia",
    name: "EcoDunia",
    network: "ShopMy",
    status: "applied",
    detail: "Application sent. Approval is usually 3–5 business days, according to the shop.",
  },
  {
    id: "wild-one",
    name: "Wild One",
    network: "Social Snowball",
    status: "live",
    detail: "Live, 10% commission. 30 products online. Buyers get 15% off through our link.",
  },
  {
    id: "nomad",
    name: "Nomad",
    network: "Shopify Collabs",
    status: "blocked",
    detail: "Blocked at the Shopify login. Access or a handoff is still missing.",
  },
  {
    id: "impact",
    name: "Impact",
    network: "Impact",
    status: "account",
    detail: "Account exists, not active. No live partnerships on the site.",
  },
  {
    id: "awin",
    name: "Awin",
    network: "Awin",
    status: "account",
    detail: "Account exists, not active. No live partnerships on the site.",
  },
  {
    id: "cj",
    name: "CJ",
    network: "CJ",
    status: "account",
    detail: "Account exists, not active. No live partnerships on the site.",
  },
  {
    id: "rakuten",
    name: "Rakuten",
    network: "Rakuten",
    status: "account",
    detail: "Account exists, not active. Onboarding is still open.",
  },
  {
    id: "partnerize",
    name: "Partnerize",
    network: "Partnerize",
    status: "account",
    detail: "Account exists, not active. No live partnerships on the site.",
  },
  {
    id: "sillbird",
    name: "Sillbird",
    network: "GoAffPro",
    status: "live",
    detail: "Live via GoAffPro (ref=DANIELSCHINDLER carried by the links). 4 products with an affiliate link online (STEM solar and building robot kits).",
  },
];

export const STATUS_LABELS = {
  live: "Live",
  applied: "Applied",
  blocked: "Blocked",
  account: "Account exists, not active",
};

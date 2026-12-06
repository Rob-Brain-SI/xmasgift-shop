p='/workspace/audit-2026-11-28/functions/mcp.js'; s=open(p).read()
def R(x,y):
    global s
    assert s.count(x)==1, ('count',s.count(x),x[:90])
    s=s.replace(x,y)
R('import { dayInNewYork } from "./_lib/util.js";\n','import { dayInNewYork } from "./_lib/util.js";\nimport { SEE_PRICE_GIFTS } from "./_data/see-price-gifts.js";\n')
R("function recommend(catalog, args) {","let seePricePool = null;\nfunction recommend(catalog, args) {\n  if (!seePricePool) seePricePool = SEE_PRICE_GIFTS.map((g) => prepGift({ ...g }));")
# weak category hit: show it, but add little to the score
R("        h = weakCat ? 4 : 6; via = g.category + \" category\";\n      }",
  "        h = weakCat ? 4 : 6; via = g.category + \" category\";\n        if (weakCat) { x_hit[i.label] = 1; hits.push(i.label + \" (\" + via + \")\"); s += 1; continue; }\n      }")
R("  const seePrice = !interests.length ? [] : catalog\n    .filter((g) => !Number.isFinite(g._price) && !exclude.has(g.id) && fitsPerson(g))",
  "  const seenIds = new Set(catalog.map((g) => g.id));\n  const seePrice = !interests.length ? [] : catalog.concat(seePricePool.filter((g) => !seenIds.has(g.id)))\n    .filter((g) => !Number.isFinite(g._price) && !exclude.has(g.id) && fitsPerson(g) && (wantsTrip || String(g.category || \"\").toLowerCase() !== \"experiences\"))")
R("      if (isTrip && !wantsTrip && (!Number.isFinite(g._price) || g._price > 100)) s -= 8;","      if (isTrip && !wantsTrip && (!Number.isFinite(g._price) || g._price > 100)) s -= 20;")
R("      if (pass === 2 && interests.length && !(x.interestHits > 0 || x.s >= 6)) continue;","      if (pass === 2 && interests.length && !(x.interestHits > 0 && x.s > 0)) continue;")
open(p,'w').write(s); print('ok')

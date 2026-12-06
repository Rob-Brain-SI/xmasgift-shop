p='/workspace/audit-2026-11-28/functions/mcp.js'; full=open(p).read()
a=full.index('function recommend(catalog, args) {'); b=full.index('// ---------- details / price ----------')
s=full[a:b]
def R(x,y):
    global s
    assert s.count(x)==1, ('count',s.count(x),x[:90])
    s=s.replace(x,y)
R("const fitsPerson = (g) => (wantsPets || !isPetItem(g)) && (!isAdult || !isChildItem(g)) && (wantsBaby || !isBabyItem(g)) && (!kidProfile || !isAdultOnly(g)) && (!teenProfile || !isTeenUnsafe(g));",
  "// v1.6.2: child profiles only get items listed for kids/families or in kid categories.\n  const fitsPerson = (g) => (wantsPets || !isPetItem(g)) && (!isAdult || !isChildItem(g)) && (wantsBaby || !isBabyItem(g)) && (!kidProfile || (isKidFriendly(g) && !isAdultOnly(g))) && (!teenProfile || !isTeenUnsafe(g));\n  const wantsTrip = /\\b(trip|travel|tours?|vacation|visit)\\b/i.test(description);")
R("  const scored = pool.map((g) => {\n    let s = 0;","  const CAMP_COOK_RE = /(kettle|cook|pizza|peel|grill|stove|campfire|skillet|griddle|fire ?pit)/i;\n  const scoreOne = (g) => {\n    let s = 0;")
R("      else if ((INTEREST_CATEGORIES[i.label] || []).includes(cat)) { h = 6; via = g.category + \" category\"; }",
  "      else if (i.label === \"cooking\" && cat === \"outdoor\" && CAMP_COOK_RE.test(nameWhy)) { h = 6; via = \"outdoor cooking gear\"; }\n      else if ((INTEREST_CATEGORIES[i.label] || []).includes(cat)) {\n        // v1.6.2: a bare Kitchen/Gourmet category is not a strong 'loves cooking' match (e.g. instant coffee, beef sticks).\n        const weakCat = (i.label === \"cooking\" || i.label === \"food\") && !i.re.test(nameWhy);\n        h = weakCat ? 4 : 6; via = g.category + \" category\";\n      }")
R("    if (kidProfile && s > 0) {\n      if (g._rec.some((r) => KID_REC.includes(r))) { s += 3; why.push(\"made for kids and families\"); }\n      if ([\"experiences\", \"outdoor\", \"screen-free\", \"learning\", \"kids\", \"games\"].includes(cat)) s += 2;\n    }",
  "    if (kidProfile && s > 0) {\n      if (g._rec.some((r) => KID_REC.includes(r))) { s += 3; why.push(\"made for kids and families\"); }\n      if ([\"outdoor\", \"screen-free\", \"learning\", \"kids\", \"games\"].includes(cat)) s += 2;\n      // v1.6.2: down-rank expensive trips and items written for teens or couples.\n      const isTrip = cat === \"experiences\" || /^viator$/i.test(String(g.brand || \"\"));\n      if (isTrip && !wantsTrip && (!Number.isFinite(g._price) || g._price > 100)) s -= 8;\n      if (/\\b(teens?|couples?|date night|romantic)\\b/i.test(nameWhy)) s -= 6;\n      if (maxP == null && Number.isFinite(g._price) && g._price > 100) s -= 3;\n    }")
R("    return { s, g, why, interestHits: hits.length, dist, byInterest: x_hit };\n  });\n  scored.sort(",
  "    return { s, g, why, interestHits: hits.length, dist: Number.isFinite(dist) ? dist : 9, byInterest: x_hit };\n  };\n  const scored = pool.map(scoreOne);\n  // v1.6.2: unpriced items that clearly match an interest (e.g. 'Vintage film cameras on eBay') come back as labelled see-price alternatives.\n  const seePrice = !interests.length ? [] : catalog\n    .filter((g) => !Number.isFinite(g._price) && !exclude.has(g.id) && fitsPerson(g))\n    .map(scoreOne)\n    .filter((x) => Object.values(x.byInterest).some((h) => h >= 6))\n    .sort((a, b) => b.s - a.s)\n    .slice(0, 3)\n    .map(({ g, why }) => ({ id: g.id, name: g.name, brand: g.brand, category: g.category, price_usd: null, price_display: \"see price\", note: \"No recorded price, so not checked against the budget. See the live price on the shop before you buy.\", matched: why, page_url: g.page_url || undefined, affiliate_url: g.affiliate_url, is_affiliate: Boolean(g.is_affiliate) }));\n  scored.sort(")
R("suggestion_code: \"NO_INTEREST_MATCH\", alternatives: alt, applied }), suggested_categories: categoriesHint() } };",
  "suggestion_code: \"NO_INTEREST_MATCH\", alternatives: alt, applied }), see_price_alternatives: seePrice.length ? seePrice : undefined, suggested_categories: categoriesHint() } };")
R("      if (pass === 2 && interests.length && x.s <= 0) continue;",
  "      // v1.6.2: never pad with recipient-only filler when interests were given.\n      if (pass === 2 && interests.length && !(x.interestHits > 0 || x.s >= 6)) continue;")
R("  if (picks.length < 3 && interests.length) relaxedNotes.push(",
  "  if (seePrice.length) relaxedNotes.push(\"Also matching the interests, but without a recorded price (not checked against the budget): \" + seePrice.map((x) => x.name).join(\"; \") + \". See see_price_alternatives.\");\n  if (picks.length < 3 && interests.length) relaxedNotes.push(")
R("      relaxed: relaxedNotes.length ? relaxedNotes : undefined,\n      how_picked:",
  "      relaxed: relaxedNotes.length ? relaxedNotes : undefined,\n      see_price_alternatives: seePrice.length ? seePrice : undefined,\n      how_picked:")
full=full[:a]+s+full[b:]
assert full.count('const SERVER_VERSION = "1.6.1";')==1
full=full.replace('const SERVER_VERSION = "1.6.1";','const SERVER_VERSION = "1.6.2";')
full=full.replace("/* xmasgift.shop MCP v1.6.1 (26 Nov 2026):","/* xmasgift.shop MCP v1.6.2 (28 Nov 2026): recommend_gifts_for_person no longer pads with recipient-only filler when interests are given (short labelled list or NO_INTEREST_MATCH instead); a bare Kitchen/Gourmet category is a weak cooking match while outdoor cooking gear counts; unpriced interest matches come back as labelled see_price_alternatives; child profiles only get kid-friendly items, with expensive trips and teen/couple items down-ranked. Previously v1.6.1 (26 Nov 2026):",1)
open(p,'w').write(full); print('patched')

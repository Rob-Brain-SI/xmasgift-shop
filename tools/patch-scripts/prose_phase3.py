import re,json,glob,os
ROOT='/workspace/audit-2026-11-28'; os.chdir(ROOT)
slugs=json.load(open('/tmp/rm_slugs.json'))
R=[ # (old,new) applied to guides html + md (plain text, also appears inside JSON-LD)
("The coziest Christmas gifts: weighted blankets, cashmere sweaters, slippers, sunrise alarms and keepsake photo books. Warmth you can wrap.","The coziest Christmas gifts: heated throws, fleece blankets, cashmere sweaters, sunrise alarms and keepsake photo books. Warmth you can wrap."),
("from a hand-knit weighted blanket to the softest socks around.","from heated throws and fleece blankets to the softest sweaters around."),
("screen-free audio players, soft toys, STEM kits, keepsake blankets and more.","soft toys, STEM kits, keepsake blankets, photo puzzles and more."),
("pizza ovens, hybrid pans, Damascus knives, Wagyu steaks and chili crisp, chosen","pizza ovens, hybrid pans, Damascus knives and Wagyu steaks, chosen"),
("STEM crates, Harry Potter audiobooks on a Yoto, wooden maps, snack boxes from around the world, a cozy weighted blanket and a backpack tracker.","STEM crates, wooden maps, Harry Potter bookends, a card game, PC games and a backpack tracker."),
("cashmere, fair-trade brass jewelry, weighted blankets, photo books","cashmere, fair-trade brass jewelry, heated throws, photo books"),
("a steak experience, advent calendars for grown-ups, a glowing","a steak experience, an advent calendar for grown-ups, a glowing"),
("candles, honey, chili crisp, pop-up cards and dog treats, with a USPS-friendly","ornaments, mugs, tea towels, pop-up cards and coffee, with a USPS-friendly"),
("slim wallets, power banks, earplugs for focus and concerts, backpacks and dorm-friendly cookware.","key cases, tracker cards, backpacks, PC games and dorm-friendly cookware."),
("a soft bunny, a screen-free audio player, organic pajamas","a soft bunny, organic pajamas"),
("tartan bolster beds, handmade rope leashes from New York and Denver, velvet stockings, designer cat towers and USA-made travel mats.","designer dog beds, handmade rope leashes from New York and Denver, velvet collars, window hammocks for cats and USA-made travel mats."),
("a stocking of their own, furniture-worthy","furniture-worthy"),
("a lantern for backyard campouts, warm hiking socks and trail gear","a lantern for backyard campouts and trail gear"),
("warm socks for a first winter hike","warm layers for a first winter hike"),
("warm socks plus a first winter hike","warm layers plus a first winter hike"),
("Screen-free Christmas gifts for kids: audio players for stories and music, STEM project crates, Montessori play kits and cuddly classics.","Screen-free Christmas gifts for kids: STEM project crates, Montessori play kits, puzzles, wooden maps and cuddly classics."),
("flaky sea salt, wine-by-the-glass, chili crisp, earplugs, a cozy candle and a silly card game.","smoked salt, holiday coffee, tracker cards, fleece gloves, a hand warmer and a silly card game."),
("tracker cards, photo ornaments and brass jewelry.","tracker cards, photo ornaments and brass jewelry."),
("earplugs, socks, chili crisp, tracker cards, photo ornaments and brass jewelry.","tracker cards, photo ornaments, dog toys, hand warmers and brass jewelry."),
("BarkBox for dogs, Universal Yums snack boxes, Storyworth","BarkBox for dogs, Storyworth"),
("road-trip power banks, earplugs for race day and Griswold-approved pajamas.","road-trip power banks and Griswold-approved pajamas."),
# paragraph-level
("; Fly By Jing Mini Sampler Set by Fly By Jing, $18.75 as of November 10, 2026. See also",". See also"),
("; The Foggy Dog Tartan Plaid Flannel Bolster Dog Bed by The Foggy Dog","."),
("; Universal Yums Yum Box Gift (1, 3 or 6 Boxes) by Universal Yums.","."),
("quickly finished: Jacobsen Sea Salt Slide Tin Trio by Jacobsen Salt Co., $24 as of November 10, 2026; Loop Quiet 2 Earplugs by Loop Earplugs, $19.95 as of November 10, 2026; Fly By Jing Mini Sampler Set by Fly By Jing, $18.75 as of November 10, 2026. A card-thin tracker, a salt tin, earplugs or a chili-crisp sampler will","quickly finished: Snake River Farms Smoked Salt, Pepper & Garlic by Snake River Farms, $17 as of November 28, 2026; Nomad Tracking Card Air (Find My) – Black by Nomad, $29 as of November 10, 2026; Knit Wits Ugly Sweater Card Game by Ugly Christmas Sweater, $4.95 as of November 28, 2026. A card-thin tracker, a salt tin or a card game will"),
("A few catalog picks contain wine, so those are for adults 21 and over only.",""),
("<p>Chili crisp, hot sauce, chocolate, coffee, tea and spices are","<p>Smoked salt, chocolate, coffee, tea and spices are"),
("A few picks contain wine, so those are for adults 21 and over only.",""),
("Small things they'll use up or treasure: a great salt or seasoning, a hot sauce, a candle, a pair of good earplugs, a mini wine tasting (21+) or a small game for Christmas afternoon.","Small things they'll use up or treasure: a great salt or seasoning, a card-thin tracker, a hand warmer or a small game for Christmas afternoon."),
]
amp=lambda s:s
FAQ_DROP=["Which brands make high-quality chili crisp?","Which socks last, and are they a sustainable choice?"]
def esc(s): return s.replace('&','&amp;')
n=0
for f in glob.glob('guides/*/index.html')+glob.glob('guides/*.md'):
    s=open(f).read(); t=s
    for a,b in R:
        for x,y in ((a,b),(esc(a),esc(b)),(a.replace("'","&#39;"),b.replace("'","&#39;")),(esc(a).replace("'","&#39;"),esc(b).replace("'","&#39;")),(a.replace("&","&amp;"),b)):
            if x in t: t=t.replace(x,y)
    if f.endswith('.html'):
        for q in FAQ_DROP:
            t=re.sub(r'<details><summary>'+re.escape(q)+r'</summary>.*?</details>\s*','',t,flags=re.S)
            t=re.sub(r',?\{"@type":"Question","name":"'+re.escape(q)+r'","acceptedAnswer":\{"@type":"Answer","text":"(?:[^"\\]|\\.)*"\}\}','',t)
    if t!=s: open(f,'w').write(t); n+=1
print('guide files edited',n)
# md: drop bullet lines (and any line) referencing removed product pages
m=0
pat=re.compile('|'.join('/gifts/%s/'%re.escape(x) for x in slugs))
for f in glob.glob('guides/*.md'):
    lines=open(f).read().split('\n'); out=[l for l in lines if not (l.startswith('- ') and pat.search(l))]
    if len(out)!=len(lines): m+=len(lines)-len(out); open(f,'w').write('\n'.join(out))
print('md bullets removed',m)

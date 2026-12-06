import os,re,json,collections
ROOT='/workspace/audit-2026-11-28'
log=collections.Counter()
def walk(exts):
    for dp,dn,fn in os.walk(ROOT):
        if '.wrangler' in dp or '/functions' in dp or '/images' in dp: continue
        for f in fn:
            if f.endswith(exts): yield os.path.join(dp,f)
# ---- 1. simple global replacements (html, txt, md, json)
R=[
 ('Gift guides for every person on your list, Black Friday deals and a free gift list planner.','Gift guides for every person on your list, holiday deals and a free gift list planner.'),
 ('<a href="/black-friday-cyber-monday-deals/">Black Friday Deals</a>','<a href="/black-friday-cyber-monday-deals/">Holiday Deals</a>'),
 ('<a href="/black-friday-cyber-monday-deals/">Black Friday &amp; Cyber Monday</a>','<a href="/black-friday-cyber-monday-deals/">Holiday &amp; Cyber Monday Deals</a>'),
 ('may change at any time, especially during Black Friday and Cyber Monday.','may change at any time, especially during holiday sales.'),
 ('Prices change, especially around Black Friday, so check the current price.','Prices change, especially during holiday sales, so check the current price.'),
 ('Check the current price before buying, especially around Black Friday.','Check the current price before buying, especially during holiday sales.'),
 ('Prices move a lot around Black Friday, so always check','Prices move a lot during holiday sales, so always check'),
 ('especially around Black Friday and Cyber Monday, so please confirm','especially during holiday sales, so please confirm'),
 ('Prices change often around Black Friday, so please confirm','Prices change often during holiday sales, so please confirm'),
 ('Black Friday and Cyber Monday are often the best days to buy big-ticket items.','Holiday sales can be a good time for big-ticket items; compare the live price on the brand\'s own site first.'),
 ('Many of them run their biggest sales of the year around Black Friday, so it\'s worth watching our deals page.','Many of them run holiday sales, so it\'s worth watching our deals page.'),
 ('Many of them run their biggest sales of the year around Black Friday, so it&#x27;s worth watching our deals page.','Many of them run holiday sales, so it&#x27;s worth watching our deals page.'),
 ('A deal only goes on our Black Friday page once it is live on the brand\'s site.','A deal only goes on our holiday deals page once it is live on the brand\'s site.'),
 ('A deal only goes on our Black Friday page once it is live on the brand&#x27;s site.','A deal only goes on our holiday deals page once it is live on the brand&#x27;s site.'),
 ('[Black Friday & Cyber Monday 2026](https://www.xmasgift.shop/black-friday-cyber-monday-deals/)','[Holiday & Cyber Monday deals 2026](https://www.xmasgift.shop/black-friday-cyber-monday-deals/)'),
 ('Looking for deals this week? See our <a href="/black-friday-cyber-monday-deals/">Black Friday &amp; Cyber Monday 2026 page</a>.','Looking for deals? See our <a href="/black-friday-cyber-monday-deals/">holiday &amp; Cyber Monday deals page</a>.'),
 ('Aim to order these well before mid-December, ideally around or before Thanksgiving week (Thanksgiving is Thursday, November 26, 2026).','Order these as early as you can, well before mid-December.'),
 ('Thanksgiving (November 26, 2026) is a closure day for UPS and FedEx; build that pause into your plan.','Carrier holiday schedules change service around Christmas; check the carrier dates in the table above.'),
]
for p in walk(('.html','.txt','.md','.json')):
    s=open(p,errors='ignore').read(); s0=s
    for a,b in R:
        if a in s: s=s.replace(a,b); log[a[:40]]+=1
    if s!=s0: open(p,'w').write(s); log['files']+=1
# ---- 2. countdown banner: no static "See you next Christmas" text, date-gated by JS; no '--' placeholders for no-JS readers
AFTER_OLD='<p class="xmas-cd-msg" data-cd-msg="after" hidden><strong>🎄 Merry Christmas from Xmasgift.shop!</strong> Thank you for shopping with us. See you next Christmas!</p>'
AFTER_NEW='<p class="xmas-cd-msg" data-cd-msg="after" hidden></p>'
CLOCK_OLD='<div class="xmas-cd-clock" data-cd-clock>'
CLOCK_NEW='<p class="cd-static" data-cd-static>Christmas Day is Friday, December 25, 2026.</p> <div class="xmas-cd-clock" data-cd-clock hidden>'
for p in walk(('.html',)):
    s=open(p).read(); s0=s
    s=s.replace(AFTER_OLD,AFTER_NEW)
    if 'data-cd-static' not in s: s=s.replace(CLOCK_OLD,CLOCK_NEW)
    if s!=s0: open(p,'w').write(s); log['countdown_pages']+=1
# ---- 3. homepage: bring the red countdown back (same component as on every other page)
hp=f'{ROOT}/index.html'; h=open(hp).read()
if 'data-xmas-cd' not in h:
    faq=open(f'{ROOT}/faq/index.html').read()
    m=re.search(r'<div class="xmas-cd xmas-cd-banner".*?</div> </div>',faq,re.S)
    block=m.group(0)
    anchor='<nav aria-label="On this page" class="home-jump kx-jump">'
    assert anchor in h
    h=h.replace(anchor,block+' '+anchor,1); open(hp,'w').write(h); log['homepage_countdown']+=1
# ---- 4. FAQ: curation first
OLD_AI='We use AI-assisted research, built with Grok and an AI team, to help find independent makers. Then Daniel, a former commercial photographer with an eye for quality, reviews every pick and writes down why it makes a good gift.'
NEW_AI='Curated by Daniel, with AI-assisted research. Daniel, a former commercial photographer with an eye for quality, reviews every pick before it goes on the site and writes down why it makes a good gift. AI tools, including Grok, help with the research, such as finding independent makers and reading brand pages; the final choice is his.'
for p in walk(('.html','.txt','.md')):
    s=open(p).read()
    if OLD_AI in s: open(p,'w').write(s.replace(OLD_AI,NEW_AI)); log['faq_ai']+=1
print(dict(log))

import re
P='/workspace/audit-2026-11-28/black-friday-cyber-monday-deals/index.html'
s=open(P).read()
def rep(a,b,count=1,must=True):
    global s
    if a not in s:
        if must: raise SystemExit('MISSING: '+a[:90])
        return
    s=s.replace(a,b) if count==0 else s.replace(a,b,count)
# head / meta
s=re.sub(r'<title>Black Friday &amp; Cyber Monday 2026 Gift Deals \(Non-Amazon\) \| Xmasgift.shop</title>','<title>Holiday &amp; Cyber Monday 2026 Gift Deals (Non-Amazon) | Xmasgift.shop</title>',s)
s=re.sub(r'content="Black Friday &amp; Cyber Monday 2026 Gift Deals \(Non-Amazon\) \| Xmasgift.shop"','content="Holiday &amp; Cyber Monday 2026 Gift Deals (Non-Amazon) | Xmasgift.shop"',s)
NEWDESC='Holiday and Cyber Monday (Nov 30, 2026) gift picks from our earning shops. Sales re-checked on the brands&#x27; own sites on November 28, 2026; we never invent discounts.'
s=re.sub(r'content="Black Friday \(Nov 27, 2026\) and Cyber Monday \(Nov 30, 2026\) gift picks[^"]*"','content="'+NEWDESC+'"',s)
s=s.replace('"name":"Black Friday & Cyber Monday Deals 2026"','"name":"Holiday & Cyber Monday Deals 2026"')
s=re.sub(r'("url":"https://www.xmasgift.shop/black-friday-cyber-monday-deals/","dateModified":")2026-11-\d\d',r'\g<1>2026-11-28',s)
s=s.replace('"name":"Black Friday & Cyber Monday 2026 gift deals"','"name":"Holiday & Cyber Monday 2026 gift deals"')
s=s.replace('"name":"Black Friday & Cyber Monday","item"','"name":"Holiday & Cyber Monday Deals","item"')
rep('<span aria-current="page">Black Friday &amp; Cyber Monday</span>','<span aria-current="page">Holiday &amp; Cyber Monday Deals</span>')
rep('<p class="ribbon ribbon-gold">Updated November 25, 2026</p> <h1>Black Friday &amp; Cyber Monday 2026</h1>','<p class="ribbon ribbon-gold">Updated November 28, 2026</p> <h1>Holiday &amp; Cyber Monday Deals 2026</h1>')
rep('<div class="date-card"><span class="dc-month">Nov</span><span class="dc-day">27</span><span class="dc-label">Black Friday</span></div>','<div class="date-card"><span class="dc-month">Nov</span><span class="dc-day">28</span><span class="dc-label">Sales re-checked</span></div>')
LEAD_OLD='As of November 25, 2026, official brand pages showed verified holiday sales at Wild One, Found My Animal, Makeblock, Sharper Image and (for holiday cards and invitations) Zazzle. Details are on the shop cards below.'
LEAD_NEW='On November 28, 2026, official brand pages showed sales at Wild One, Found My Animal, USA Heritage Craft, Sharper Image and Makeblock. We could not re-check Zazzle that day. Details are on the shop cards below.'
rep(LEAD_OLD,LEAD_NEW)
rep('<p class="script-accent">A verified sale is live — and we still never invent discounts.</p>','<p class="script-accent">Holiday sales re-checked — and we still never invent discounts.</p>')
rep('<p>On November 25, 2026, official brand pages showed verified holiday sales at Wild One, Found My Animal, Makeblock, Sharper Image and (for holiday cards and invitations) Zazzle. Shop cards below use the official wording and figures from that day.','<p>On November 28, 2026, official brand pages showed sales at Wild One, Found My Animal, USA Heritage Craft, Sharper Image and Makeblock. Shop cards below quote the official wording from that day.')
rep('we have not verified a Black Friday percentage as of November 25, 2026. We add a discount here only once it\'s real.','we did not find a sitewide sale on their own sites when we last checked. We add a discount here only once it\'s real.',must=False)
rep('we have not verified a Black Friday percentage as of November 25, 2026. We add a discount here only once it&#x27;s real.','we did not find a sitewide sale on their own sites when we last checked. We add a discount here only once it&#x27;s real.',must=False)
s=s.replace('<a href="#usa-heritage-craft-deal">USA Heritage Craft</a> and <a href="#viator-deal">Viator</a>','<a href="#viator-deal">Viator</a>')
s=s.replace('<a href="/infancie/">INFANCIE</a>, <a href="#viator-deal">Viator</a>','<a href="/infancie/">INFANCIE</a> and <a href="#viator-deal">Viator</a>')
# deal cards
CARDS={
'wild-one-deal':('Live now','25% off everything, plus up to 60% off select favorites','<strong>Re-checked November 28, 2026</strong> on Wild One\'s official homepage: “It\'s Black Friday! 25% off everything, plus up to 60% off select favorites”; “BLACK FRIDAY: Up to 60% Off for Dogs”; “BLACK FRIDAY: 25% Off Everything for Cats”; “FREE Shipping on Orders $90+.” The site shows a countdown for the sale; we did not record an end date. Our Wild One cards show the sale prices listed on wildone.com that day. Shoppers who follow our ambassador link also see Wild One\'s 15% popup coupon (see our <a href="/wild-one/">Wild One page</a>). Check at wildone.com checkout which discount is applied; we do not claim the two offers stack.'),
'herb-world-deal':(None,'No sale found','On November 28, 2026 we did not find a sale announcement on Herb World\'s homepage. Prices on our Herb World cards were re-checked on Herb World\'s site that day. The shop ships from Germany, so allow extra delivery time; import fees may apply.'),
'hund-haus-deal':(None,'No sale found','On November 28, 2026 we did not find a sale announcement on HÜND HAUS\'s homepage. Prices on our HÜND HAUS cards were re-checked on the brand\'s site that day. Check live promotions at checkout.'),
'found-my-animal-deal':('Live now','40% off sitewide (shown November 28, 2026)','<strong>Re-checked November 28, 2026</strong> on Found My Animal\'s official homepage: “Black Friday · Found love deals 40% off sitewide · prices shown include your discount” and “40% off through Black Friday.” The banner was still up on November 28 although it says “through Black Friday,” so it may end at any time. The product data we read the same day listed regular prices (for example the Dark Tan Rope Dog Leash at $62), so our cards show regular prices; check the price at checkout. Rope pieces can take extra production time — confirm the delivery estimate at checkout.'),
'infancie-deal':(None,'No sitewide sale found','On November 28, 2026 we did not find a sitewide sale announcement on INFANCIE\'s homepage. Prices on our INFANCIE cards were re-checked on INFANCIE\'s site that day; some gift sets show a former price on the shop. Check live promotions at checkout.'),
'usa-heritage-craft-deal':('Live now','15% off bags in the cart through Nov. 30','<strong>Verified November 28, 2026</strong> on USA Heritage Craft\'s official site banner: “Black Friday: 15% off bags automatically in your cart through Nov. 30.” Our cards show the list prices from the product pages that day; the discount is applied in the cart. USA Heritage Craft is based in Eagle, Idaho, and sources its bags from a Pennsylvania maker.'),
'sharperimage-deal':('Live now','Up to 30% off with code BF2026','<strong>Verified November 28, 2026</strong> on Sharper Image\'s official homepage: “Ultimate Black Friday Sale 30% off $129 | 25% off $99 | 20% off Use code: BF2026.” The percentage depends on the order total and is applied with the code at checkout, so our cards show the list prices from the product pages that day. The code BLACKFRIDAY we listed on November 25 was no longer shown on the homepage. No end date was stated.'),
'makeblock-deal':('Live now','Sale prices on official product pages','<strong>Re-checked November 28, 2026</strong> on Makeblock\'s official product data: mBot2 Coding Robot Kit $149.99 (former price $177.99); mBot $69.99 (former price $88.99); mBot2 Rover Robotics Kit $259.99 (former price $309.99). The Rover kit is the full kit, not the $109.99 add-on pack. Makeblock\'s site says only one discount code can be used per order, so we do not assume a code stacks on a price that is already reduced. No end date was stated.'),
}
for cid,(status,disc,hist) in CARDS.items():
    m=re.search(r'<article class="deal"[^>]*id="'+cid+r'">.*?</article>',s,re.S)
    if not m: raise SystemExit('no card '+cid)
    a=m.group(0)
    a=re.sub(r'(<p class="deal-discount">).*?(</p>)',lambda x:x.group(1)+disc+x.group(2),a,count=1,flags=re.S)
    a=re.sub(r'(<p class="deal-history">).*?(</p>)',lambda x:x.group(1)+hist+x.group(2),a,count=1,flags=re.S)
    if status: a=re.sub(r'<span class="status [^"]*">[^<]*</span>','<span class="status status-live">'+status+'</span>',a,count=1)
    s=s[:m.start()]+a+s[m.end():]
# zazzle + viator: keep text, add honesty notes
m=re.search(r'<article class="deal"[^>]*id="zazzle-deal">.*?</article>',s,re.S); a=m.group(0)
a=re.sub(r'<span class="status [^"]*">[^<]*</span>','<span class="status">Not re-checked</span>',a,count=1)
a=re.sub(r'(<p class="deal-discount">)(.*?)(</p>)',lambda x:x.group(1)+x.group(2)+' (seen November 25, 2026)'+x.group(3),a,count=1,flags=re.S)
a=re.sub(r'(<p class="deal-history">.*?)(</p>)',lambda x:x.group(1)+' Zazzle\'s site blocked our re-check on November 28, 2026, so we cannot confirm the offer is still running.'+x.group(2),a,count=1,flags=re.S)
s=s[:m.start()]+a+s[m.end():]
m=re.search(r'<article class="deal"[^>]*id="viator-deal">.*?</article>',s,re.S); a=m.group(0)
a=a.replace('No verified Black Friday percentage','No sitewide sale verified').replace('we have not verified a Black Friday percentage for Viator','we have not verified a sitewide Viator discount')
s=s[:m.start()]+a+s[m.end():]
# remaining BF wording
s=s.replace('No verified Black Friday percentage','No sale found')
rep('Wild One\'s 25% Black Friday sale and 15% popup are described above; we don\'t pre-discount the prices shown.','Where a brand\'s own product page showed a sale price on the check date, the card shows it with the former price; codes and cart discounts are described above.',must=False)
rep('Wild One&#x27;s 25% Black Friday sale and 15% popup are described above; we don&#x27;t pre-discount the prices shown.','Where a brand&#x27;s own product page showed a sale price on the check date, the card shows it with the former price; codes and cart discounts are described above.',must=False)
s=s.replace('As of November 25, 2026, we have not verified a separate Cyber Monday-only discount from our earning shops.','As of November 28, 2026, we have not verified a separate Cyber Monday-only discount from our earning shops.')
s=s.replace('How to shop Black Friday wisely','How to shop holiday sales wisely')
s=s.replace('Many brands start early Black Friday sales the week before Thanksgiving (November 26, 2026). We only list a discount once the brand itself has announced it.','Many brands keep holiday sales running through Cyber Monday (November 30, 2026), but end dates are often not published. We only list a discount once the brand itself has announced it.')
s=s.replace('Verified offers as of November 25, 2026 are on the shop cards below.','Offers re-checked on November 28, 2026 are on the shop cards below.')
open(P,'w').write(s)
import html as H
t=H.unescape(re.sub(r'<[^>]+>',' ',re.sub(r'<script.*?</script>','',s,flags=re.S)))
for m in re.finditer(r'Black Friday|November 25',t): print('LEFT:',re.sub(r'\s+',' ',t[max(0,m.start()-100):m.end()+80]))

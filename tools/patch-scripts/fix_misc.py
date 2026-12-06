import re,json,os,glob
R='/workspace/audit-2026-11-28'
def sub(path,a,b,regex=False,must=True):
    s=open(path).read()
    n=(len(re.findall(a,s)) if regex else s.count(a))
    if n==0:
        if must: print('MISSING in',path,':',a[:80])
        return
    s=re.sub(a,b,s) if regex else s.replace(a,b)
    open(path,'w').write(s); print('ok',path,n,a[:50])
H=f'{R}/index.html'
sub(H,'<p class="kx-card-price">$140</p> <p class="kx-card-why"><span class="kx-why-label">Why we picked it</span> Recycled-gold vermeil','<p class="kx-card-price">See price</p> <p class="kx-card-why"><span class="kx-why-label">Why we picked it</span> Recycled-gold vermeil')
sub(H,'<p class="kx-fineprint">Black Friday sale price; check live.</p>','<p class="kx-fineprint">We could not re-check this price on Nov 28, 2026; see the live price on Monica Vinader&#x27;s site.</p>')
sub(H,'data-brand="Monica Vinader" data-price="140"','data-brand="Monica Vinader" data-price=""')
sub(H,'"brand": "Monica Vinader", "price": "$140", "n": 140, "pk": "fixed"','"brand": "Monica Vinader", "price": "See price", "n": null, "pk": "see"')
G=f'{R}/guides/shipping-deadlines/index.html'
sub(G,'<p>Herb World (prices checked November 14, 2026; ships from Germany), Wild One (prices checked November 15, 2026 — Wild One also has a verified 25% Black Friday sale as of November 23, 2026, plus a 15% popup via our link; we show the pre-sale checked prices), HÜND HAUS and INFANCIE (prices checked November 21, 2026). Confirm the live cutoff at checkout.</p>',
    '<p>Herb World (ships from Germany), Wild One, HÜND HAUS and INFANCIE: prices re-checked on each brand&#x27;s site on November 28, 2026. Wild One shoppers who arrive via our link also see a 15% popup coupon. Confirm the live cutoff at checkout.</p>')
sub(G,"<li>Black Friday is November 27 and Cyber Monday is November 30 — see our <a href=\"/black-friday-cyber-monday-deals/\">deals page</a> for verified offers, including Wild One's 25% off everything.</li>",
    "<li>Cyber Monday is November 30, 2026 — see our <a href=\"/black-friday-cyber-monday-deals/\">holiday deals page</a> for offers re-checked on the brands' own sites.</li>")
sub(G,'alt="Black Friday &amp; Cyber Monday 2026 Gift Deals"','alt="Holiday &amp; Cyber Monday 2026 Gift Deals"',must=False)
sub(G,'<span class="guide-card-tags">Black Friday · Cyber Monday</span>\n<span class="guide-card-title">Black Friday &amp; Cyber Monday 2026 Gift Deals</span>','<span class="guide-card-tags">Holiday deals · Cyber Monday</span>\n<span class="guide-card-title">Holiday &amp; Cyber Monday 2026 Gift Deals</span>')
sub(f'{R}/how-we-pick/index.html',r'A deal only goes on our Black Friday page once',r'A deal only goes on our holiday deals page once',regex=True)
L=f'{R}/llms.txt'
sub(L,'- Christmas countdown, Black Friday 2026 is November 27, Cyber Monday is November 30: https://www.xmasgift.shop/black-friday-cyber-monday-deals/',"- Holiday and Cyber Monday (November 30, 2026) deals, re-checked on the brands' own sites on November 28, 2026: https://www.xmasgift.shop/black-friday-cyber-monday-deals/")
sub(L,r"- \[Black Friday & Cyber Monday deals\]\(https://www.xmasgift.shop/black-friday-cyber-monday-deals/\): updated November 23, 2026\. Wild One announced 25% off everything for Black Friday; other earning-shop discounts are listed only once they are confirmed on the brand's site",
    "- [Holiday & Cyber Monday deals](https://www.xmasgift.shop/black-friday-cyber-monday-deals/): updated November 28, 2026. Offers are listed only once they are confirmed on the brand's own site, with the date we checked",regex=True)
c=json.load(open(f'{R}/catalog.json'))
c['blackFriday'].update(lastUpdated='2026-11-28',status='Black Friday (2026-11-27) is over; the page now lists holiday and Cyber Monday offers re-checked on 2026-11-28.')
c['description']=c['description'].replace('Black Friday deals','holiday deals')
json.dump(c,open(f'{R}/catalog.json','w'),ensure_ascii=False,indent=2)
print('catalog ok')

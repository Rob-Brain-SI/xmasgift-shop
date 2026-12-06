# Homepage rebalance 2026-11-28: swap cards (products stay in the catalog and on their other pages).
import re,json,html,collections
R='/workspace/audit-2026-11-28/'
cat={p['id']:p for p in json.load(open(R+'catalog.json'))['products']}
s=open(R+'index.html').read()
SWAPS=[('zazzle-photo-necklace','ecodunia-lani-earrings','her'),
       ('zazzle-kids-name-puzzle','timo-tuckling-doll','kids'),
       ('zazzle-photo-collage-blanket','darn-tough-womens-hiker-micro-crew','grandparents her'),
       ('herb-watch-case','darn-tough-hiker-micro-crew','him grandparents'),
       ('zazzle-pet-photo-ornament','luwello-settle-mat','pets'),
       ('sharperimage-holographic-wireless-speaker','ekster-tracker-card','future him'),
       ('herb-lincoln-aurora-shine','fellow-aiden-grinder','him'),
       ('viator-miami-private-yacht-charter','ooni-koda-2','him her'),   # luxury section only (gift-time panel keeps its Viator card)
       ('viator-nyc-private-luxury-sunset-boat','hexclad-12pc-set','her him'),
       ('zazzle-name-chain-necklace','ecodunia-crossover-ring','her'),
       ('zazzle-monogram-name-necklace','ecodunia-sola-choker','her')]
BADGE=[('handmade','Handmade'),('artist-made','Artist-made'),('made-in-usa','Made in USA'),('fair-trade','Fair trade'),('b-corp','B Corp')]
def fmt(n):
    n=float(n); return f'${int(round(n)):,}' if abs(n-round(n))<1e-9 else f'${n:,.2f}'
def info(i):
    p=cat[i]; fixed=p.get('priceUSD'); frm=p.get('priceFromUSD')
    price=fmt(fixed) if fixed is not None else 'From '+fmt(frm); n=float(fixed if fixed is not None else frm)
    tags=p.get('tags') or []; badge=next((b for t,b in BADGE if t in tags),'')
    bud='u50' if n<=50 else 'u150' if n<=150 else 'u300' if n<=300 else 'lux'
    return dict(id=i,title=p['name'],brand=p['brand'],price=price,n=n,pk='fixed' if fixed is not None else 'from',image=p['image'],mood=bool(p.get('imageIsMood')),
                url=f'/gifts/{i}/',go=f'/go/{i}/',why=p['whyGift'],badge=badge,budget=bud,fixed=fixed,frm=frm)
E=lambda x: html.escape(str(x),quote=True)
def render(old_html,new,worlds):
    d=info(new); o=re.search(r'data-id="([^"]+)"',old_html).group(1)
    cls=re.search(r'<article class="([^"]+)"',old_html).group(1)
    img=re.search(r'<img [^>]*>',old_html).group(0)
    load='loading="lazy" decoding="async"' if 'loading="lazy"' in img else 'loading="eager" decoding="sync"'
    alt=('Mood image — not the actual product: ' if d['mood'] else '')+d['title']
    mood='<span class="kx-mood">Mood image</span>' if d['mood'] else ''
    badge=f'<span aria-hidden="true"> · </span><span class="kx-card-badge">{E(d["badge"])}</span>' if d['badge'] else ''
    note=f'<p class="kx-fineprint">On {E(d["brand"])}&#39;s site, price checked {E(cat[new].get("priceCheckedAt") and "Nov "+cat[new]["priceCheckedAt"][-2:].lstrip("0")+", 2026")}.</p>'
    return (f'<article class="{cls}" data-id="{new}" data-worlds="{worlds}" data-budget="{d["budget"]}" data-brand="{E(d["brand"])}">\n'
     f'<a class="kx-card-media" href="{d["url"]}" tabindex="-1" aria-hidden="true"><img src="{E(d["image"])}" alt="{E(alt)}" width="600" height="600" {load}>{mood}</a>\n'
     f'<div class="kx-card-body">\n<p class="kx-card-shop">{E(d["brand"])}{badge}</p>\n'
     f'<h3 class="kx-card-title"><a href="{d["url"]}">{E(d["title"])}</a></h3>\n<p class="kx-card-price">{d["price"]}</p>\n'
     f'<p class="kx-card-why"><span class="kx-why-label">Why we picked it</span> {E(d["why"])}</p>\n{note}\n'
     f'<div class="kx-card-actions">\n<a class="kx-btn kx-btn-gold kx-shine" href="{d["go"]}" rel="sponsored nofollow noopener" target="_blank">Shop Gift <span class="kx-sr">at {E(d["brand"])} (opens in a new tab)</span></a>\n'
     f'<button type="button" class="kx-btn kx-btn-glass add-to-list" data-pid="{new}" data-name="{E(d["title"])}" data-brand="{E(d["brand"])}" data-price="{"" if d["fixed"] is None else d["fixed"]}" data-from="{"" if d["frm"] is None else d["frm"]}" data-href="{d["go"]}">Save to List</button>\n'
     f'<button type="button" class="kx-btn kx-btn-glass" data-card-id="{new}">Gift Card</button>\n</div>\n</div>\n</article>')
def brandcount(t):
    return collections.Counter(cat[i]['brand'] for i in re.findall(r'<article class="(?:kx-card|pick)[^"]*" (?:data-)?id="([^"]+)"',t) if i in cat)
before=brandcount(s)
lux_a=s.find('id="kx-luxury"')
for old,new,worlds in SWAPS:
    if f'data-id="{new}"' in s: continue
    # for the two Viator swaps only touch the luxury section
    start=lux_a if old.startswith('viator-') else 0
    m=re.compile(r'<article class="kx-card[^"]*" data-id="'+re.escape(old)+r'".*?</article>',re.S).search(s,start)
    assert m,(old)
    s=s[:m.start()]+render(m.group(0),new,worlds)+s[m.end():]
# kx-data entries
m=re.search(r'(<script type="application/json" id="kx-data">)(.*?)(</script>)',s,re.S)
data=json.loads(m.group(2))
for old,new,worlds in SWAPS:
    d=info(new); data[new]={k:d[k] for k in ['id','title','brand','price','n','pk','image','mood','url','go','why']}; data[new]['worlds']=worlds.split(); data[new]['badge']=d['badge']
s=s[:m.start()]+m.group(1)+json.dumps(data,ensure_ascii=False).replace('</','<\\/')+m.group(3)+s[m.end():]
s=s.replace('Name necklaces you personalize in minutes, from $22.56 — plus one recycled-gold vermeil piece for a bigger moment.','Name necklaces you personalize in minutes, from $22.56, handmade fair-trade pieces from EcoDunia, and one recycled-gold vermeil piece for a bigger moment.')
s=s.replace('Heirloom leather, a bold watch, an at-home splurge and a wine day for two.','Heirloom leather, a bold watch, serious kitchen and coffee gear, an at-home splurge and a wine day for two.')
open(R+'index.html','w').write(s)
after=brandcount(s)
json.dump({'before':before,'after':after},open('/workspace/handoff/audit-2026-11-28/homepage-brand-counts.json','w'),indent=1,ensure_ascii=False)
print('before',before.most_common()); print('after',after.most_common())

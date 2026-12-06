# Apply Zazzle prices read from Zazzle's own public RSS product feed (www.zazzle.com/rss?qs=<productId>), 2026-11-28.
import json,re,os,glob,html,collections
R='/workspace/audit-2026-11-28'; MC='/workspace/handoff/audit-2026-11-28/merchant-checks'
rss=json.load(open(f'{MC}/zazzle-rss-2026-11-28.json'))
P={i:float(v['found']['price'].replace('$','').replace(',','')) for i,v in rss.items()}
ISO='2026-11-28'; SHORT='Nov 28, 2026'; LONG='November 28, 2026'
def fmt(n): return '$'+f'{int(round(n)):,}' if abs(n-round(n))<1e-9 else f'${n:,.2f}'
def num(n): return int(round(n)) if abs(n-round(n))<1e-9 else round(n,2)
log=collections.Counter()
def bud(n): return ['any','under50'] if n<50 else ['any','mid']
# catalog
cj=json.load(open(f'{R}/catalog.json'))
for p in cj['products']:
    if p['id'] in P: p['priceUSD']=num(P[p['id']]); p['priceFromUSD']=None; p['priceCheckedAt']=ISO; log['catalog']+=1
cj['notes']=[n for n in cj['notes'] if not n.startswith('2026-11-28 (Zazzle)')]
cj['notes'].append("2026-11-28 (Zazzle): Zazzle prices come from Zazzle's own public product feed (RSS) read on 2026-11-28, USD. Zazzle runs frequent sales and prices change with product options, so confirm the price on Zazzle before you buy.")
json.dump(cj,open(f'{R}/catalog.json','w'),ensure_ascii=False,indent=2)
# search index
si=json.load(open(f'{R}/search-index.json'))
for it in si['items']:
    m=re.match(r'/gifts/(zazzle-[^/]+)/',it.get('url',''))
    if m and m.group(1) in P and it['type']=='gift': it['price']=num(P[m.group(1)]); it['meta']='Zazzle · '+fmt(P[m.group(1)]); log['search']+=1
json.dump(si,open(f'{R}/search-index.json','w'),ensure_ascii=False)
# story match
sm=json.load(open(f'{R}/data/story-match-catalog.json'))
for it in sm['products']:
    if it['id'] in P:
        n=P[it['id']]; it.update(priceLabel=fmt(n),priceKind='fixed',sortPrice=n,budgets=bud(n)); log['story']+=1
json.dump(sm,open(f'{R}/data/story-match-catalog.json','w'),ensure_ascii=False)
# advisor
a=open(f'{R}/functions/_data/advisor-catalog.js').read()
def adv(m):
    i=m.group(1)
    if i not in P: return m.group(0)
    log['advisor']+=1; n=P[i]
    return f'{{"id":"{i}"{m.group(2)}"p":"{fmt(n)}","pk":"fixed","n":{n}'
a=re.sub(r'\{"id":"(zazzle-[^"]+)"(.*?)"p":"[^"]*","pk":"[^"]*","n":[\d.a-z]+',adv,a)
open(f'{R}/functions/_data/advisor-catalog.js','w').write(a)
# advisor "bud" fields
def advb(m):
    i=m.group(1)
    if i not in P: return m.group(0)
    log['advisor_bud']+=1
    return m.group(0)
# md / txt
for fn in glob.glob(f'{R}/guides/*.md')+[f'{R}/llms-full.txt',f'{R}/llms.txt']:
    s=open(fn).read(); o=s
    def l1(m):
        i=m.group(1)
        if i not in P: return m.group(0)
        log['md']+=1
        return f'{m.group(2)} · {fmt(P[i])} USD (checked {ISO}):'
    s=re.sub(r'(?<=\n)(?=- )',r'',s)
    s=re.sub(r'(\(https://www\.xmasgift\.shop/gifts/(zazzle-[^/]+)/\)) · by Zazzle(?: · See live price on Zazzle)?:',lambda m:(f'{m.group(1)} · by Zazzle · {fmt(P[m.group(2)])} USD (checked {ISO}):' if m.group(2) in P else m.group(0)),s)
    s=re.sub(r'(\(https://www\.xmasgift\.shop/gifts/(zazzle-[^/]+)/\) · by Zazzle) · \$[\d,.]+ USD \(checked 2026-\d\d-\d\d\):',lambda m:(f'{m.group(1)} · {fmt(P[m.group(2)])} USD (checked {ISO}):' if m.group(2) in P else m.group(0)),s)
    s=re.sub(r'\(Zazzle, (?:\$[\d,.]+, )?affiliate partner\): (https://www\.xmasgift\.shop/gifts/(zazzle-[^/]+)/)',lambda m:(f'(Zazzle, {fmt(P[m.group(2)])}, affiliate partner): {m.group(1)}' if m.group(2) in P else m.group(0)),s)
    if s!=o: open(fn,'w').write(s); log['txtfiles']+=1
# html
def prices_block(i,old_note=None):
    return f' <span class="price">{fmt(P[i])}</span> <span class="price-note">on Zazzle&#39;s site, price checked {SHORT}</span> '
def fix_html(s,rel):
    m=re.match(r'gifts/(zazzle-[^/]+)/index.html$',rel); page=m.group(1) if m and m.group(1) in P else None
    if page:
        i=page; n=P[i]
        s,c=re.subn(r'(<p class="product-price">).*?(</p>)',lambda mm:mm.group(1)+f' <span class="price">{fmt(n)}</span> <span class="price-note">Price on Zazzle&#39;s site (Zazzle&#39;s public product feed), checked {LONG}. Zazzle runs frequent sales and the price can change with the options you pick, so please check the current price before you buy.</span> '+mm.group(2),s,1,flags=re.S); log['p_price']+=c
        s,c=re.subn(r'(<p class="side-price">)[^<]*(</p>)',lambda mm:mm.group(1)+fmt(n)+mm.group(2),s,1); log['p_side']+=c
        s,c=re.subn(r'<li>Price: .*?</li>',f'<li>Price: {fmt(n)} on Zazzle&#39;s site (checked {LONG}); Zazzle sales and options can change it.</li>',s,1,flags=re.S); log['p_fact']+=c
        def ld(mm):
            t=mm.group(0)
            if '"Product"' not in t: return t
            body=mm.group(1)
            try: d=json.loads(body)
            except Exception: return t
            def setoffer(o):
                if isinstance(o,dict) and o.get('@type')=='Product':
                    o['offers']={"@type":"Offer","priceCurrency":"USD","price":num(n),"url":f"https://www.xmasgift.shop/go/{i}/","availability":"https://schema.org/InStock"}
                    log['p_ld']+=1
            if isinstance(d,list): [setoffer(x) for x in d]
            else: setoffer(d)
            return '<script type="application/ld+json">'+json.dumps(d,ensure_ascii=False)+'</script>'
        s=re.sub(r'<script type="application/ld\+json">(.*?)</script>',ld,s,flags=re.S)
    # cards
    def pickrep(mm):
        start=mm.start(); back=s[max(0,start-4000):start]
        bi=max(back.rfind('<div class="pick-body">'),back.rfind('<article')); seg=back[bi:] if bi>=0 else back[-1500:]
        ids=re.findall(r'href="/gifts/([^/"]+)/"',seg)
        if not ids:
            fw=re.search(r'href="/gifts/([^/"]+)/"',s[mm.end():mm.end()+1500]); ids=[fw.group(1)] if fw else []
        if not ids or ids[-1] not in P: return mm.group(0)
        log['card']+=1
        return mm.group(1)+prices_block(ids[-1])+mm.group(3)
    s=re.sub(r'(<p class="pick-price">)(\s*<span class="price price-see">View price at Zazzle</span>.*?)(</p>)',pickrep,s,flags=re.S)
    def kxrep(mm):
        back=s[max(0,mm.start()-2500):mm.start()]
        ids=re.findall(r'href="/gifts/([^/"]+)/"',back)
        if not ids or ids[-1] not in P: return mm.group(0)
        log['kx']+=1; return mm.group(1)+fmt(P[ids[-1]])+mm.group(3)
    s=re.sub(r'(<p class="kx(?:-hero)?-card-price">)(View price at Zazzle)(</p>)',kxrep,s)
    def btn(mm):
        tag=mm.group(0); pid=re.search(r'data-pid="([^"]+)"',tag)
        if not pid or pid.group(1) not in P: return tag
        log['btn']+=1; return re.sub(r'data-price="[^"]*"',f'data-price="{P[pid.group(1)]:g}"',tag)
    s=re.sub(r'<button[^>]*data-pid="[^"]+"[^>]*>',btn,s)
    def js(mm):
        i=mm.group(1)
        if i not in P: return mm.group(0)
        log['inline']+=1
        return f'"id": "{i}"{mm.group(2)}"price": "{fmt(P[i])}", "n": {P[i]:g}, "pk": "fixed"'
    s=re.sub(r'"id": "(zazzle-[^"]+)"([^{}]*?)"price": "View price at Zazzle", "n": null, "pk": "see"',js,s)
    return s
for f in glob.glob(f'{R}/**/*.html',recursive=True):
    rel=f[len(R)+1:]; s0=open(f).read(); s=fix_html(s0,rel)
    if s!=s0: open(f,'w').write(s); log['files']+=1
print(dict(log))

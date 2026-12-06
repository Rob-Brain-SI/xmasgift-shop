import re,json,html,sys,os,copy
sys.path.insert(0,'/workspace/handoff/audit-2026-11-28/scripts')
from si_items import ITEMS
from htmlspans import spans,cls
R='/workspace/audit-2026-11-28/'
def rd(p): return open(R+p).read()
def wr(p,s):
    os.makedirs(os.path.dirname(R+p),exist_ok=True); open(R+p,'w').write(s)
esc=lambda t:html.escape(t,quote=True).replace('&#x27;',"&#39;")
D='2026-11-28'
LAB={'dad':'Dad','him':'Him','mom':'Mom','her':'Her','someone-special':'someone special','grandparents':'Grandparents','kids-8-12':'kids 8 to 12','kids':'Kids','family':'Family','home-cook':'home cooks','car-lover':'car lovers','outdoor-lover':'outdoor lovers','tech-lover':'tech lovers','teens-and-students':'teens and students','sister-best-friend':'a sister or best friend'}
SECT={'gifts-for-car-lovers':'race-day','stocking-stuffers-for-adults':'everyday-useful','gifts-for-kids-8-12':'cool','nature-gifts-for-kids-and-nature-lovers':'little-explorers'}
cat=json.load(open(R+'catalog.json'))
GT={g['slug']:g['title'] for g in cat['guides']}
ids_now={p['id'] for p in cat['products']}
price_s=lambda p:'%.2f'%p
# ---------- cards ----------
def pic(it,w):  # w=280 compact/pick, 420 page
    i=it['id']; d='/images/sharperimage/'
    if w==420:
        return ('<picture><source sizes="(max-width: 760px) 92vw, 420px" srcset="%s%s-800.webp 800w, %s%s.webp 1152w" type="image/webp"/><img alt="%s" decoding="async" height="864" sizes="(max-width: 760px) 92vw, 420px" src="%s%s.jpg" srcset="%s%s-800.jpg 800w, %s%s.jpg 1152w" width="1152"/></picture>'%(d,i,d,i,esc(it['alt']),d,i,d,i,d,i))
    return ('<picture><source sizes="(max-width: 760px) 92vw, 280px" srcset="%s%s-800.webp 800w, %s%s.webp 1152w" type="image/webp"/><img alt="%s" decoding="async" height="600" loading="lazy" sizes="(max-width: 760px) 92vw, 280px" src="%s%s-800.jpg" srcset="%s%s-800.jpg 800w, %s%s.jpg 1152w" width="800"/></picture>'%(d,i,d,i,esc(it['alt']),d,i,d,i,d,i))
def btns(it,ghost='btn btn-ghost'):
    i=it['id']
    return ('<div class="pick-actions"> <a class="btn btn-red" href="/gifts/%s/">See gift details <span aria-hidden="true">→</span></a> <a class="btn btn-outline" href="/go/%s/" rel="sponsored nofollow noopener" target="_blank">Buy at Sharper Image <span aria-hidden="true">↗</span></a> <button class="%s add-to-list" data-brand="Sharper Image" data-from="" data-href="/go/%s/" data-name="%s" data-pid="%s" data-price="%s" type="button">♥ Add to my gift list</button> </div>'%(i,i,ghost,i,esc(it['name']),i,price_s(it['price'])))
def pricehtml(it): return '<p class="pick-price"> <span class="price">$%s</span> <span class="price-note">on Sharper Image\'s site, price checked Nov 28, 2026</span> </p>'%price_s(it['price'])
def compact(it):
    i=it['id']
    return ('<article class="pick pick-compact" id="%s"> <a aria-label="Details: %s" class="pick-art has-img mood-tag" href="/gifts/%s/" tabindex="-1"> %s </a> <div class="pick-body"> <p class="pick-brand">Sharper Image</p> <h3 class="pick-name"><a href="/gifts/%s/">%s</a></h3> %s %s </div> </article>'%(i,esc(it['name']),i,pic(it,280),i,esc(it['name']),pricehtml(it),btns(it)))
def pickcard(it,n):
    i=it['id']
    return ('<article class="pick" id="%s"> <a aria-label="Details: %s" class="pick-art has-img mood-tag" href="/gifts/%s/" tabindex="-1"> <span class="pick-num">%d</span> %s </a> <div class="pick-body"> <p class="pick-brand">Sharper Image</p> <h3 class="pick-name"><a href="/gifts/%s/">%s</a></h3> %s <p class="pick-why"><strong>Why it\'s a great gift:</strong> %s</p> %s </div> </article>'%(i,esc(it['name']),i,n,pic(it,280),i,esc(it['name']),pricehtml(it),esc(it['why']),btns(it)))
# ---------- catalog / api ----------
def tier(p): return 'under-25' if p<25 else '25-50' if p<50 else '50-100' if p<100 else '100-300' if p<300 else '300-plus'
def add_catalog():
    api=json.load(open(R+'api/gifts.json'))
    last=max(k for k,p in enumerate(cat['products']) if p['brand']=='Sharper Image' and p['id'].startswith('sharperimage-'))
    new=[]
    for it in ITEMS:
        if it['id'] in ids_now: continue
        new.append({"id":it['id'],"name":it['name'],"brand":"Sharper Image","brandUrl":"https://www.sharperimage.com","url":"https://www.xmasgift.shop/gifts/%s/"%it['id'],"buyUrl":"https://www.xmasgift.shop/go/%s/"%it['id'],
          "priceUSD":it['price'],"priceFromUSD":None,"priceCheckedAt":D,"instantDelivery":False,"delivery":None,"preLoved":False,"categories":it['cats'],
          "description":it['desc'],"whyGift":it['why'],"art":it['art'],"image":"/images/sharperimage/%s.jpg"%it['id'],"guides":it['guides'],"recipients":it['rec'],"emoji":"🎁",
          "sellerType":"shop","sellerNote":None,"sellerShortNote":None,"imageIsMood":True,"earning":True,"sortWeight":100,"tags":[],"image_kind":"mood"})
    cat['products'][last+1:last+1]=new
    for it in ITEMS:
        for g in cat['guides']:
            if g['slug'] in it['guides'] and it['id'] not in g['products']: g['products'].append(it['id'])
    note="2026-11-28 (phase 3): Removed 68 gifts from 14 brands whose affiliate programs were declined (Bearaby, Fly By Jing, Fable Pets, Loop, Yoto, Ridge, Darn Tough, Jacobsen, TRUFF, Foggy Dog, Universal Yums, Vinebox, Bombas, L'OCCITANE); old /gifts/ and /go/ URLs 301 to a related guide. Added 15 Sharper Image gifts (regular prices checked on sharperimage.com on 2026-11-28; promo prices are not listed)."
    notes=[n for n in cat['notes'] if not n.startswith('2026-11-25: Enriched')]
    notes=[re.sub(r"Catalog now 535 gifts from 75 brands\.","",n).strip() for n in notes]
    notes.append(note); cat['notes']=notes
    json.dump(cat,open(R+'catalog.json','w'),ensure_ascii=False,indent=2)
    ex={x['id'] for x in api}
    ref=[x for x in api if x['id']=='sharperimage-warming-foot-massager'][0]
    for it in ITEMS:
        if it['id'] in ex: continue
        e=copy.deepcopy(ref); e.update(id=it['id'],name=it['name'],price_usd=it['price'],category=it['cats'][0],recipient=it['rec'],budget_tier=tier(it['price']),why_we_picked_it=it['why'],
          affiliate_url="https://www.xmasgift.shop/go/%s/"%it['id'],image_url="https://www.xmasgift.shop/images/sharperimage/%s.jpg"%it['id'],description=it['desc'],page_url="https://www.xmasgift.shop/gifts/%s/"%it['id'])
        api.append(e)
    json.dump(api,open(R+'api/gifts.json','w'),ensure_ascii=False,indent=2)
    print('catalog',len(cat['products']),'api',len(api))
# ---------- hub / related ----------
def hub_cards():
    h=rd('sharperimage/index.html'); out={}
    for m in re.finditer(r'<article class="pick pick-compact" id="([^"]+)">.*?</article>',h,re.S): out[m.group(1)]=m.group(0)
    return out
HUBX=hub_cards()
EX_ITEMS={p['id']:p for p in cat['products'] if p['id'] in HUBX}
def related(it):
    cands=[]
    for o in ITEMS:
        if o['id']!=it['id']: cands.append((o['id'],set(o['guides']),set(o['rec']),o['cats'][0],compact(o)))
    for i,p in EX_ITEMS.items(): cands.append((i,set(p['guides']),set(p['recipients']),p['categories'][0],HUBX[i]))
    sc=[]
    for i,g,r,c,h in cands:
        s=3*len(g&set(it['guides']))+len(r&set(it['rec']))+(1 if c==it['cats'][0] else 0)
        sc.append((-s,i,h))
    sc.sort()
    return ''.join(h for _,_,h in sc[:4])
# ---------- gift page ----------
T=rd('gifts/sharperimage-warming-foot-massager/index.html')
OLD=dict(slug='sharperimage-warming-foot-massager',name='Warming Foot Massager by Sharper Image',price='69.99',
 desc="A fleece-lined foot massager with two vibration levels and warmth, made for tired feet after a long day. A practical wellness gift.",
 why="A warming foot massager — an easy, useful gift for a tired parent or partner.",
 alt='Mood image of a modern wellness or tech gift scene. Not the actual Sharper Image product.')
def make_page(it):
    s=T
    k=s.find('<div class="pick-grid pick-grid-4">',s.find('Related gift ideas')); e=s.find('</section>',k)
    s=s[:k]+'<div class="pick-grid pick-grid-4">'+related(it)+'</div> '+s[e:]
    s=re.sub(r'<p><strong>Gift tip:</strong>.*?</p>','',s,flags=re.S)
    # who it's for
    labs=[LAB.get(r,r.replace('-',' ')) for r in it['rec']]
    strong=['<strong>%s</strong>'%l if l[0].isupper() else l for l in labs]
    gl=['<a href="/guides/%s/">%s</a>'%(g,esc(GT[g])) for g in it['guides']]
    if gl: tail=' We recommend it in our guide%s %s.'%('s' if len(gl)>1 else '',(', '.join(gl[:-1])+' and '+gl[-1]) if len(gl)>1 else gl[0])
    else: tail=' It is part of <a href="/sharperimage/">our Sharper Image picks</a>.'
    who="<h2>Who it's for</h2><p>A great pick for %s.%s</p>"%(', '.join(strong),tail)
    s=re.sub(r"<h2>Who it's for</h2><p>.*?</p>",lambda m:who,s,count=1,flags=re.S)
    # breadcrumb
    if it['guides']: g0=it['guides'][0]; bl='/guides/%s/'%g0; bt=GT[g0]
    else: bl='/sharperimage/'; bt='Sharper Image Christmas Gifts'
    s=s.replace('<li><a href="/guides/gifts-for-dad-under-100/">Christmas Gifts for Dad Under $100</a></li>','<li><a href="%s">%s</a></li>'%(bl,esc(bt)))
    s=s.replace('"name": "Christmas Gifts for Dad Under $100", "item": "https://www.xmasgift.shop/guides/gifts-for-dad-under-100/"','"name": %s, "item": "https://www.xmasgift.shop%s"'%(json.dumps(bt),bl))
    # meta
    om=(OLD['name']+': '+OLD['desc'])[:150]; nm=(it['name']+': '+it['desc'])[:150]
    s=s.replace(esc(om),esc(nm)); s=s.replace(om,nm)
    s=s.replace(OLD['desc'],it['desc']).replace(esc(OLD['desc']),esc(it['desc']))
    s=s.replace(OLD['why'],it['why']).replace(esc(OLD['why']),esc(it['why']))
    s=s.replace(OLD['name'],it['name']).replace(OLD['alt'],esc(it['alt']))
    s=s.replace(OLD['slug'],it['id']).replace('69.99',price_s(it['price']))
    s=s.replace('checked on November 25, 2026','checked on November 28, 2026').replace('checked Nov 25, 2026','checked Nov 28, 2026')
    # category mentions in JSON-LD? none
    return s
# ---------- guides ----------
def renum(s):
    k=iter(range(1,10000)); return re.sub(r'<span class="pick-num">\d+</span>',lambda m:'<span class="pick-num">%d</span>'%next(k),s)
def md_line(it): return '- [%s](https://www.xmasgift.shop/gifts/%s/) · by Sharper Image · $%s USD (checked %s): %s'%(it['name'],it['id'],price_s(it['price']),D,it['why'])
def add_guides():
    by={}
    for it in ITEMS:
        for g in it['guides']: by.setdefault(g,[]).append(it)
    llm=rd('llms-full.txt'); rep=[]
    for g,items in by.items():
        p='guides/%s/index.html'%g; s=rd(p); k=len(items)
        s0=s
        for it in items:
            if 'id="%s"'%it['id'] in s: continue
            sp=spans(s)
            arts=[x for x in sp if x[2]=='article' and re.match(r'pick(\s|$)',cls(x[3])) and 'pick-compact' not in cls(x[3])]
            if g in SECT:
                sec=[x for x in sp if x[2]=='section' and ('id="%s"'%SECT[g]) in x[3]][0]
                arts=[x for x in arts if sec[0]<x[0]<sec[1]]
            at=arts[-1][1]
            s=s[:at]+pickcard(it,0)+s[at:]
        s=renum(s)
        # counts
        m=re.search(r'This guide lists (\d+) gifts from (\d+) (makers|brands)',s)
        n0=int(m.group(1)); has=('href="/brands/#sharperimage"' in s0)
        if not has:
            s=re.sub(r'(<ul class="side-brands">.*?)(</ul>)',lambda mm:mm.group(1)+'<li><a href="/brands/#sharperimage">Sharper Image</a></li>'+mm.group(2),s,count=1,flags=re.S)
        s=re.sub(r'This guide lists %d gifts from (\d+) (makers|brands)'%n0,lambda mm:'This guide lists %d gifts from %d %s'%(n0+k,int(mm.group(1))+(0 if has else 1),mm.group(2)),s)
        s=s.replace('This guide lists %d gifts,'%n0,'This guide lists %d gifts,'%(n0+k))
        # ItemList
        def fix(mm):
            j=json.loads(mm.group(1))
            if j.get('@type')!='ItemList': return mm.group(0)
            L=j['itemListElement']
            for it in items:
                if not any(it['id'] in x.get('url','') for x in L): L.append({"@type":"ListItem","position":len(L)+1,"name":it['name'],"url":"https://www.xmasgift.shop/gifts/%s/"%it['id']})
            j['numberOfItems']=len(L)
            return '<script type="application/ld+json">'+json.dumps(j,ensure_ascii=False,separators=(',',':'))+'</script>'
        s=re.sub(r'<script type="application/ld\+json">(.*?)</script>',fix,s,flags=re.S)
        wr(p,s)
        # md
        mp='guides/%s.md'%g; md=rd(mp); md0=md
        lines=md.split('\n'); idx=[i for i,l in enumerate(lines) if l.startswith('- [') and '/gifts/' in l]
        ins=idx[-1]+1
        for it in items:
            if it['id'] in md: continue
            lines.insert(ins,md_line(it)); ins+=1
        md='\n'.join(lines)
        mm=re.search(r'This guide lists (\d+) gifts',md)
        if mm: md=md.replace('This guide lists %s gifts'%mm.group(1),'This guide lists %d gifts'%(int(mm.group(1))+k))
        wr(mp,md)
        if md0 in llm: llm=llm.replace(md0,md)
        else: rep.append(g)
        print('guide',g,'+',k,'count',n0,'->',n0+k)
    wr('llms-full.txt',llm); print('llms-full guides not matched:',rep)
# ---------- hub ----------
def add_hub():
    p='sharperimage/index.html'; s=rd(p)
    k=s.find('id="sharperimage-collection-grid"'); e=s.find('</div>\n</section></div>',k)
    if e<0: e=s.find('</div>',s.rfind('</article>',0,s.find('</section>',k)))
    add=''.join('\n'+compact(it) for it in ITEMS if 'id="%s"'%it['id'] not in s)
    s=s[:e]+add+'\n'+s[e:]; wr(p,s)
# ---------- infra ----------
def add_infra():
    red=rd('_redirects'); lines=red.split('\n')
    last=max(i for i,l in enumerate(lines) if l.startswith('/go/sharperimage-'))
    new=[]
    for it in ITEMS:
        if ('/go/%s/ '%it['id']) in red: continue
        new+=['/go/%s/  %s  302'%(it['id'],it['go']),'/go/%s  %s  302'%(it['id'],it['go'])]
    lines[last+1:last+1]=new; wr('_redirects','\n'.join(lines))
    gm=rd('functions/_lib/go-map.js'); L=gm.split('\n'); li=max(i for i,l in enumerate(L) if l.strip().startswith('"sharperimage-'))
    ins=['  "%s": "%s",'%(it['id'],it['go']) for it in ITEMS if '"%s"'%it['id'] not in gm]
    L[li+1:li+1]=ins; wr('functions/_lib/go-map.js','\n'.join(L))
    sm=rd('sitemap-0.xml'); u=''.join('<url><loc>https://www.xmasgift.shop/gifts/%s/</loc><changefreq>daily</changefreq><lastmod>%s</lastmod></url>'%(it['id'],D) for it in ITEMS if it['id'] not in sm)
    sm=sm.replace('</urlset>',u+'</urlset>'); wr('sitemap-0.xml',sm)
    # llms-full catalog-style listing: append after last Sharper Image line of the product list
    ll=rd('llms-full.txt'); L=ll.split('\n')
    pat=re.compile(r'^- \[[^\]]*\]\(https://www\.xmasgift\.shop/gifts/sharperimage-')
    ids=[i for i,l in enumerate(L) if pat.match(l)]
    print('llms-full SI lines',len(ids))
def add_pages():
    for it in ITEMS: wr('gifts/%s/index.html'%it['id'],make_page(it))
if __name__=='__main__':
    step=sys.argv[1]
    {'catalog':add_catalog,'pages':add_pages,'guides':add_guides,'hub':add_hub,'infra':add_infra}[step]()

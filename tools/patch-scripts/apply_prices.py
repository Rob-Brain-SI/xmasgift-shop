# Apply merchant-verified prices/availability (checked 2026-11-28) to the work copy.
import json,re,os,html,collections
ROOT='/workspace/audit-2026-11-28'
MC='/workspace/handoff/audit-2026-11-28/merchant-checks'
upd=json.load(open(f'{MC}/price-updates-2026-11-28.json'))
catj=json.load(open(f'{ROOT}/catalog.json')); cat={p['id']:p for p in catj['products']}
ISO='2026-11-28'; LONG='November 28, 2026'; SHORT='Nov 28, 2026'
log=collections.Counter(); changes=[]
def fmt(n):
    n=float(n)
    return '$'+f'{int(round(n)):,}' if abs(n-round(n))<1e-9 else f'${n:,.2f}'
def num(n):
    n=float(n); return int(round(n)) if abs(n-round(n))<1e-9 else round(n,2)
def poss(b): return b+"'s"
def price_label(i):
    u=upd[i]; return ('From ' if u['kind']=='from' else '')+fmt(u['new'])
def esc(s): return html.escape(s,quote=False).replace("'","&#x27;") if False else html.escape(s,quote=False)
def card_note(i):
    u=upd[i]; b=cat[i]['brand']
    s=f"on {esc(poss(b))} site, price checked {SHORT}"
    if u.get('cmp'): s+=f" (sale price; was {fmt(u['cmp'])})"
    return s
OOS_CARD=f'<span class="price-note price-oos">Currently out of stock (checked {SHORT})</span>'
def herb_sizes(i):
    vs=upd[i]['variants']; m={}
    for t,p,a,*_ in vs:
        mm=re.fullmatch(r'(\d+) ?(mm|ml)',t.strip())
        if mm: m[f'{mm.group(1)} {mm.group(2)}']=(p,a)
    return m
# ---------- 1. data: catalog.json
for i,u in upd.items():
    p=cat[i]
    if u['kind']=='from': p['priceFromUSD']=num(u['new'])
    else: p['priceUSD']=num(u['new'])
    p['priceCheckedAt']=ISO
    if 'available' in p or not u['avail']: p['available']=bool(u['avail'])
catj['generated']=ISO
catj["notes"]=[n for n in catj["notes"] if not n.startswith("2026-11-28:")]; catj["notes"].append("2026-11-28: Re-checked prices and stock on the brands' own sites for %d gifts (Shopify product data in USD). priceCheckedAt is 2026-11-28 for those. Sale prices are shown as sale prices with the store's former price in the page note. Out-of-stock items carry available:false."%len(upd))
json.dump(catj,open(f'{ROOT}/catalog.json','w'),ensure_ascii=False,indent=2)
# ---------- 2. api/gifts.json
g=json.load(open(f'{ROOT}/api/gifts.json')); keep=[]
for it in g:
    i=it['id']
    if i in upd:
        u=upd[i]
        if not u['avail']: log['api_removed_oos']+=1; changes.append(('api-remove-oos',i)); continue
        if u['kind']=='from': it['price_from_usd']=num(u['new']); 
        else: it['price_usd']=num(u['new'])
        it['price_verified_at']=ISO
        for k in ('priceCheckedAt',):
            if k in it: it[k]=ISO
    keep.append(it)
# re-add Herb fragrances (available again on 2026-11-28)
tmpl=[x for x in g if x['id']=='herb-washbag'][0]
for i in ['herb-elan-blanc','herb-moda-noir','herb-parfum-tester-set']:
    if any(x['id']==i for x in keep) or not upd.get(i,{}).get('avail'): continue
    p=cat[i]; e=dict(tmpl)
    e.update(id=i,name=p['name'],price_usd=None,price_from_usd=num(upd[i]['new']),price_is_from=True,price_verified_at=ISO,
             why_we_picked_it=p['whyGift'],affiliate_url=p['buyUrl'],page_url=p['url'],description=p['description'],
             category=(p['categories'] or ['Beauty'])[0],recipient=p['recipients'],budget_tier='under-25',
             image_url='https://www.xmasgift.shop'+p['image'],tags=p.get('tags',[]),image_kind=p.get('image_kind','mood'))
    e['seller_note']=tmpl['seller_note']+" On 2026-11-28 the 15 ml sizes were in stock and the 100 ml bottle was listed as unavailable."
    keep.append(e); log['api_added_herb']+=1; changes.append(('api-add',i))
json.dump(keep,open(f'{ROOT}/api/gifts.json','w'),ensure_ascii=False,indent=2)
# ---------- 3. search-index.json
si=json.load(open(f'{ROOT}/search-index.json'))
for it in si['items']:
    m=re.match(r'/gifts/([^/]+)/',it.get('url',''))
    if m and m.group(1) in upd and it.get('type')=='gift':
        i=m.group(1); it['price']=num(upd[i]['new'])
        it['meta']=re.sub(r'(From )?\$[\d,]+(\.\d\d)?$',price_label(i),it['meta']); log['search_index']+=1
json.dump(si,open(f'{ROOT}/search-index.json','w'),ensure_ascii=False)
# ---------- 4. story-match + advisor catalog
sm=json.load(open(f'{ROOT}/data/story-match-catalog.json'))
for it in sm['products']:
    i=it['id']
    if i in upd:
        it['priceLabel']=price_label(i); it['sortPrice']=float(upd[i]['new']); log['story_match']+=1
json.dump(sm,open(f'{ROOT}/data/story-match-catalog.json','w'),ensure_ascii=False)
adv=open(f'{ROOT}/functions/_data/advisor-catalog.js').read()
def advrep(m):
    i=m.group(1)
    if i not in upd: return m.group(0)
    log['advisor']+=1
    return f'{{"id":"{i}"{m.group(2)}"p":"{price_label(i)}","pk":"{m.group(3)}","n":{float(upd[i]["new"])}'
adv=re.sub(r'\{"id":"([^"]+)"(.*?)"p":"[^"]*","pk":"([^"]*)","n":[\d.]+',advrep,adv)
open(f'{ROOT}/functions/_data/advisor-catalog.js','w').write(adv)
# ---------- 5. llms-full.txt / llms.txt
for fn in ['llms-full.txt','llms.txt']:
    s=open(f'{ROOT}/{fn}').read()
    def lrep(m):
        i=m.group(1)
        if i not in upd: return m.group(0)
        log[fn]+=1
        tail=' — currently out of stock' if not upd[i]['avail'] else ''
        return f'{m.group(0).split(" · ")[0]} · by {m.group(2)} · {price_label(i)} USD (checked {ISO}{tail})'
    s=re.sub(r'\(https://www\.xmasgift\.shop/gifts/([^/]+)/\) · by ([^·\n]+?) · (?:From )?\$[\d,.]+ USD \(checked 2026-\d\d-\d\d\)',lrep,s)
    open(f'{ROOT}/{fn}','w').write(s)
print(dict(log))
json.dump(changes,open(f'{MC}/data-changes.json','w'),indent=0)

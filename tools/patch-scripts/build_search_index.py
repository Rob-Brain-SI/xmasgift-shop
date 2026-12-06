# Build /data/search-slim.json from catalog.json (+ guides/brands/pages from search-index.json). Run after any catalog change.
import json,re,os
R='/workspace/audit-2026-11-28'
cat=json.load(open(f'{R}/catalog.json')); old=json.load(open(f'{R}/search-index.json'))
def thumb(p):
    img=p.get('image') or ''; b=re.sub(r'\.(jpg|jpeg|png|webp)$','',img)
    for s in ['-800.webp','-630.webp','-630.jpg','-800.jpg','.webp']:
        if os.path.exists(R+b+s): return b+s
    return img
def bn(b): return re.sub(r'\s*\(.*?\)','',b).strip()
items=[]
for p in cat['products']:
    d=re.sub(r'\s+',' ',p.get('description') or '').strip()
    price=p['priceUSD'] if p['priceUSD'] is not None else p['priceFromUSD']
    e={'t':'gift','id':p['id'],'n':p['name'],'u':f"/gifts/{p['id']}/",'b':bn(p['brand']),'c':p['categories'],'r':[x.replace('-',' ') for x in p.get('recipients',[])],
       'tg':p.get('tags',[]),'w':p.get('whyGift') or '','x':d[:320],'i':thumb(p)}
    if price is not None: e['p']=price
    if p['priceUSD'] is None and p['priceFromUSD'] is not None: e['pf']=1
    if p.get('priceCheckedAt'): e['pc']=p['priceCheckedAt']
    if p.get('available') is False: e['oos']=1
    if p.get('imageIsMood'): e['m']=1
    if p.get('earning'): e['e']=1
    if p.get('instantDelivery'): e['ins']=1
    if p.get('preLoved'): e['pre']=1
    e['sw']=p.get('sortWeight',0)
    items.append(e)
for it in old['items']:
    if it['type']=='gift': continue
    items.append({'t':it['type'],'n':it['title'],'u':it['url'],'x':(it.get('text') or '')[:260],'c':it.get('categories',[]),'m':it.get('meta','')})
out={'v':'2026-11-28','n_gifts':len(cat['products']),'categories':old['categories'],'items':items}
json.dump(out,open(f'{R}/data/search-slim.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(items),os.path.getsize(f'{R}/data/search-slim.json'))

import re,json,os,glob
R='/workspace/audit-2026-11-28'; ID='viator-gift-card'
def rw(p,f):
    s=open(p).read(); t=f(s)
    if t!=s: open(p,'w').write(t); print('edit',p.replace(R+'/',''))
# --- JSON files
c=json.load(open(f'{R}/catalog.json'))
c['products']=[p for p in c['products'] if p['id']!=ID]
for g in c['guides']:
    if g.get('products'): g['products']=[x for x in g['products'] if x!=ID]
    for sec in (g.get('sections') or []):
        if isinstance(sec,dict) and sec.get('products'): sec['products']=[x for x in sec['products'] if x!=ID]
json.dump(c,open(f'{R}/catalog.json','w'),ensure_ascii=False,indent=2); print('catalog',len(c['products']))
si=json.load(open(f'{R}/search-index.json')); n=len(si['items'])
si['items']=[i for i in si['items'] if ID not in json.dumps(i)]; print('search-index removed',n-len(si['items']))
json.dump(si,open(f'{R}/search-index.json','w'),ensure_ascii=False)
def strip_json(p):
    d=json.load(open(p))
    def walk(o):
        if isinstance(o,list): return [walk(x) for x in o if not (isinstance(x,dict) and (x.get('id')==ID or x.get('slug')==ID)) and x!=ID]
        if isinstance(o,dict): return {k:walk(v) for k,v in o.items() if k!=ID}
        return o
    d2=walk(d); json.dump(d2,open(p,'w'),ensure_ascii=False); print('json',p, ID in json.dumps(d2))
strip_json(f'{R}/data/story-match-catalog.json')
# advisor catalog JS: array of objects on line 4
def adv(s):
    m=re.search(r'export const CATALOG = (\[.*\]);',s,re.S)
    arr=json.loads(m.group(1)); arr=[x for x in arr if x.get('id')!=ID]
    return s[:m.start(1)]+json.dumps(arr,ensure_ascii=False,separators=(',',':'))+s[m.end(1):]
rw(f'{R}/functions/_data/advisor-catalog.js',adv)
# go-map
rw(f'{R}/functions/_lib/go-map.js',lambda s:re.sub(r'\n\s*"viator-gift-card":[^\n]*','',s))
# sitemap
rw(f'{R}/sitemap-0.xml',lambda s:re.sub(r'<url><loc>https://www.xmasgift.shop/gifts/viator-gift-card/</loc>.*?</url>','',s))
# md / txt
def mdrm(s): return '\n'.join(l for l in s.split('\n') if ID not in l)
for p in glob.glob(f'{R}/guides/*.md')+[f'{R}/llms-full.txt',f'{R}/llms.txt']: rw(p,mdrm)
# html
def html(s):
    s=re.sub(r'<article class="pick[^"]*" id="viator-gift-card">.*?</article>\s*','',s,flags=re.S)
    s=re.sub(r'<li><a href="#viator-gift-card">Viator Gift Card</a></li>','',s)
    s=re.sub(r',?\{"@type":"ListItem","position":\d+,"name":"Viator Gift Card","url":"[^"]*"\}','',s)
    s=re.sub(r',? ?\{"@type": "ListItem", "position":\d+, "name": "Viator Gift Card", "url": "[^"]*"\}','',s)
    return s
for p in glob.glob(f'{R}/**/*.html',recursive=True):
    if p.endswith('gifts/viator-gift-card/index.html'): continue
    rw(p,html)
os.system(f'rm -rf {R}/gifts/viator-gift-card {R}/images/viator/viator-gift-card*')

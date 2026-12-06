# Replace "See price" labels with neutral "View price at <Brand>" (no prices invented).
import re,glob,json,html,collections,os
R='/workspace/audit-2026-11-28/'
cat={p['id']:p for p in json.load(open(R+'catalog.json'))['products']}
def bname(i):
    b=cat[i]['brand'] if i in cat else None
    if not b: return None
    return re.sub(r'\s*\(.*?\)','',b).strip()
log=collections.Counter(); unknown=[]
for f in glob.glob(R+'**/*.html',recursive=True):
    s0=open(f).read(); s=s0
    rel=f[len(R):]
    m=re.match(r'gifts/([^/]+)/index.html',rel); page_id=m.group(1) if m else None
    def lab(pos,txt):
        back=s[max(0,pos-2500):pos]
        ids=re.findall(r'/(?:gifts|go)/([a-z0-9-]+)/',back)
        ids=[i for i in ids if i in cat]
        i=ids[-1] if ids else None
        if i is None:
            fwd=re.findall(r'/(?:gifts|go)/([a-z0-9-]+)/',s[pos:pos+800]); fwd=[x for x in fwd if x in cat]; i=fwd[0] if fwd else None
        return i
    out=[]; last=0
    for mm in re.finditer(r'(<span class="price price-see">|<p class="kx-card-price">)See price(</span>|</p>)',s):
        i=lab(mm.start(),mm.group(0)); b=bname(i) if i else None
        if not b: unknown.append((rel,mm.start())); b=None
        out.append(s[last:mm.start()]); out.append(mm.group(1)+('View price at '+html.escape(b,quote=False) if b else 'View price at the shop')+mm.group(2)); last=mm.end(); log['label']+=1
    out.append(s[last:]); s=''.join(out)
    if page_id and page_id in cat:
        b=html.escape(bname(page_id),quote=False)
        s,n=re.subn(r'<p class="side-price">See price</p>',f'<p class="side-price">View price at {b}</p>',s); log['side']+=n
        s,n=re.subn(r'<li>Price: See current price on the brand site</li>',f'<li>Price: no checked price yet; view the current price at {b}</li>',s); log['facts']+=n
    s,n=re.subn(r"We haven't verified a current price\. Tap the button to see today(?:'|&#39;)s price on ([^<]*?)(?:'|&#39;)s site\.",
                lambda m:"No checked price yet. The button opens "+re.sub(r'\s*\(.*?\)','',m.group(1).replace('&amp;','&')).replace('&','&amp;')+" with today&#39;s price.",s); log['note']+=n
    # inline JSON maps: "brand": "X", ... "price": "See price"
    def jrep(m):
        b=re.sub(r'\s*\(.*?\)','',m.group(2)); log['json']+=1
        return m.group(1)+'"price": "View price at '+b+'"'
    s=re.sub(r'("brand": "([^"]+)",[^{}]*?)"price": "See price"',jrep,s)
    # explanatory copy
    s=s.replace('we show "See price".','we show "View price at" and the shop name instead.').replace('you&#39;ll see "See price"','you&#39;ll see "View price at" and the shop name').replace("you'll see \"See price\"","you'll see \"View price at\" and the shop name").replace('(or "See price")','(or "View price at" the shop)').replace('we show “See price”','we show “View price at” and the shop name').replace('Prices for Zazzle say “See price” because we have not verified a current price.','Zazzle items say “View price at Zazzle” because we have not verified a current price.')
    if s!=s0: open(f,'w').write(s); log['files']+=1
print(dict(log)); print('unknown',len(unknown),unknown[:10])

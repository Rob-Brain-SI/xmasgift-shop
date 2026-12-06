# Sync "· by Brand · $X USD (checked DATE)" lines in guides/*.md, llms*.txt with catalog.json (newer check dates only).
import re,json,glob,collections
R='/workspace/audit-2026-11-28/'
cat={p['id']:p for p in json.load(open(R+'catalog.json'))['products']}
def fmt(n):
    n=float(n); return f'${int(round(n)):,}' if abs(n-round(n))<1e-9 else f'${n:,.2f}'
log=collections.Counter()
pat=re.compile(r'(\(https://www\.xmasgift\.shop/gifts/([^/]+)/\) · by [^·\n]+? · )((?:From )?\$[\d,.]+) USD \(checked (2026-\d\d-\d\d)([^)]*)\)')
for f in glob.glob(R+'guides/*.md')+[R+'llms-full.txt',R+'llms.txt']:
    s0=open(f).read()
    def rep(m):
        p=cat.get(m.group(2))
        if not p or not p.get('priceCheckedAt') or p['priceCheckedAt']<=m.group(4): return m.group(0)
        if p.get('priceUSD') is not None: lab=fmt(p['priceUSD'])
        elif p.get('priceFromUSD') is not None: lab='From '+fmt(p['priceFromUSD'])
        else: return m.group(0)
        tail=' — currently out of stock' if p.get('available') is False else ''
        log['upd']+=1
        return f"{m.group(1)}{lab} USD (checked {p['priceCheckedAt']}{tail})"
    s=pat.sub(rep,s0)
    if s!=s0: open(f,'w').write(s); log['files']+=1
print(dict(log))

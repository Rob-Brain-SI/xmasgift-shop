import json,re,os,html,collections,sys
sys.path.insert(0,'/workspace/handoff/audit-2026-11-28/scripts')
ROOT='/workspace/audit-2026-11-28'; MC='/workspace/handoff/audit-2026-11-28/merchant-checks'
upd=json.load(open(os.environ.get('UPD',f'{MC}/price-updates-extra-2026-11-28.json')))
cat={p['id']:p for p in json.load(open(f'{ROOT}/catalog.json'))['products']}
bak={p['id']:p for p in json.load(open('/workspace/backup-before-audit-2026-11-28/catalog.json'))['products']}
ISO='2026-11-28'; LONG='November 28, 2026'; SHORT='Nov 28, 2026'
MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December']
def short(iso):
    y,m,d=iso.split('-'); return f'{MONTHS[int(m)-1][:3]} {int(d)}, {y}'
def fmt(n):
    n=float(n); return '$'+f'{int(round(n)):,}' if abs(n-round(n))<1e-9 else f'${n:,.2f}'
def esc(s): return html.escape(s,quote=False)
def label_from_cat(p):
    if p['priceUSD'] is not None: return fmt(p['priceUSD'])
    if p['priceFromUSD'] is not None: return 'From '+fmt(p['priceFromUSD'])
    return None
def label(i):
    u=upd[i]; return ('From ' if u['kind']=='from' else '')+fmt(u['new'])
def herb_sizes(i):
    m={}
    for t,p,a,*_ in upd[i]['variants']:
        mm=re.fullmatch(r'(\d+) ?(mm|ml)',t.strip())
        if mm: m[f'{mm.group(1)} {mm.group(2)}']=(p,a)
    return m
log=collections.Counter(); mism=[]
def parse_price(txt):
    t=re.sub(r'<[^>]+>','',txt)
    m=re.search(r'\$([\d,]+(?:\.\d\d)?)',t)
    return float(m.group(1).replace(',','')) if m else None
def card_inner(i,old_inner):
    b=esc(cat[i]['brand'])+"'s"
    if i in upd:
        u=upd[i]; note=f'on {b} site, price checked {SHORT}'
        if u.get('cmp'): note+=f' (sale price; was {fmt(u["cmp"])})'
        s=f' <span class="price">{label(i)}</span> <span class="price-note">{note}</span>'
        if not u['avail']: s+=f' <span class="price-note price-oos">Currently out of stock (checked {SHORT})</span>'
        elif i.startswith('herb-') and any(not a for _,a in herb_sizes(i).values()):
            gone=[k for k,(p,a) in herb_sizes(i).items() if not a]
            s+=f' <span class="price-note">{", ".join(gone)} listed as unavailable on {SHORT}; other sizes in stock</span>'
        return s+' '
    p=cat[i]; lab=label_from_cat(p)
    if lab is None or p['priceCheckedAt'] is None:
        return None
    return f' <span class="price">{lab}</span> <span class="price-note">on {b} site, price checked {short(p["priceCheckedAt"])}</span> '
GENERIC_NOTE=re.compile(r"^(on [^<]*?(?:'s|'|&#39;s|&#39;|&#x27;s|&#x27;) site|on the brand(?:'s|&#39;s|&#x27;s) site)(, (prices checked |price checked )?(November|Nov) \d{1,2}, 2026)?( \(sale price; was \$[\d,.]+\))?$")
def fix_pick_prices(s,path):
    out=[];pos=0
    for m in re.finditer(r'<p class="pick-price">(.*?)</p>',s,re.S):
        start=m.start()
        back=s[max(0,start-4000):start]
        bi=max(back.rfind('<div class="pick-body">'),back.rfind('<article'))
        seg=back[bi:] if bi>=0 else back[-1500:]
        ids=re.findall(r'href="/gifts/([^/"]+)/"',seg)
        if not ids:
            fw=re.search(r'href="/gifts/([^/"]+)/"',s[m.end():m.end()+1500]); ids=[fw.group(1)] if fw else []
        if not ids or ids[-1] not in cat: continue
        i=ids[-1]; inner=m.group(1)
        notes=re.findall(r'<span class="price-note[^"]*">(.*?)</span>',inner,re.S)
        special=[n for n in notes if not GENERIC_NOTE.match(n.strip()) and 'Listed as unavailable' not in n]
        if 'price-see' in inner and i not in upd: continue
        oldp=parse_price(inner)
        if i in upd:
            if special and not i.startswith(('wild-one','fma-','sharperimage-')): 
                # keep special wording but refresh price + dates
                new=re.sub(r'(<span class="price">)[^<]*(</span>)',r'\g<1>'+label(i)+r'\2',inner,1)
                new=re.sub(r'(November|Nov) \d{1,2}, 2026',SHORT,new)
                log['pick_special_refreshed']+=1
            else:
                new=card_inner(i,inner); log['pick_updated']+=1
        else:
            exp=cat[i]['priceUSD'] if cat[i]['priceUSD'] is not None else cat[i]['priceFromUSD']
            if exp is None or oldp is None or abs(oldp-exp)<0.005: continue
            if special: continue
            new=card_inner(i,inner)
            if new is None: continue
            mism.append((path,i,oldp,exp)); log['pick_mismatch_fixed']+=1
        out.append(s[pos:m.start(1)]); out.append(new); pos=m.end(1)
    out.append(s[pos:]); return ''.join(out)
def fix_kx(s):
    def rep(m):
        back=s[max(0,m.start()-2500):m.start()]
        ids=re.findall(r'href="/gifts/([^/"]+)/"',back)
        if not ids or ids[-1] not in upd: return m.group(0)
        log['kx_updated']+=1
        return f'{m.group(1)}{label(ids[-1])}{m.group(3)}'
    return re.sub(r'(<p class="kx(?:-hero)?-card-price">)([^<]*)(</p>)',rep,s)
def fix_buttons(s):
    def rep(m):
        tag=m.group(0); pid=re.search(r'data-pid="([^"]+)"',tag)
        if not pid or pid.group(1) not in upd: return tag
        log['btn']+=1
        return re.sub(r'data-price="[^"]*"',f'data-price="{float(upd[pid.group(1)]["new"]):g}"',tag)
    return re.sub(r'<button[^>]*data-pid="[^"]+"[^>]*>',rep,s)
def fix_inline_json(s):
    def rep(m):
        i=m.group(1)
        if i not in upd: return m.group(0)
        log['inline_json']+=1
        return f'{m.group(0)[:m.start(2)-m.start(0)]}"{label(i)}"{m.group(0)[m.end(2)-m.start(0):m.start(3)-m.start(0)]}{float(upd[i]["new"]):g}'
    return re.sub(r'"id": "([^"]+)", "title": "[^"]*", "brand": "[^"]*", "price": ("[^"]*"), "n": ([\d.]+)',rep,s)
def fix_product_page(s,i):
    u=upd[i]; b=esc(cat[i]['brand'])+"'s"
    sale=f' Sale price that day (the store showed {fmt(u["cmp"])} as the former price).' if u.get('cmp') else ''
    if not u['avail']:
        note=f'Listed as out of stock on {b} site on {LONG}. Please check the shop before you buy.'
    else:
        note=f'Price on {b} site, checked {LONG}.{sale} Prices can change, so please check the current price before you buy.'
    s=re.sub(r'(<p class="product-price">\s*<span class="price">)[^<]*(</span>\s*<span class="price-note">).*?(</span>)',lambda m:m.group(1)+label(i)+m.group(2)+note+m.group(3),s,1,flags=re.S)
    s=re.sub(r'(<p class="side-price">)[^<]*(</p>)',lambda m:m.group(1)+label(i)+m.group(2),s,1)
    sizes=herb_sizes(i) if i.startswith('herb-') else {}
    def factrep(m):
        det=''
        if len(sizes)>1:
            det=' ('+'; '.join(f'{k} {fmt(p)}' for k,(p,a) in sorted(sizes.items(),key=lambda x:x[1][0]))+')'
        extra=''
        if not u['avail']: extra=' Listed as out of stock that day.'
        elif sizes and any(not a for p,a in sizes.values()):
            extra=' '+', '.join(k for k,(p,a) in sizes.items() if not a)+' listed as unavailable that day; the other sizes were in stock.'
        sl=f' Sale price; the store showed {fmt(u["cmp"])} as the former price.' if u.get('cmp') else ''
        return f'<li>Price: {label(i)}{det} on {b} site (checked {LONG}).{sl}{extra}</li>'
    s=re.sub(r'<li>Price: .*?</li>',factrep,s,1,flags=re.S)
    # Herb availability seller-note
    if i.startswith('herb-'):
        gone=[k for k,(p,a) in sizes.items() if not a]
        s=re.sub(r'(<strong>Availability: </strong>).*?(</p>)',lambda m:m.group(1)+(f'On {LONG}, Herb World listed the {", ".join(gone)} size as unavailable; the other sizes were in stock. Please check the product page before you order.' if gone else f'On {LONG}, every size was in stock on Herb World\'s site.')+m.group(2),s,flags=re.S)
        # size prices in descriptions e.g. "100 ml bottle ($137)"
        def szrep(m):
            k=f'{m.group(2)} {m.group(3)}'
            if k in sizes: return m.group(1)+fmt(sizes[k][0]).lstrip('$')
            return m.group(0)
        s=re.sub(r'(\b(\d+) ?(mm|ml)\b[^$;()<]{0,25}?\(?\$)([\d,]+)',szrep,s)
    # JSON-LD offers
    def ldrep(m):
        t=m.group(0)
        if '"Product"' not in t: return t
        t=re.sub(r'("price":\s*)"?[\d.]+"?',lambda x:x.group(1)+f'{float(u["new"]):g}',t)
        t=re.sub(r'("lowPrice":\s*)"?[\d.]+"?',lambda x:x.group(1)+f'{float(u["new"]):g}',t)
        t=re.sub(r'schema.org/(InStock|OutOfStock)','schema.org/'+('InStock' if u['avail'] else 'OutOfStock'),t)
        return t
    s=re.sub(r'<script type="application/ld\+json">.*?</script>',ldrep,s,flags=re.S)
    log['product_page']+=1
    return s
for dp,dn,fn in os.walk(ROOT):
    if '.wrangler' in dp or '/functions' in dp: continue
    for f in fn:
        if not f.endswith('.html'): continue
        p=os.path.join(dp,f); s0=open(p).read(); s=s0
        rel=os.path.relpath(p,ROOT)
        m=re.match(r'gifts/([^/]+)/index.html$',rel)
        if m and m.group(1) in upd: s=fix_product_page(s,m.group(1))
        s=fix_pick_prices(s,rel); s=fix_kx(s); s=fix_buttons(s); s=fix_inline_json(s)
        if s!=s0: open(p,'w').write(s); log['files']+=1
print(dict(log)); json.dump(mism,open(f'{MC}/card-mismatches-extra.json','w'),indent=0)
print('mismatch sample',mism[:15])

#!/usr/bin/env python3
"""Phase 4: swap official USA Heritage Craft ads into pages + data; add permitted logos."""
import re,json,os,html
ROOT='/workspace/audit-2026-11-28'
OFFICIAL={
 'uhc-lincoln-brief':'The Lincoln Brief',
 'uhc-expedition':'The Expedition',
 'uhc-heritage-dispatch':'The Heritage Dispatch',
 'uhc-monroe-tote':'The Monroe Tote',
 'uhc-madison-petite':'The Madison Petite',
 'uhc-franklin-courier':'The Franklin Courier',
 'uhc-pioneer-pack':'The Pioneer Pack',
 'uhc-madison-carryall':'The Madison Carryall',
 'uhc-shield-maiden':'The Shield Maiden',
}
ALT=lambda name: 'Official USA Heritage Craft image: %s.'%name
CREDIT=lambda slug: 'Image: <a href="/go/%s/" rel="sponsored nofollow noopener" target="_blank">USA Heritage Craft</a>'%slug
PIC_PAGE='''<picture><source sizes="(max-width: 760px) 92vw, 420px" srcset="/images/usa-heritage-craft/{s}-800.webp 800w, /images/usa-heritage-craft/{s}.webp 1600w" type="image/webp"/><img alt="{alt}" decoding="async" height="1600" sizes="(max-width: 760px) 92vw, 420px" src="/images/usa-heritage-craft/{s}.jpg" srcset="/images/usa-heritage-craft/{s}-800.jpg 800w, /images/usa-heritage-craft/{s}.jpg 1600w" width="1600"/></picture>'''
PIC_CARD='''<picture><source sizes="(max-width: 760px) 92vw, 280px" srcset="/images/usa-heritage-craft/{s}-800.webp 800w, /images/usa-heritage-craft/{s}.webp 1600w" type="image/webp"/><img alt="{alt}" decoding="async" height="800" loading="lazy" sizes="(max-width: 760px) 92vw, 280px" src="/images/usa-heritage-craft/{s}-800.jpg" srcset="/images/usa-heritage-craft/{s}-800.jpg 800w, /images/usa-heritage-craft/{s}.jpg 1600w" width="800"/></picture>'''

def picture(kind, slug):
    alt=html.escape(ALT(OFFICIAL[slug]), quote=True)
    return (PIC_PAGE if kind=='page' else PIC_CARD).format(s=slug, alt=alt)

def sub_pictures(s, slug, kind_guess=None):
    """Replace any existing picture/img block that points at this slug's image files."""
    alt=html.escape(ALT(OFFICIAL[slug]), quote=True)
    def repl(m):
        block=m.group(0)
        # product page uses 420px sizes; cards 280px
        is_page=('420px' in block) or ('height="864"' in block) or ('height="1152"' in block) or ('height="1600"' in block and '420px' in block)
        if 'product-media' in s[max(0,m.start()-400):m.start()]:
            is_page=True
        return picture('page' if is_page else 'card', slug)
    # picture elements
    s=re.sub(r'<picture><source[^>]*usa-heritage-craft/%s[^>]*>.*?</picture>'%re.escape(slug), repl, s, flags=re.S)
    # bare img (some official cards)
    s=re.sub(r'<img([^>]*?)src="/images/usa-heritage-craft/%s[^"]*"([^>]*)/>'%re.escape(slug),
             lambda m: picture('card', slug) if '280px' in (m.group(0)+s[max(0,m.start()-200):m.start()]) or True else picture('card', slug),
             s)
    return s

def fix_pick_art(s, slug):
    # loosen pick-art classes for official: drop has-mood mood-tag, add has-official
    def art(m):
        tag=m.group(0)
        if slug not in tag and ('href="/gifts/%s/"'%slug) not in tag:
            return tag
        tag=tag.replace(' has-mood','').replace(' mood-tag','').replace('has-mood ','').replace('mood-tag ','')
        if 'has-official' not in tag:
            tag=tag.replace('has-img','has-img has-official')
        return tag
    s=re.sub(r'<a[^>]*class="pick-art[^"]*"[^>]*>', art, s)
    # drop mood-badge immediately after the picture of this product (inside the article or pick-art)
    # safer: remove mood-badge that sits next to this product's image
    s=re.sub(r'(/images/usa-heritage-craft/%s[^<]+</picture>)\s*<span class="mood-badge">Mood image</span>'%re.escape(slug), r'\1', s)
    return s

def fix_product_page(s, slug):
    s=s.replace('product-media product-media--mood','product-media product-media--official')
    # credit
    s=re.sub(r'<p class="product-image-credit">Mood image — not the actual product\. <a href="/go/%s/"[^>]*>See real photos on USA Heritage Craft\'s site</a>\.</p>'%re.escape(slug),
             '<p class="product-image-credit">%s</p>'%CREDIT(slug), s)
    # already-official shield maiden credit stays (same wording)
    # about paragraph
    s=s.replace('Mood image — not the actual product. <a href="/usa-heritage-craft/">See all of our USA Heritage Craft gift ideas</a>',
                'Image: USA Heritage Craft. <a href="/usa-heritage-craft/">See all of our USA Heritage Craft gift ideas</a>')
    return s

def fix_kx_card(s, slug):
    name=OFFICIAL[slug]
    alt=html.escape(ALT(name), quote=True)
    def repl(m):
        return (m.group(1) + '<img src="/images/kx/%s-640.webp" alt="%s" width="640" height="640"%s>'%(slug, alt, m.group(2)))
    s=re.sub(
        r'(<a class="kx-card-media" href="/gifts/%s/"[^>]*>)<img src="/images/kx/%s-640.webp" alt="[^"]*" width="(?:600|640)" height="(?:600|640)"([^>]*)>(?:<span class="kx-mood">Mood image</span>)?'%(re.escape(slug), re.escape(slug)),
        repl, s)
    s=s.replace('<a class="kx-card-media" href="/gifts/%s/"'%slug,
                '<a class="kx-card-media kx-official" href="/gifts/%s/"'%slug)
    return s

def walk_html():
    n=0
    for dp,dn,fn in os.walk(ROOT):
        if '.wrangler' in dp or 'node_modules' in dp: continue
        for f in fn:
            if not f.endswith('.html'): continue
            p=os.path.join(dp,f)
            s=open(p).read(); o=s
            for slug in OFFICIAL:
                if slug not in s: continue
                s=sub_pictures(s, slug)
                s=fix_pick_art(s, slug)
                s=fix_product_page(s, slug)
                s=fix_kx_card(s, slug)
            if s!=o:
                open(p,'w').write(s); n+=1
    print('html files updated',n)

def catalog():
    c=json.load(open(os.path.join(ROOT,'catalog.json')))
    for p in c['products']:
        if p['id'] in OFFICIAL:
            p['imageIsMood']=False
            p['image_kind']='official'
    note="2026-11-28 (phase 4): Official USA Heritage Craft product ads (UpPromote, unaltered except resize/compress) replaced mood images on 9 bags. Logo added on the brand page. Frontier Duffel, Voyager Duffel and Leather Conditioner stay mood-only (no official ad provided)."
    if not any('phase 4' in n for n in c['notes']):
        c['notes'].append(note)
    json.dump(c, open(os.path.join(ROOT,'catalog.json'),'w'), ensure_ascii=False, indent=2)
    api=json.load(open(os.path.join(ROOT,'api/gifts.json')))
    for e in api:
        if e.get('id') in OFFICIAL:
            e['image_kind']='official'
    json.dump(api, open(os.path.join(ROOT,'api/gifts.json'),'w'), ensure_ascii=False, indent=2)
    print('catalog+api')

def json_blobs():
    # kx-data on homepage
    p=os.path.join(ROOT,'index.html')
    s=open(p).read()
    st=s.find('<script type="application/json" id="kx-data">')
    if st>=0:
        a=st+len('<script type="application/json" id="kx-data">'); b=s.find('</script>',a)
        d=json.loads(s[a:b])
        for k,v in d.items():
            if k in OFFICIAL:
                v['mood']=False
        s=s[:a]+json.dumps(d, ensure_ascii=False)+s[b:]
        open(p,'w').write(s)
        print('kx-data', sum(1 for k in d if k in OFFICIAL))
    # advisor
    ap=os.path.join(ROOT,'functions/_data/advisor-catalog.js')
    t=open(ap).read()
    # compact objects; flip mood:true→false when id is official (nearby)
    def adv(m):
        block=m.group(0)
        oid=re.search(r'"id":"([^"]+)"', block)
        if oid and oid.group(1) in OFFICIAL:
            block=block.replace('"mood":true','"mood":false')
        return block
    t2=re.sub(r'\{"id":"uhc-[^"]+".*?\}', adv, t)
    if t2!=t:
        open(ap,'w').write(t2); print('advisor')
    # story-match
    sm=os.path.join(ROOT,'data/story-match-catalog.json')
    d=json.load(open(sm))
    ch=0
    items=d.get('products') or d.get('items') or []
    for it in items:
        i=it.get('id') or it.get('pid')
        if i in OFFICIAL:
            if 'mood' in it: it['mood']=False
            if 'imageIsMood' in it: it['imageIsMood']=False
            ch+=1
    json.dump(d, open(sm,'w'), ensure_ascii=False, separators=(',',':') if d.get('generated') else (',',': '))
    # actually keep pretty if it was pretty? file was one line earlier. fine.
    print('story-match',ch)

def brand_pages():
    # UHC hub intro
    p=os.path.join(ROOT,'usa-heritage-craft/index.html')
    s=open(p).read()
    # feature figure: use official lincoln + credit; add logo banner in copy
    # current figcaption mood text
    s=re.sub(
        r'(<figure class="wild-feature-media">).*?(</figure>)',
        r'\1'+picture('page','uhc-lincoln-brief')+r'<figcaption>'+CREDIT('uhc-lincoln-brief')+' (The Lincoln Brief).</figcaption>\2',
        s, count=1, flags=re.S)
    banner='''<p class="official-banner" data-official="usa-heritage-craft"><a href="/go/usa-heritage-craft/" rel="sponsored nofollow noopener" target="_blank" aria-label="Shop USA Heritage Craft (opens USA Heritage Craft in a new tab)"><img src="/images/official/usa-heritage-craft/logo-color.jpg" srcset="/images/official/usa-heritage-craft/logo-color-400.jpg 400w, /images/official/usa-heritage-craft/logo-color.jpg 1000w, /images/official/usa-heritage-craft/logo-color-1600.jpg 1600w" sizes="(max-width: 760px) 72vw, 280px" width="1000" height="667" alt="USA Heritage Craft" decoding="async"></a><small>Official USA Heritage Craft logo, shown unaltered.</small></p>'''
    if 'data-official="usa-heritage-craft"' not in s:
        s=s.replace('<div class="btn-row">', banner+'\n<div class="btn-row">', 1)
    s=s.replace('Mood images on this page are editorial and are not the actual products.',
                'Nine bags below use official USA Heritage Craft images, shown unaltered. The Frontier Duffel, Voyager Duffel and Leather Conditioner use mood images, which are editorial and are not the actual products.')
    open(p,'w').write(s)
    print('uhc brand page')

    # brands directory logos
    bp=os.path.join(ROOT,'brands/index.html')
    b=open(bp).read()
    def row(name, ident, logo_html):
        nonlocal b
        b=re.sub(
            r'(<article class="brand-row"[^>]*id="%s">)\s*<div aria-hidden="true" class="brand-monogram">[^<]*</div>'%ident,
            r'\1 '+logo_html, b, count=1)
    uhc='<div class="brand-logo"><a href="/usa-heritage-craft/" aria-label="USA Heritage Craft logo"><img src="/images/official/usa-heritage-craft/logo-color-400.jpg" width="400" height="267" alt="USA Heritage Craft" decoding="async" loading="lazy"></a></div>'
    mb='<div class="brand-logo brand-logo-light"><a href="/future-world/" aria-label="Makeblock logo"><img src="/images/official/makeblock/logo-400.png" width="400" height="92" alt="Makeblock" decoding="async" loading="lazy"></a></div>'
    row('USA Heritage Craft','usa-heritage-craft',uhc)
    # confirm id
    if 'id="usa-heritage-craft"' not in b:
        # find actual id
        m=re.search(r'<article class="brand-row"[^>]*>\s*<div aria-hidden="true" class="brand-monogram">U</div>\s*<div class="brand-info">\s*<h2>USA Heritage Craft</h2>',b)
        print('uhc row?', bool(m), re.findall(r'id="[^"]*heritage[^"]*"',b))
    row('Makeblock','makeblock',mb)
    open(bp,'w').write(b)
    print('brands directory', 'brand-logo' in open(bp).read())

    # future-world Makeblock logo in featured robotics header
    fp=os.path.join(ROOT,'future-world/index.html')
    f=open(fp).read()
    banner='''<p class="official-banner" data-official="makeblock"><a href="/go/makeblock/" rel="sponsored nofollow noopener" target="_blank" aria-label="Shop Makeblock (opens Makeblock in a new tab)"><img src="/images/official/makeblock/logo.png" srcset="/images/official/makeblock/logo-400.png 400w, /images/official/makeblock/logo.png 800w, /images/official/makeblock/logo-1600.png 1600w" sizes="(max-width: 760px) 70vw, 240px" width="800" height="184" alt="Makeblock" decoding="async"></a><small>Official Makeblock logo, shown unaltered.</small></p>'''
    if 'data-official="makeblock"' not in f:
        f=f.replace('<p>Three Makeblock kits to assemble and code, plus the INFFNI Rover X1 — an editorial look at a wheel-leg quadruped that is still in pre-sale.</p>',
                    '<p>Three Makeblock kits to assemble and code, plus the INFFNI Rover X1 — an editorial look at a wheel-leg quadruped that is still in pre-sale.</p>\n'+banner, 1)
        open(fp,'w').write(f)
        print('future-world logo')
    else:
        print('future-world already')

if __name__=='__main__':
    walk_html()
    catalog()
    json_blobs()
    brand_pages()

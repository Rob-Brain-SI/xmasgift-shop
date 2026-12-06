import json,re,os,csv
ROOT='/workspace/audit-2026-11-28'; os.chdir(ROOT)
rows=[x for x in csv.DictReader(open('/workspace/xmasgift-outreach/removal-list-2026-11-28.csv')) if x['decision']=='remove' and x['slug']]
slugs=[x['slug'] for x in rows]; SS=set(slugs)
G='/guides/'
BR_TARGET={'Bearaby':G+'cozy-gifts/','Bombas':G+'cozy-gifts/','Darn Tough':G+'gifts-for-outdoor-lovers/','Fable Pets':G+'gifts-for-pet-lovers/','Fly By Jing':G+'gifts-for-home-cooks/','Jacobsen Salt Co.':G+'gifts-for-home-cooks/',"L'OCCITANE":G+'gifts-for-mom/','Loop Earplugs':G+'stocking-stuffers-under-50/','Ridge':G+'tech-gifts-that-arent-boring/','TRUFF':G+'gifts-for-home-cooks/','The Foggy Dog':G+'luxury-gifts-for-dogs-and-cats/','Universal Yums':G+'subscription-box-gifts/','Vinebox':G+'stocking-stuffers-for-adults/','Yoto':G+'screen-free-gifts-for-kids/'}
OVR={'bearaby-gift-card':G+'last-minute-digital-gifts/','fbj-gift-card':G+'last-minute-digital-gifts/','fbj-dog-cat-toy':G+'gifts-for-pet-lovers/','fable-bully-sticks':G+'gifts-for-dogs/','fable-ball-3':G+'gifts-for-dogs/','fable-magic-leash':G+'gifts-for-dogs/','fable-personalized-bowl':G+'gifts-for-dogs/','fable-flora-wand':G+'gifts-for-cats/','fable-pearl-toys':G+'gifts-for-cats/','fbj-advent':G+'stocking-stuffers-for-adults/','bearaby-nappling':G+'gifts-for-new-parents/','loop-engage-kids':G+'gifts-for-kids-8-12/','loop-halo':G+'gifts-for-new-parents/','loop-dream':G+'cozy-gifts/','ridge-keycase':G+'gifts-for-car-lovers/','yoto-player-harry-potter':G+'gifts-for-kids-8-12/','yoto-mini-4':G+'gifts-for-toddlers/','yoto-mini-starter':G+'gifts-for-toddlers/','vinebox-gratitude-thank-you':G+'gifts-for-teachers-neighbors-mail-carrier/','vinebox-12-nights-of-wine':G+'gifts-for-people-who-have-everything/','darn-tough-womens-hiker-micro-crew':G+'gifts-for-outdoor-lovers/','foggy-cranberry-velvet-stocking':G+'luxury-gifts-for-dogs-and-cats/','ridge-wallet-founder':G+'gifts-for-dad-under-100/','ridge-wallet-power-bank':G+'tech-gifts-that-arent-boring/','ridge-power-bank':G+'tech-gifts-that-arent-boring/'}
BRSLUG={'Bearaby':'bearaby','Bombas':'bombas','Darn Tough':'darn-tough','Fable Pets':'fable-pets','Fly By Jing':'fly-by-jing','Jacobsen Salt Co.':'jacobsen-salt',"L'OCCITANE":'loccitane','Loop Earplugs':'loop','Ridge':'ridge','TRUFF':'truff','The Foggy Dog':'the-foggy-dog','Universal Yums':'universal-yums','Vinebox':'vinebox','Yoto':'yoto'}
target={x['slug']:OVR.get(x['slug'],BR_TARGET[x['brand']]) for x in rows}
for t in set(target.values()): assert os.path.exists(ROOT+t+'index.html'),t
json.dump(target,open('/workspace/handoff/audit-2026-11-28/merchant-checks/phase3-redirect-targets.json','w'),indent=1)
BRK=set(BRSLUG.values())|{'jacobsen-salt','fable-pets'}
REMOVED_BRANDS=set(BRSLUG)
# ---- catalog.json
c=json.load(open('catalog.json'))
n0=len(c['products']); c['products']=[p for p in c['products'] if p['id'] not in SS]
c['brands']=[b for b in c['brands'] if b['name'] not in REMOVED_BRANDS]
for g in c['guides']:
    if isinstance(g.get('products'),list): g['products']=[i for i in g['products'] if i not in SS]
print('catalog',n0,'->',len(c['products']),'brands',len(c['brands']))
json.dump(c,open('catalog.json','w'),ensure_ascii=False,indent=2)
# ---- api/gifts.json
g=json.load(open('api/gifts.json')); n=len(g); g=[x for x in g if x['id'] not in SS]; print('api',n,'->',len(g)); json.dump(g,open('api/gifts.json','w'),ensure_ascii=False,indent=2)
# ---- story-match
sm=json.load(open('data/story-match-catalog.json')); n=len(sm['products']); sm['products']=[p for p in sm['products'] if p['id'] not in SS]
for k in ('featuredDefault','luxurySpotlight','excludedUnavailable'): sm[k]=[i for i in sm[k] if i not in SS]
sm['count']=len(sm['products'])+0 if False else sm['count']-(n-len(sm['products'])); print('story-match',n,'->',len(sm['products'])); json.dump(sm,open('data/story-match-catalog.json','w'),ensure_ascii=False)
# ---- advisor catalog
adv=open('functions/_data/advisor-catalog.js').read(); a0=len(re.findall(r'\{"id":"',adv))
adv_new=re.sub(r'\{"id":"(%s)",.*?\}(?=,\{"id":"|\])'%'|'.join(map(re.escape,slugs)),'',adv,flags=re.S)
print('advisor entries',a0,'-> ?')
# ---- shipping cutoffs
for f,js in (('data/shipping-cutoffs.json',False),):
    d=json.load(open(f)); 
    for b in list(d['brands']):
        if b in REMOVED_BRANDS: del d['brands'][b]
    json.dump(d,open(f,'w'),ensure_ascii=False,indent=2)
s=open('functions/_data/shipping-cutoffs.js').read(); i=s.index('= ')+2; d=json.loads(s[i:].rstrip().rstrip(';'))
for b in list(d['brands']):
    if b in REMOVED_BRANDS: del d['brands'][b]
open('functions/_data/shipping-cutoffs.js','w').write(s[:i]+json.dumps(d,ensure_ascii=False)+';\n')
# ---- sitemap
sm_=open('sitemap-0.xml').read(); u0=sm_.count('<url>')
sm_=re.sub(r'<url>\s*<loc>https://www\.xmasgift\.shop/gifts/(?:%s)/</loc>.*?</url>\s*'%'|'.join(map(re.escape,slugs)),'',sm_,flags=re.S)
print('sitemap',u0,'->',sm_.count('<url>')); open('sitemap-0.xml','w').write(sm_)
# ---- go-map
gm=open('functions/_lib/go-map.js').read().split('\n'); out=[]; rm=0
for l in gm:
    m=re.match(r'\s*"([^"]+)":',l)
    if m and (m.group(1) in SS or m.group(1) in BRK): rm+=1; continue
    out.append(l)
open('functions/_lib/go-map.js','w').write('\n'.join(out)); print('go-map removed',rm)
# ---- _redirects
rd=open('_redirects').read().split('\n'); out=[]; rm=0
brtarget={BRSLUG[b]:t for b,t in BR_TARGET.items()}
for l in rd:
    p=l.split()
    if len(p)>=2:
        m=re.match(r'/(?:go|gifts)/([^/]+)/?$',p[0])
        if m and (m.group(1) in SS or m.group(1) in BRK): rm+=1; continue
        # retarget redirects whose target is a removed page
        tm=re.match(r'/gifts/([^/]+)/?$',p[1])
        if tm and tm.group(1) in SS:
            p[1]=target[tm.group(1)]; l='  '.join([p[0],p[1]]+p[2:]); 
    out.append(l)
new=['','# phase3 2026-11-28 — products from declined affiliate programs removed (301 to the most relevant guide)']
for s_ in slugs:
    for src in (f'/gifts/{s_}/',f'/gifts/{s_}',f'/go/{s_}/',f'/go/{s_}'): new.append(f'{src}  {target[s_]}  301')
for b,s_ in BRSLUG.items():
    for src in (f'/go/{s_}/',f'/go/{s_}'): new.append(f'{src}  {BR_TARGET[b]}  301')
    new.append(f'/brands/#{s_}'.replace('/brands/#','/brands/#') ) if False else None
txt='\n'.join(out).rstrip('\n')+'\n'+'\n'.join(x for x in new if x is not None)+'\n'
open('_redirects','w').write(txt); print('redirect lines removed',rm,'added',len([x for x in new if x.startswith('/')]))
open('/tmp/adv_new.js','w').write(adv_new)

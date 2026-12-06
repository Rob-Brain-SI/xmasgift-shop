#!/usr/bin/env python3
"""Generate the Black Friday / Cyber Monday promo banner + deals blocks from data/deals.json.
Run BEFORE every deploy:  python3 build_deals.py [ROOT]   (NOW=2026-12-02T10:00:00-05:00 to simulate a date)
Deals whose end date has passed are omitted from the generated HTML; scripts/deals.js hides them client-side too.
Idempotent: replaces everything between <!--deals-*:start--> and <!--deals-*:end--> markers."""
import json,re,sys,os,html,datetime
ROOT=sys.argv[1] if len(sys.argv)>1 else '/workspace/audit-2026-11-28'
D=json.load(open(f'{ROOT}/data/deals.json'))
now=datetime.datetime.fromisoformat(os.environ['NOW']) if os.environ.get('NOW') else datetime.datetime.now(datetime.timezone.utc)
if now.tzinfo is None: now=now.replace(tzinfo=datetime.timezone.utc)
def alive(end): return datetime.datetime.fromisoformat(end)>=now
DEF=D['default_end']; E=lambda s: html.escape(s,quote=True)
GO={'wild-one':'wild-one','sharper-image':'sharperimage','usa-heritage-craft':'usa-heritage-craft','hund-haus':'hund-haus','found-my-animal':'found-my-animal','zazzle':'zazzle'}
MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
def endtxt(x):
    if x['end']:
        d=datetime.datetime.fromisoformat(x['end']); return f"Brand says it ends {MON[d.month-1]} {d.day}. "+E(x['end_note'] or '')
    return "No end date published. "+E(D['default_end_note'])
def card(x,compact=False):
    end=x['end'] or DEF
    q=''.join(f'<li>“{E(t)}”</li>' for t in x['quotes'])
    code=f'<p class="deal-code">Code published by the brand: <strong>{E(x["code"])}</strong></p>' if x.get('code') else ''
    note=f'<p class="deal-fine">{E(x["note"])}</p>' if x.get('note') else ''
    src=x['source']; host=re.sub(r'^https?://(www\.)?','',src).rstrip('/')
    shop=''
    if x['id'] in GO: shop=f'<a class="btn btn-red btn-sm" href="/go/{GO[x["id"]]}/" rel="sponsored nofollow noopener" target="_blank">Shop {E(x["brand"])} →</a> '
    return (f'<article class="deal-now" data-deal-end="{E(end)}" id="sale-{E(x["id"])}"><h3>{E(x["brand"])}</h3>'
            f'<ul class="deal-quotes">{q}</ul>{code}<p class="deal-end">{endtxt(x)}</p>{note}'
            f'<p class="deal-actions-row">{shop}<a class="deal-src" href="{E(src)}" rel="nofollow noopener" target="_blank">Source: {E(host)} (read Nov 28, 2026)</a></p></article>')
live=[x for x in D['deals'] if alive(x['end'] or DEF)]
earn=[x for x in live if x['tier']=='earning']; other=[x for x in live if x['tier']!='earning']
banner_alive=alive(DEF)
def mk(name,body): return f'<!--deals-{name}:start-->{body}<!--deals-{name}:end-->'
names=', '.join(x['brand'] for x in earn[:6])
banner=(f'<aside class="deal-promo" data-deal-end="{E(DEF)}" aria-label="Holiday and Cyber Monday sales"><div class="wrap"><p><strong>Cyber Monday weekend:</strong> sales published on the brands’ own sites and read on Nov 28, 2026 — {E(names)} and {max(len(live)-len(earn[:6]),0)} more. '
        f'<a href="/black-friday-cyber-monday-deals/#live-sales">See every sale, with source and end date →</a></p></div></aside>') if banner_alive and live else ''
disc='<p class="deal-disc">We only list sales the brand itself shows on its own site, with the wording quoted and a link to the source. Links marked “Shop” are affiliate links (we may earn a commission at no cost to you); “Source” links go to the brand and carry no tracking from us. Codes and end dates are the brand’s; check them at checkout.</p>'
home=(f'<section class="deals-home" id="live-sales-home" data-deal-end="{E(DEF)}" aria-labelledby="dh-h"><div class="wrap"><h2 id="dh-h">Sales running now</h2><p class="deal-lead">Quoted from each brand’s own site on Nov 28, 2026. They hide themselves when the brand’s end date passes.</p><div class="deal-now-grid">'
      +''.join(card(x) for x in earn)+'</div><p><a class="btn btn-outline" href="/black-friday-cyber-monday-deals/#live-sales">See all '+str(len(live))+' verified sales →</a></p></div></section>') if banner_alive and earn else ''
ns=''.join(f'<li><strong>{E(n["brand"])}:</strong> {E(n["note"])} <a href="{E(n["source"])}" rel="nofollow noopener" target="_blank">Source</a></li>' for n in D['no_sale'])
page=(f'<section class="deals-live" id="live-sales" aria-labelledby="dl-h"><h2 id="dl-h">Verified sales right now</h2><p class="deal-lead">Every entry below quotes the brand’s own site (read Nov 28, 2026). Each one hides itself after its end date; entries without a published end date hide after Cyber Monday.</p>'
      +disc
      +(f'<h3 class="deal-group">Our earning shops</h3><div class="deal-now-grid">'+''.join(card(x) for x in earn)+'</div>' if earn else '')
      +(f'<h3 class="deal-group">Other brands in our catalog with a published sale</h3><div class="deal-now-grid">'+''.join(card(x) for x in other)+'</div>' if other else '')
      +f'<h3 class="deal-group">No sale found, or not checkable</h3><ul class="deal-nosale">{ns}</ul></section>') if live else ''
def inject(path,name,body,anchor,before=True):
    s=open(path).read(); blk=mk(name,body)
    pat=re.compile(rf'<!--deals-{name}:start-->.*?<!--deals-{name}:end-->',re.S)
    if pat.search(s): s=pat.sub(lambda m:blk,s,1)
    else:
        i=s.find(anchor)
        if i<0: print('anchor missing',path,name); return
        s=s[:i]+blk+s[i:] if before else s[:i+len(anchor)]+blk+s[i+len(anchor):]
    open(path,'w').write(s)
H=f'{ROOT}/index.html'; P=f'{ROOT}/black-friday-cyber-monday-deals/index.html'
inject(H,'banner',banner,'<section class="kx-quick" id="kx-quick"')
inject(H,'home',home,'<section class="kx-quick" id="kx-quick"',before=False) if False else None
# home block goes right after the kx-quick section
s=open(H).read(); pat=re.compile(r'<!--deals-home:start-->.*?<!--deals-home:end-->',re.S)
if pat.search(s): s=pat.sub(lambda m:mk('home',home),s,1)
else:
    i=s.find('<section class="kx-quick" id="kx-quick"'); j=s.find('</section>',i)+len('</section>'); s=s[:j]+mk('home',home)+s[j:]
open(H,'w').write(s)
inject(P,'banner',banner,'<nav aria-label="Deal sections"')
inject(P,'page',page,'<nav aria-label="Deal sections"')
# older "Live now" cards on the deals page: add end date + static expiry
s=open(P).read()
def fix_card(m):
    t=m.group(0); 
    if 'status-live' not in t: return t
    t=re.sub(r' data-deal-end="[^"]*"','',t,1)
    ids=re.search(r'id="([^"]+)-deal"',t); k=ids.group(1) if ids else ''
    end=DEF
    for x in D['deals']:
        if k.replace('-','')==x['id'].replace('-','') and x['end']: end=x['end']
    t=t.replace('<article class="deal"',f'<article class="deal" data-deal-end="{E(end)}"',1)
    if not alive(end):
        t=t.replace('class="status status-live">Live now<','class="status status-ended">Sale ended; check the shop<',1)
    return t
s=re.sub(r'<article class="deal"[^>]*>.*?</article>',fix_card,s,flags=re.S)
open(P,'w').write(s)
print('live deals',len(live),'earning',len(earn),'other',len(other),'banner',bool(banner),'now',now.isoformat())

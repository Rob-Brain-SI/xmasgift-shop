import glob,json,sys
from playwright.sync_api import sync_playwright
P='https://audit-2026-11-28.xmasgift-993.pages.dev'
exe=glob.glob('/home/box/.cache/ms-playwright/chromium_headless_shell-1248/*/chrome-headless-shell')[0]
OUT='/workspace/handoff/audit-2026-11-28/shots/'
pages=[('home','/'),('compare','/compare/?a=darn-tough-hiker-micro-crew&b=ebay-vintage-cameras&c=herb-washbag'),('gift','/gifts/darn-tough-hiker-micro-crew/'),('herb','/gifts/herb-elan-blanc/'),('planner','/my-gift-list/'),('faq','/faq/'),('digital','/guides/last-minute-digital-gifts/'),('dec25','/faq/?now=2026-12-25T10:00'),('dec26','/faq/?now=2026-12-26T10:00'),('dec16','/faq/?now=2026-12-16T10:00'),('aquarium','/gifts/sharperimage-3d-holographic-aquarium/')]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe)
    for vw,(w,h) in {'m375':(375,812),'desk':(1366,900)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h})
        for name,path in pages:
            pg=ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e: errs.append(str(e)))
            pg.goto(P+path,wait_until='networkidle',timeout=45000); pg.wait_for_timeout(800)
            info=pg.evaluate('''()=>{const cd=document.querySelector('[data-xmas-cd]');const vis=e=>e&&!e.hidden&&e.offsetParent!==null;
              const msgs=cd?[...cd.querySelectorAll('[data-cd-msg]')].filter(vis).map(m=>m.innerText.trim().slice(0,140)):[];
              return {sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,
                cd:cd?(vis(cd.querySelector('[data-cd-clock]'))?cd.querySelector('[data-cd-clock]').innerText.replace(/\\s+/g,' ').slice(0,80):'clock hidden'):'none',msgs,
                dashes:document.body.innerText.includes('-- days'),
                cmp:document.querySelectorAll('.cmp-table td').length, quick:!!document.querySelector('#kx-quick'),
                moodtags:document.querySelectorAll('.mood-tag,.product-media--mood,.kx-mood').length}}''')
            info.update(view=vw,page=name,errors=errs[:3]); res.append(info)
            pg.screenshot(path=f'{OUT}{vw}-{name}.png',full_page=(name in('home','compare') and vw=='m375'))
            pg.close()
        ctx.close()
    # no-JS fallback
    ctx=b.new_context(java_script_enabled=False,viewport={'width':375,'height':812}); pg=ctx.new_page(); pg.goto(P+'/faq/'); 
    res.append({'page':'faq-nojs','text':pg.evaluate("()=>document.querySelector('[data-xmas-cd]').innerText.replace(/\\s+/g,' ').slice(0,300)")})
    pg.goto(P+'/compare/'); res.append({'page':'compare-nojs','text':pg.evaluate("()=>document.querySelector('noscript')?'noscript present':'none'")})
    b.close()
for r in res: print(json.dumps(r,ensure_ascii=False))

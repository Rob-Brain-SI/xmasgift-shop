import sys,json
from playwright.sync_api import sync_playwright
B='https://audit-2026-11-28.xmasgift-993.pages.dev'
pages=sys.argv[1:] or ['/','/sharperimage/','/gifts/sharperimage-digital-bbq-fork/','/gifts/sharperimage-flexible-roll-up-piano/','/gifts/sharperimage-video-camera-hummingbird-feeder/','/guides/gifts-for-car-lovers/','/guides/gifts-for-kids-8-12/','/guides/luxury-gifts-for-dogs-and-cats/','/guides/gifts-for-grandparents/','/brands/','/black-friday-cyber-monday-deals/','/shop-by-price/','/guides/cozy-gifts/','/guides/stocking-stuffers-for-adults/']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for vw,vh,tag in ((375,800,'m'),(1280,900,'d')):
        ctx=b.new_context(viewport={'width':vw,'height':vh}); 
        for path in pages:
            pg=ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e:errs.append('pageerror:'+str(e)[:100]))
            pg.on('console',lambda m:errs.append('console:'+m.text[:100]) if m.type=='error' else None)
            pg.on('response',lambda r:errs.append('http%d:%s'%(r.status,r.url[-60:])) if r.status>=400 and 'cloudflareinsights' not in r.url else None)
            pg.goto(B+path,wait_until='networkidle',timeout=60000)
            pg.evaluate("window.scrollTo(0,document.body.scrollHeight)"); pg.wait_for_timeout(400); pg.evaluate("window.scrollTo(0,0)")
            m=pg.evaluate("""()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,broken:[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.currentSrc).map(i=>i.currentSrc.slice(-60)).slice(0,5)})""")
            flag='' if (m['sw']<=m['cw'] and not m['broken'] and not errs) else '  <<<<'
            print(tag,path,m['sw'],m['cw'],m['broken'],errs[:3],flag)
            if path in ('/','/sharperimage/','/gifts/sharperimage-digital-bbq-fork/','/guides/gifts-for-car-lovers/') :
                pg.screenshot(path='/workspace/handoff/audit-2026-11-28/shots/p3-%s-%s.png'%(tag,path.strip('/').replace('/','_') or 'home'),full_page=(tag=='m' and path!='/'))
            pg.close()
        ctx.close()
    b.close()

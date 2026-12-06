import glob,json,sys
from playwright.sync_api import sync_playwright
exe=glob.glob('/home/box/.cache/ms-playwright/chromium_headless_shell-1248/*/chrome-headless-shell')[0]
P='https://audit-2026-11-28.xmasgift-993.pages.dev'
OUT='/workspace/handoff/audit-2026-11-28/shots/'
Q=['candle','dog','coffee','camping kids','zazzle ornament','watch','gift card','cofee','xyzzy','dog under $30']
rep={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe)
    for w,tag in [(375,'m'),(1366,'d')]:
        ctx=b.new_context(viewport={'width':w,'height':800}); pg=ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        for q in Q:
            pg.goto(f'{P}/search/?q={q}',wait_until='networkidle')
            pg.wait_for_selector('[data-sp-status]')
            st=pg.inner_text('[data-sp-status]'); n=pg.locator('.sp-card').count()
            top=pg.locator('.sp-card h3').all_inner_texts()[:5]
            note=pg.inner_text('[data-sp-notice]') if pg.locator('[data-sp-notice]:not([hidden])').count() else ''
            emp=pg.inner_text('[data-sp-empty]')[:140] if pg.locator('[data-sp-empty]:not([hidden])').count() else ''
            sx=pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth')
            if w==375: rep[q]=dict(status=st,cards=n,top=top,notice=note[:160],empty=emp)
            if sx: print('HSCROLL',w,q)
        pg.goto(f'{P}/search/?q=camping kids',wait_until='networkidle'); pg.screenshot(path=OUT+f'search-{tag}-camping.png')
        pg.goto(f'{P}/search/?q=xyzzy',wait_until='networkidle'); pg.screenshot(path=OUT+f'search-{tag}-empty.png',full_page=False)
        # header dropdown
        pg.goto(f'{P}/guides/gifts-for-dogs/',wait_until='networkidle')
        if w==375:
            pass
        inp=pg.locator('#site-search-q'); inp.click(); inp.type('coff',delay=30); pg.wait_for_timeout(700)
        opts=pg.locator('#site-search-list a[role=option]').all_inner_texts(); print(tag,'dropdown',len(opts),opts[:3],opts[-1:])
        pg.keyboard.press('Enter'); pg.wait_for_timeout(1500); print(tag,'enter ->',pg.url)
        pg.goto(P+'/',wait_until='networkidle'); hq=pg.locator('#home-q'); hq.fill('candel'); hq.press('Enter'); pg.wait_for_timeout(1800); print(tag,'home search ->',pg.url, pg.inner_text('[data-sp-status]'))
        print(tag,'errors',errs)
        ctx.close()
    b.close()
json.dump(rep,open('/workspace/handoff/audit-2026-11-28/search-test-results.json','w'),indent=1,ensure_ascii=False)
for q,r in rep.items(): print('\n##',q,'|',r['status'],'|',r['cards'],'cards'); print('   ',r['top']); 

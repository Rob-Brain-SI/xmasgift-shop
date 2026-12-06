import json,re,sys,urllib.request,urllib.parse,concurrent.futures as cf,http.client
B='https://audit-2026-11-28.xmasgift-993.pages.dev'
R='/workspace/audit-2026-11-28/'
class NoRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**k): return None
op=urllib.request.build_opener(NoRedir)
def get(u,body=False,ua='Mozilla/5.0 (verify)'):
    try:
        r=op.open(urllib.request.Request(u,headers={'User-Agent':ua}),timeout=30); return r.status,r.headers.get('Location'),(r.read() if body else b'')
    except urllib.error.HTTPError as e: return e.code,e.headers.get('Location'),b''
    except Exception as e: return 0,str(e)[:50],b''
def run(urls):
    with cf.ThreadPoolExecutor(16) as ex: return list(ex.map(get,urls))
sm=open(R+'sitemap-0.xml').read(); urls=re.findall(r'<loc>(.*?)</loc>',sm)
res=run([B+urllib.parse.urlparse(u).path for u in urls])
bad=[(u,r[:2]) for u,r in zip(urls,res) if r[0]!=200]
print('sitemap urls',len(urls),'non-200',len(bad),bad[:10])
tg=json.load(open('/workspace/handoff/audit-2026-11-28/merchant-checks/phase3-redirect-targets.json'))
tl=list(tg.items())
paths=[]
for s,t in tl: paths+=['/gifts/%s/'%s,'/go/%s/'%s]
res=run([B+p for p in paths]); ok=0;badr=[]
for (p,r),i in zip(zip(paths,res),range(len(paths))):
    tgt=tl[i//2][1]; tgt=tgt if isinstance(tgt,str) else json.dumps(tgt)
    loc=r[1] or ''
    if r[0]==301 and '404' not in loc and loc.rstrip('/').split('/')[-1] and tgt.strip('/').split('/')[-1] in loc: ok+=1
    else: badr.append((p,r[:2],tgt))
print('removed urls',len(paths),'301 ok',ok,'bad',badr[:5])
# destinations resolve
dest=sorted({r[1] for r in res if r[1]})
dres=run([B+d if d.startswith('/') else d for d in dest]); print('redirect targets',len(dest),'non-200',[(d,r[0]) for d,r in zip(dest,dres) if r[0]!=200])
sys.path.insert(0,'/workspace/handoff/audit-2026-11-28/scripts')
from si_items import ITEMS
new=['/gifts/%s/'%i['id'] for i in ITEMS]; g=['/go/%s/'%i['id'] for i in ITEMS]
print('new pages',[r[0] for r in run([B+p for p in new])])
gr=run([B+p for p in g]); print('new go',[(r[0],(r[1] or '')[:34]) for r in gr][:3], all(r[0]==302 and (r[1] or '').startswith('https://click.linksynergy.com/deeplink?id=HkGB4yX*5O8&mid=815&murl=https%3A%2F%2Fsharperimage.com%2Fproducts%2F') for r in gr))

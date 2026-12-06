import json,re,urllib.request,time,sys
F='/workspace/handoff/audit-2026-11-28/merchant-checks/zazzle-rss-2026-11-28.json'
out=json.load(open(F))
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
for k,v in out.items():
    if v.get('found') and v['found'].get('price'): continue
    if not v.get('pid'):
        m=re.search(r'-(\d{15,})',v.get('url','') or ''); 
        if not m: continue
        v['pid']=m.group(1)
    pid=v['pid']
    for attempt in range(4):
        try:
            r=urllib.request.urlopen(urllib.request.Request('https://www.zazzle.com/rss?qs='+pid+'&ps=3',headers={'User-Agent':UA}),timeout=40).read().decode()
            found=None
            for it in re.findall(r'<item>(.*?)</item>',r,re.S):
                g=re.search(r'<guid[^>]*>([^<]+)',it).group(1)
                if pid in g:
                    pr=re.search(r'<price>([^<]*)</price>',it); t=re.search(r'<title><!\[CDATA\[(.*?)\]\]>',it)
                    found={'price':pr.group(1) if pr else None,'title':t.group(1) if t else None,'guid':g}
            v['found']=found; v.pop('err',None); break
        except Exception as e:
            v['err']=str(e); time.sleep(3*(attempt+1))
    time.sleep(1.5)
json.dump(out,open(F,'w'),indent=1)
print(sum(1 for v in out.values() if v.get('found') and v['found'].get('price')),'of',len(out))

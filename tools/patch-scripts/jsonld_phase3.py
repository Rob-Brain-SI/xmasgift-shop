import re,json,os,glob
ROOT='/workspace/audit-2026-11-28'
slugs=set(json.load(open('/tmp/rm_slugs.json')))
RB={'Bearaby','Bombas','Darn Tough','Fable Pets','Fly By Jing','Jacobsen Salt Co.','L\'OCCITANE','Loop Earplugs','Ridge','The Foggy Dog','TRUFF','Universal Yums','Vinebox','Yoto'}
def refs(x):
    s=json.dumps(x)
    return any('/gifts/%s/'%sl in s or '/go/%s/'%sl in s for sl in slugs)
def fix(o,stat):
    if isinstance(o,dict):
        if o.get('@type')=='ItemList' and isinstance(o.get('itemListElement'),list):
            keep=[e for e in o['itemListElement'] if not (refs(e) or (isinstance(e,dict) and e.get('name') in RB and not e.get('url') and not e.get('item')) )]
            if len(keep)!=len(o['itemListElement']):
                stat['rm']+=len(o['itemListElement'])-len(keep)
                for i,e in enumerate(keep,1):
                    if isinstance(e,dict) and 'position' in e: e['position']=i
                o['itemListElement']=keep
                if 'numberOfItems' in o: o['numberOfItems']=len(keep)
        for v in o.values(): fix(v,stat)
    elif isinstance(o,list):
        for v in o: fix(v,stat)
tot=0
for f in glob.glob(ROOT+'/**/*.html',recursive=True):
    if '/.wrangler' in f: continue
    s=open(f).read(); changed=False
    def rep(m):
        global tot
        try: d=json.loads(m.group(2))
        except Exception: return m.group(0)
        st={'rm':0}; fix(d,st)
        if st['rm']:
            tot+=st['rm']; return m.group(1)+json.dumps(d,ensure_ascii=False,separators=(',',':'))+m.group(3)
        return m.group(0)
    t=re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)',rep,s,flags=re.S)
    if t!=s: open(f,'w').write(t)
print('itemlist entries removed',tot)

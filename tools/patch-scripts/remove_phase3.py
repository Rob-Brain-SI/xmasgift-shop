import sys,os,json,re,collections
sys.path.insert(0,'/workspace/handoff/audit-2026-11-28/scripts')
from htmlspans import *
ROOT='/workspace/audit-2026-11-28'
slugs=json.load(open('/tmp/rm_slugs.json')); SS=set(slugs)
alt='|'.join(sorted(map(re.escape,slugs),key=len,reverse=True))
BR='bearaby|bombas|darn-tough|fable-pets|fly-by-jing|jacobsen-salt|loccitane|loop|ridge|the-foggy-dog|truff|universal-yums|vinebox|yoto'
REF=re.compile(r'(?:/gifts|/go)/('+alt+r')(?=[/"\'#?])|data-(?:id|pid|card-id)="('+alt+r')"|\bid="('+alt+r')"|href="#('+alt+r')"|href="/brands/#(?:'+BR+r')"|<article class="brand-row"[^>]*\bid="(?:'+BR+r')"')
CARD_TAGS=('article','li')
def process(s,path,apply=False,manual=None):
    removed=0
    for _ in range(400):
        sp=spans(s)
        # script/style spans to skip
        skip=[(a,b) for a,b,t,_ in sp if t in('script','style')]
        target=None
        for m in REF.finditer(s):
            o=m.start()
            if any(a<=o<b for a,b in skip): continue
            anc=[x for x in sp if x[0]<=o<x[1] and ((x[2]=='article' and ('pick' in cls(x[3]).split() or 'kx-card' in cls(x[3]).split() or 'brand-row' in cls(x[3]).split())) or x[2]=='li')]
            anc.sort(key=lambda x:x[1]-x[0])
            if anc:
                a=anc[0]
                # sanity: card must contain no OTHER non-removed product link
                inner=s[a[0]:a[1]]
                others=set(re.findall(r'/gifts/([^/"\']+)/',inner))-SS
                if others and a[2]=='article' and 'pick' not in cls(a[3]) and 'kx-card' not in cls(a[3]):
                    if manual is not None: manual.append((path,m.group(0),'multi'))
                    continue
                target=(a[0],a[1]); break
            else:
                pa=[x for x in sp if x[0]<=o<x[1] and x[2]=='p']
                pa.sort(key=lambda x:x[1]-x[0])
                if pa and 'Gift tip:' in s[pa[0][0]:pa[0][1]] and len(set(re.findall(r'/gifts/([^/"\']+)/',s[pa[0][0]:pa[0][1]]))-SS)==0:
                    target=(pa[0][0],pa[0][1]); break
                if manual is not None: manual.append((path,m.group(0),s[max(0,o-80):o+60].replace('\n',' ')))
        if not target: break
        a,b=target
        # swallow preceding whitespace
        while a>0 and s[a-1] in ' \n\t': a-=1
        s=s[:a]+s[b:]; removed+=1
    return s,removed
if __name__=='__main__':
    apply=len(sys.argv)>1 and sys.argv[1]=='apply'
    tot=collections.Counter(); manual=[]
    for dp,dn,fn in os.walk(ROOT):
        if '.wrangler' in dp or '/images' in dp or '/functions' in dp: continue
        for f in fn:
            if not f.endswith('.html'): continue
            p=os.path.join(dp,f); rel=os.path.relpath(p,ROOT)
            parts=rel.split('/')
            if parts[0]=='gifts' and len(parts)>2 and parts[1] in SS: continue
            s=open(p).read()
            if not REF.search(s): continue
            t,n=process(s,rel,apply,manual)
            tot[rel]=n
            if apply and t!=s: open(p,'w').write(t)
    print('files',len(tot),'cards removed',sum(tot.values()))
    seen=set()
    for m in manual:
        k=(m[0],m[2][:60]) 
        if k in seen: continue
        seen.add(k); print(m[0],'|',m[1],'|',m[2][:150])

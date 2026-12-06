import re,glob,sys,os
sys.path.insert(0,'/workspace/handoff/audit-2026-11-28/scripts')
from htmlspans import *
ROOT='/workspace/audit-2026-11-28'
secrm=0;renum=0;emptygrids=[]
for f in glob.glob(ROOT+'/**/*.html',recursive=True):
    if '/.wrangler' in f: continue
    s=open(f).read(); o=s
    # 1. empty lux-tier sections
    for _ in range(10):
        sp=spans(s); cand=[x for x in sp if x[2]=='section' and 'lux-tier' in cls(x[3]) and '<article' not in s[x[0]:x[1]]]
        if not cand: break
        a,b,_t,attrs=cand[0]; sid=re.search(r'\bid="([^"]+)"',attrs); sid=sid.group(1) if sid else None
        s=s[:a]+s[b:].lstrip(' ') if False else s[:a]+s[b:]
        if sid:
            sp=spans(s)
            for x in sorted([x for x in sp if x[2]=='li' and ('href="#%s"'%sid) in s[x[0]:x[1]]],key=lambda x:x[1]-x[0])[:1]:
                s=s[:x[0]]+s[x[1]:]
            s=re.sub(r'<a[^>]*href="#%s"[^>]*>[^<]*</a>\s*'%re.escape(sid),'',s)
        secrm+=1
    # 2. renumber pick-num per page sequentially if present
    nums=list(re.finditer(r'<span class="pick-num">(\d+)</span>',s))
    if nums and [int(m.group(1)) for m in nums]!=list(range(1,len(nums)+1)):
        k=iter(range(1,len(nums)+1)); s=re.sub(r'<span class="pick-num">\d+</span>',lambda m:'<span class="pick-num">%d</span>'%next(k),s); renum+=1
    if re.search(r'<div class="pick-(?:list|grid[^"]*)">\s*</div>',s): emptygrids.append(f.replace(ROOT,''))
    if s!=o: open(f,'w').write(s)
print('sections removed',secrm,'pages renumbered',renum,'pages with empty grids',emptygrids[:10])

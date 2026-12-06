import re,os,json
ROOT='/workspace/audit-2026-11-28'
upd=json.load(open('/workspace/handoff/audit-2026-11-28/merchant-checks/price-updates-extra2-2026-11-28.json'))
oos=[i for i,u in upd.items() if not u['avail']]
moved=[]
art=re.compile(r'<article\b[^>]*>.*?</article>',re.S)
for dp,dn,fn in os.walk(ROOT):
    if '.wrangler' in dp or '/functions' in dp: continue
    for f in fn:
        if not f.endswith('.html'): continue
        p=os.path.join(dp,f); s=open(p).read(); s0=s
        for i in oos:
            for _ in range(5):
                m=re.search(r'<article class="pick[^"]*" id="'+re.escape(i)+r'">',s)
                if not m: 
                    # cards without id: match by pick-name link
                    break
                e=s.find('</article>',m.start())+len('</article>')
                block=s[m.start():e]
                if block.count('<article')!=1: break
                # find end of sibling run
                j=e
                while True:
                    mm=re.match(r'\s*(<article\b)',s[j:])
                    if not mm: break
                    k=s.find('</article>',j)+len('</article>'); j=k
                if j==e: break
                # renumber not needed; move block to j
                s=s[:m.start()]+s[e:j]+block+s[j:]
                moved.append((os.path.relpath(p,ROOT),i)); break
        if s!=s0: open(p,'w').write(s)
print(len(moved)); print(moved[:40])
json.dump(moved,open('/workspace/handoff/audit-2026-11-28/merchant-checks/oos-moved-extra2.json','w'),indent=0)

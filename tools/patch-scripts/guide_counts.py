import re,glob,sys,json
def compute(s):
    body=re.sub(r'<script.*?</script>','',s,flags=re.S)
    ids=[]
    for m in re.finditer(r'<article class="pick[^"]*"[^>]*>.*?</article>',body,re.S):
        a=m.group(0); l=re.search(r'class="pick-name"><a href="/gifts/([^/"]+)/"',a)
        if not l: l=re.search(r'href="/gifts/([^/"]+)/"',a)
        b=re.search(r'data-brand="([^"]*)"',a)
        if l: ids.append((l.group(1),b.group(1) if b else None))
    return ids
def stated(s):
    m=re.search(r'This guide lists (\d+) gifts from (\d+) (makers|brands)',s); 
    return (int(m.group(1)),int(m.group(2))) if m else None
if __name__=='__main__':
    apply=len(sys.argv)>1 and sys.argv[1]=='apply'
    B='/workspace/backup-phase2-2026-11-28/'
    for f in sorted(glob.glob('guides/*/index.html')):
        s=open(f).read(); st=stated(s)
        if not st: continue
        ids=compute(s); n=len(set(i for i,_ in ids)); br=len(set(b for _,b in ids if b))
        b0=open(B+f).read(); i0=compute(b0); n0=len(set(i for i,_ in i0)); br0=len(set(b for _,b in i0 if b))
        flag='' if (n0,br0)==stated(b0) else ' <<BASELINE MISMATCH %s vs %s'%((n0,br0),stated(b0))
        if (n,br)!=st or flag: print(f,'stated',st,'computed',(n,br),'orig computed',(n0,br0),flag)
        dn,db=n0-n,br0-br
        if apply and (dn or db):
            n,br=st[0]-dn,st[1]-db
            s=re.sub(r'This guide lists %d gifts from %d (makers|brands)'%st,lambda m:'This guide lists %d gifts from %d %s'%(n,br,m.group(1)),s)
            s=s.replace('This guide lists %d gifts,'%st[0],'This guide lists %d gifts,'%n)
            open(f,'w').write(s)

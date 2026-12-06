import re
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr','path','circle','rect','use','line','polyline','polygon'}
TAG=re.compile(r'<!--.*?-->|<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|\'[^\']*\'|[^>"\'])*)>',re.S)
def spans(s):
    """returns list of (start,end,tag,attrs) for every element, via stack matching; skips script/style content."""
    out=[];stack=[];pos=0
    while True:
        m=TAG.search(s,pos)
        if not m: break
        pos=m.end()
        if m.group(0).startswith('<!--'): continue
        close,tag,attrs=m.group(1),m.group(2).lower(),m.group(3)
        if not close and tag in('script','style'):
            e=s.find('</'+tag,pos); 
            if e<0: break
            e2=s.find('>',e)+1
            out.append((m.start(),e2,tag,attrs)); pos=e2; continue
        if close:
            # pop to matching
            for k in range(len(stack)-1,-1,-1):
                if stack[k][0]==tag:
                    st=stack[k]; del stack[k:]
                    out.append((st[1],m.end(),tag,st[2])); break
        elif tag in VOID or attrs.rstrip().endswith('/'):
            out.append((m.start(),m.end(),tag,attrs))
        else:
            stack.append((tag,m.start(),attrs))
    return out
def cls(attrs):
    m=re.search(r'class="([^"]*)"',attrs); return m.group(1) if m else ''

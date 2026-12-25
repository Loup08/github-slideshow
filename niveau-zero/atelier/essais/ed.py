import sys
def edits(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w').write(s)

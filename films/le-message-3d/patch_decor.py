import json,re,glob
f='/root/.claude/projects/-home-user-github-slideshow/0473dd19-3553-5865-a166-11325258ab18.jsonl'
cmd=None
for l in open(f):
    if 'battant mobile, s' not in l: continue
    d=json.loads(l)
    for b in d.get('message',{}).get('content',[]) if isinstance(d.get('message',{}).get('content'),list) else []:
        if b.get('type')=='tool_use' and 'battant mobile, s' in b['input'].get('command','') and 'couloir(M)' in b['input']['command']: cmd=b['input']['command']
a=cmd.index("python3 - <<'EOF'\n")+len("python3 - <<'EOF'\n");s=cmd[a:cmd.index("\nEOF\n",a)]
s=s.replace('''r("    M['rug']=rug(); return M","""    M['rug']=rug();''','''r(" M['rug']=rug(); return M",""" M['rug']=rug();''')
open('patch_decor.py','w').write(s)
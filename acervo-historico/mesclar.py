"""Merge evidence without discarding concurrent discoveries."""
import json, pathlib, sys
def merge(a,b):
    if isinstance(a,dict) and isinstance(b,dict):
        return {k:merge(a[k],b[k]) if k in a and k in b else a[k] if k in a else b[k] for k in sorted(a.keys()|b.keys())}
    if isinstance(a,list) and isinstance(b,list):
        return list({json.dumps(x,sort_keys=True,ensure_ascii=False):x for x in a+b}.values())
    if a is None or a=='' or a is False: return b
    if b is None or b=='' or b is False: return a
    if isinstance(a,(int,float)) and isinstance(b,(int,float)): return max(a,b)
    return a
def run(source,target):
    for p in source.rglob('*.json'):
        rel=p.relative_to(source)
        if str(rel) not in ('adquiridos.json','importados.json','simbolos-index.json') and not (len(rel.parts)==2 and rel.parts[0]=='memoria'): continue
        dest=target/rel
        incoming=json.loads(p.read_text())
        current=json.loads(dest.read_text()) if dest.exists() else {}
        result=merge(current,incoming)
        # Preserve both original versions when scalar fields differ.
        if current and current!=incoming:
            import hashlib
            raw=json.dumps(incoming,ensure_ascii=False,sort_keys=True)
            archive=target/'memoria'/'versoes'
            archive.mkdir(parents=True,exist_ok=True)
            (archive/(hashlib.sha256(raw.encode()).hexdigest()+'.json')).write_text(raw)
        dest.parent.mkdir(parents=True,exist_ok=True)
        tmp=dest.with_suffix('.tmp')
        tmp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        tmp.replace(dest)
if __name__=='__main__':
    run(pathlib.Path(sys.argv[1]),pathlib.Path(sys.argv[2]))

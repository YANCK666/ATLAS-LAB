#!/usr/bin/env python3
"""Inventário de entidades e candidatos históricos; não publica candidatos como fatos."""
import json, urllib.request, urllib.parse, pathlib, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE="https://raw.githubusercontent.com/aourednik/historical-basemaps/master/"
def get(url):
    req=urllib.request.Request(url,headers={"User-Agent":"AtlasLAB/1.0 historical research"})
    with urllib.request.urlopen(req,timeout=30) as r:return json.load(r)
def api(**params):
    return get("https://www.wikidata.org/w/api.php?"+urllib.parse.urlencode(dict(format="json",**params)))
def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument("--limit",type=int,default=20);p.add_argument("--index",default=BASE+"index.json");args=p.parse_args()
    out=ROOT/"acervo-historico"/"inventario.json"
    index=get(args.index)
    entries=index if isinstance(index,list) else index.get("maps",index.get("years",[]))
    if not isinstance(entries,list):raise ValueError("Formato de índice não reconhecido")
    entities={};errors=[]
    for e in entries:
        if not isinstance(e,dict):continue
        path=e.get("file") or e.get("path") or e.get("url") or e.get("filename")
        if not path:continue
        try:
            data=get(urllib.parse.urljoin(BASE,path))
            for f in data.get("features",[]):
                props=f.get("properties",{});name=props.get("NAME") or props.get("name") or props.get("NAME_EN")
                if name:entities.setdefault(str(name),set()).add(str(e.get("year","")))
        except Exception as exc:errors.append({"recorte":path,"erro":str(exc)})
    if not entities:raise ValueError("Nenhuma entidade extraída; verificar esquema do índice")
    previous=json.loads(out.read_text()) if out.exists() else {}
    candidates=previous.get("candidates",{})
    for name in [n for n in sorted(entities) if n not in candidates][:args.limit]:
        try:
            hits=api(action="wbsearchentities",search=name,language="en",limit=5).get("search",[])
            candidates[name]={"status":"pendente","hits":hits}
        except Exception as exc:errors.append({"entidade":name,"erro":str(exc)})
        time.sleep(.3)
    out.write_text(json.dumps({"entities":{k:sorted(v) for k,v in entities.items()},"candidates":candidates,"errors":errors},ensure_ascii=False,indent=2))
if __name__=="__main__":main()

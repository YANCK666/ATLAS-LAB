import json, pathlib, urllib.request, urllib.parse, re, time, hashlib, datetime, xml.etree.ElementTree as ET
R=pathlib.Path(__file__).resolve().parents[1]
D=R/"acervo-historico"
BASE="https://raw.githubusercontent.com/aourednik/historical-basemaps/master/"
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"ATLAS-LAB historical catalog (github.com/YANCK666/ATLAS-LAB)"}),timeout=30) as f:return f.read()
def api(host,**kw):
    return json.loads(get("https://"+host+"/w/api.php?"+urllib.parse.urlencode(dict(format="json",**kw))))
def date(s):
    m=re.match(r"^([+-]?\d+)-(\d\d)-(\d\d)",str(s))
    return int(m[1])*10000+int(m[2])*100+int(m[3]) if m else None
def main():
    cat=json.loads((D/"catalogo.json").read_text())
    idx=json.loads(get(BASE+"index.json"))
    names=set(); errors=[]
    for e in idx["years"]:
        try:
            g=json.loads(get(BASE+"geojson/"+urllib.parse.quote(e["filename"])))
            for f in g["features"]:
                p=f.get("properties") or {}
                n=p.get("NAME") or p.get("name") or p.get("NAME_EN")
                if isinstance(n,str) and n.strip():names.add(n.strip())
        except Exception as exc:errors.append(str(exc))
    html=(R/"index.html").read_text()
    ids=dict(re.findall(r"['\"]([^'\"]+)['\"]\s*:\s*['\"](Q\d+)['\"]",html))
    raw=api("commons.wikimedia.org",action="query",prop="revisions",rvprop="content",rvslots="main",formatversion=2,titles="Data:FlagsData.tab")
    tab=json.loads(raw["query"]["pages"][0]["revisions"][0]["slots"]["main"]["content"])["data"]
    records=cat["records"]; existing={(x["file"],x["from"],x["to"]) for x in records}
    pending=[]; count=0
    for n in sorted(names|set(ids)):
        q=ids.get(n)
        if not q:pending.append(n);continue
        for row in tab:
            if len(row)<4 or row[0]!=q:continue
            _,file,start,end=row[:4]; a,b=date(start),date(end)
            if a is None or (b is not None and b<=a) or not str(file).lower().endswith(".svg"):continue
            b=b or 99991231
            key=(file,a,b)
            if key in existing:continue
            if count>=100:continue
            try:
                j=api("commons.wikimedia.org",action="query",titles="File:"+file,prop="imageinfo",iiprop="url|extmetadata",formatversion=2)
                info=j["query"]["pages"][0]["imageinfo"][0]; meta=info.get("extmetadata",{})
                license=meta.get("LicenseShortName",{}).get("value","")
                if not re.search(r"public domain|CC BY|CC0",license,re.I):continue
                svg=get(info["url"]).decode("utf-8-sig")
                if re.search(r"<!DOCTYPE|<!ENTITY|<\s*(script|foreignObject|style)\b|\bon\w+\s*=|@import",svg,re.I):continue
                root=ET.fromstring(svg)
                if root.tag.split("}")[-1]!="svg":continue
                if any((k.split("}")[-1]=="href" and not v.startswith("#")) or ("url(" in v and not re.fullmatch(r"url\(#[\w.-]+\)",v)) for el in root.iter() for k,v in el.attrib.items()):continue
                aliases=[k for k,v in ids.items() if v==q]
                records.append(dict(names=aliases,from_=a,to=b,file=file,svg=svg,status="aproximado",source="Commons FlagsData · "+license,sourceUrl=info.get("descriptionurl"),license=license,entity=q))
                records[-1]["from"]=records[-1].pop("from_")
                existing.add(key);count+=1;time.sleep(.5)
            except Exception as exc:errors.append(n+": "+str(exc))
    (D/"catalogo.json").write_text(json.dumps(cat,ensure_ascii=False,indent=2))
    (D/"cobertura.json").write_text(json.dumps(dict(entities=len(names),records=len(records),local=sum(bool(x.get("svg")) for x in records),unresolved=pending,errors=errors),ensure_ascii=False,indent=2))
if __name__=="__main__":main()

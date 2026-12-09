import json, pathlib, urllib.request, urllib.parse, time, re
root=pathlib.Path('acervo-historico')
root.mkdir(exist_ok=True)
out=root/'adquiridos.json'
base='https://raw.githubusercontent.com/aourednik/historical-basemaps/master/'
api='https://www.wikidata.org/w/api.php'
def get(url, params=None):
    if params: url+='?'+urllib.parse.urlencode(params)
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'ATLAS-LAB historical catalog (https://github.com/YANCK666/ATLAS-LAB)'}),timeout=35) as r: return json.load(r)
        except Exception:
            if i==2: raise
            time.sleep(5*(i+1))
def date(s):
    m=re.match(r'^([+-]?\d+)-(\d\d)-(\d\d)',s or '')
    return int(m[1])*10000+max(1,int(m[2]))*100+max(1,int(m[3])) if m else None
def qualifier(c,p):
    q=c.get('qualifiers',{}).get(p,[])
    return q[0].get('datavalue',{}).get('value',{}).get('time') if q else None
state=json.loads(out.read_text()) if out.exists() else {'records':[],'entities':{},'snapshots':{}}
names=set()
for e in get(base+'index.json')['years']:
    if e['year'] < -5000: continue
    k=e['filename']
    if k not in state['snapshots']:
        try:
            data=get(base+'geojson/'+urllib.parse.quote(k))
            state['snapshots'][k]=sorted({f['properties'].get('SUBJECTO') or f['properties'].get('NAME') for f in data['features'] if f.get('properties') and (f['properties'].get('SUBJECTO') or f['properties'].get('NAME'))})
        except Exception as exc: print(k,exc)
    names.update(state['snapshots'].get(k,[]))
def norm(s): return ' '.join(s.casefold().split())
aliases={'USSR':'Soviet Union','Korea, Republic of':'South Korea','Korea, Democratic People’s Republic of':'North Korea'}
now=int(time.time())
pending=sorted(n for n in names if now-state['entities'].get(n,{}).get('checked',0)> (2592000 if state['entities'].get(n,{}).get('status')=='records' else 86400))
for name in pending[:100]:
    try:
        query=aliases.get(name,name)
        hits=get(api,{'action':'wbsearchentities','search':query,'language':'en','format':'json','limit':10})['search']
        exact=[h for h in hits if norm(query) in [norm(h.get('label',''))]+[norm(a) for a in h.get('aliases',[])]]
        if len(exact)!=1:
            state['entities'][name]={'status':'identity_pending','checked':now,'candidates':[h['id'] for h in hits]};continue
        qid=exact[0]['id']
        entity=get(api,{'action':'wbgetentities','ids':qid,'props':'claims','format':'json'})['entities'][qid]
        found=[]
        for c in entity.get('claims',{}).get('P41',[]):
            if c.get('rank')=='deprecated': continue
            file=c.get('mainsnak',{}).get('datavalue',{}).get('value')
            start=date(qualifier(c,'P580')); end=date(qualifier(c,'P582'))
            if not isinstance(file,str) or start is None or (end is not None and end<=start): continue
            found.append({'names':[name,query] if name!=query else [name],'from':start,'to':end or 99991231,'file':file,'source':'Wikidata P41 · https://www.wikidata.org/wiki/'+qid,'status':'candidate','entity':qid,'end_open':end is None})
        existing={json.dumps(r,sort_keys=True):r for r in state['records']}
        existing.update({json.dumps(r,sort_keys=True):r for r in found})
        state['records']=list(existing.values())
        state['entities'][name]={'status':'records' if found else 'dates_or_symbol_pending','checked':now,'id':qid}
    except Exception as exc:
        print(name,exc)
        state['entities'][name]={'status':'request_failed','checked':now}
    finally: time.sleep(0.4)
out.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
print('Coverage:',len(state['entities']),'/',len(names),'records:',len(state['records']))

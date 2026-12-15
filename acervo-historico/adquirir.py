import json, pathlib, urllib.request, urllib.parse, time, re, unicodedata, os
from equivalencias import expand_terms
from fontes_locais import local_search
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
inventory=json.loads((root/'territorios-mapa.json').read_text())
names={r['name'] for r in inventory['records']}
for r in inventory['records']:
    state['entities'].setdefault(r['name'],{'status':'investigation_pending','checked':0,'candidates':[]})
def norm(s): return ' '.join(s.casefold().split())
def save():
    tmp=out.with_suffix('.tmp')
    tmp.write_text(json.dumps(state,ensure_ascii=False,indent=2)+'\n')
    tmp.replace(out)
languages=('en','pt','es','fr','de','ru','ar','zh','ja','ko','it','fa','tr','nl','pl','hi')
state.setdefault('discoveries',{})
state.setdefault('errors',[])
index_path=root/'simbolos-index.json'
local_symbols={}
if index_path.exists():
    for row in json.loads(index_path.read_text()).get('rows',[]):
        if isinstance(row,list) and len(row)>=4:
            local_symbols.setdefault(row[0],[]).append(row)
def error(name,stage,exc):
    state['errors'].append({'name':name,'stage':stage,'error':str(exc),'time':int(time.time())})
    state['errors']=state['errors'][-5000:]
    save()

aliases={'USSR':'Soviet Union','Korea, Republic of':'South Korea','Korea, Democratic People’s Republic of':'North Korea'}
# Territory identity is independent of the search that discovered a symbol.
def territory_index():
    by_name={norm(n):n for n in names}
    by_name.update({norm(v):k for k,v in aliases.items() if k in names})
    candidates={}
    for discovery in state['discoveries'].values():
        for qid,hit in discovery.get('hits',{}).items():
            labels=list(hit.get('labels',{}).values())
            entity=discovery.get('claims',{}).get(qid,{})
            labels += [v.get('value','') for v in entity.get('labels',{}).values()]
            labels += [v.get('value','') for vs in entity.get('aliases',{}).values() for v in vs]
            matches={by_name[norm(v)] for v in labels if isinstance(v,str) and norm(v) in by_name}
            candidates.setdefault(qid,set()).update(matches)
    return {qid:sorted(v) for qid,v in candidates.items() if len(v)==1}
def route_records(records):
    identities=territory_index()
    for r in records:
        if not r.get('entity'): continue
        r.setdefault('search_origin',r.get('names',[]))
        origin=[n for n in r['search_origin'] if n in names]
        r['atlas_origin']=origin
        target=identities.get(r['entity'],[])
        # Preserve the query origin independently of external identity evidence.
        # An unverified candidate must not become a confirmed territorial match.
        r['names']=target
        r['identity_exact']=bool(target)
        r['territory_status']='matched' if target else 'unresolved'
        r['investigation_target']=origin or target
    return records
route_records(state['records'])
save()

now=int(time.time())
pending=sorted(names,key=lambda n:state['entities'].get(n,{}).get('checked',0))
deadline=time.monotonic()+float(os.getenv('ATLAS_BUDGET_SECONDS','1800'))
for name in pending:
    if time.monotonic()>deadline: break
    query=aliases.get(name,name)
    d=state['discoveries'].setdefault(name,{'hits':{},'claims':{},'commons':[],'languages_done':[]})
    d.setdefault('languages_done',[])
    try:
        if d.get('local',{}).get('status') != 'queried':
            local=local_search(name,d.get('equivalences',[]))
            prior=d.get('local',{}).get('records',[])
            local['records']=list({json.dumps(v,sort_keys=True):v for v in prior+local.get('records',[])}.values())
            d['local']=local
            save()
        if os.getenv('ATLAS_LOCAL_ONLY')=='1':
            continue
        for lang in languages:
            if time.monotonic()>deadline: break
            if lang in d['languages_done']: continue
            try:
                hits=get(api,{'action':'wbsearchentities','search':query,'language':lang,'uselang':lang,'format':'json','limit':10})['search']
                for h in hits:
                    item=d['hits'].setdefault(h['id'],{'labels':{},'descriptions':{},'exact':False})
                    item['labels'][lang]=h.get('label','')
                    item['descriptions'][lang]=h.get('description','')
                    item['exact']=item['exact'] or norm(query) in [norm(h.get('label',''))]+[norm(a) for a in h.get('aliases',[])]
                d['languages_done'].append(lang)
                save()
            except Exception as exc: error(name,'search:'+lang,exc)
            time.sleep(0.4)
        ids=sorted(d['hits'],key=lambda k:not d['hits'][k]['exact'])
        for qid in ids:
            if time.monotonic()>deadline: break
            if qid in d['claims']: continue
            try:
                entity=get(api,{'action':'wbgetentities','ids':qid,'props':'claims|labels|aliases','format':'json'})['entities'][qid]
                claims=entity.get('claims',{})
                d['claims'][qid]={'labels':entity.get('labels',{}),'aliases':entity.get('aliases',{}),'claims':{p:claims[p] for p in ('P41','P94','P18','P242','P1448','P1705','P1365','P1366','P17','P131','P150','P571','P576','P37','P31','P625') if p in claims}}
                save()
            except Exception as exc: error(name,'entity:'+qid,exc)
            time.sleep(0.4)
        terms=expand_terms(query,d,languages)
        d['equivalences']=terms
        save()
        d.setdefault('expanded_done',[])
        for term in terms:
            if time.monotonic()>deadline: break
            key=term['language']+'|'+term['text']
            if key in d['expanded_done']: continue
            try:
                hits=get(api,{'action':'wbsearchentities','search':term['text'],'language':term['language'],'format':'json','limit':8})['search']
                for h in hits:
                    item=d['hits'].setdefault(h['id'],{'labels':{},'descriptions':{},'exact':False})
                    item['labels'][term['language']]=h.get('label','')
                d['expanded_done'].append(key)
                save()
            except Exception as exc: error(name,'equivalence:'+key,exc)
            time.sleep(0.4)
        # Search file titles and descriptions independently of Wikidata flag claims.
        d.setdefault('commons_queries_done',[])
        d.setdefault('commons',[])
        search_terms=list(dict.fromkeys([query]+[t['text'] for t in terms if d['hits'].get(t['entity'],{}).get('exact')]))[:16]
        for term in search_terms:
            if time.monotonic()>deadline: break
            for symbol in ('flag','banner','coat of arms','standard'):
                if time.monotonic()>deadline: break
                q=term+' '+symbol
                if q in d['commons_queries_done']: continue
                try:
                    j=get('https://commons.wikimedia.org/w/api.php',{'action':'query','list':'search','srsearch':q,'srnamespace':6,'srlimit':30,'format':'json'})
                    merged={v.get('pageid',v.get('title')):v for v in d['commons']}
                    for v in j.get('query',{}).get('search',[]):
                        v['query']=q
                        merged[v.get('pageid',v.get('title'))]=v
                    d['commons']=list(merged.values())
                    d['commons_queries_done'].append(q)
                    save()
                except Exception as exc: error(name,'commons:'+q,exc)
        # FOTW is a research lead, not permission to copy its images.
        d['external_references']=[{'source':'Flags of the World','url':'https://www.crwflags.com/fotw/flags/','query':t,'status':'manual_review'} for t in search_terms]
        save()
        found=[]
        # Reuse the imported index for known candidate identities.
        for qid in d['hits']:
            for row in local_symbols.get(qid,[]):
                found.append({'names':[name,query],'from':date(row[2]),'to':date(row[3]),'file':row[1],'source':'https://commons.wikimedia.org/wiki/Data:FlagsData.tab','status':'unverified','entity':qid,'kind':'flag','identity_exact':d['hits'][qid].get('exact',False)})
        for qid,entity in d['claims'].items():
            for prop,kind in [('P41','flag'),('P94','coat_of_arms')]:
                for c in entity.get('claims',{}).get(prop,[]):
                    file=c.get('mainsnak',{}).get('datavalue',{}).get('value')
                    if not isinstance(file,str): continue
                    start=date(qualifier(c,'P580')); end=date(qualifier(c,'P582'))
                    found.append({'names':[name,query],'from':start,'to':end,'file':file,'source':'https://www.wikidata.org/wiki/'+qid,'status':'unverified','entity':qid,'kind':kind,'rank':c.get('rank'),'identity_exact':d['hits'].get(qid,{}).get('exact',False)})
        route_records(found)
        memory=root/'memoria'
        memory.mkdir(exist_ok=True)
        import hashlib
        key=hashlib.sha256(name.encode()).hexdigest()
        target=memory/(key+'.json')
        previous=json.loads(target.read_text()) if target.exists() else {'evidence':[]}
        evidence=found+[{'kind':'external_reference','status':'unverified','record':v} for v in d.get('external_references',[])]+[{'kind':'commons_candidate','status':'unverified','record':v} for v in d.get('commons',[])]+[{'kind':'document','status':'unverified','record':v} for v in d.get('local',{}).get('records',[])]
        merged={json.dumps(v,sort_keys=True):v for v in previous['evidence']+evidence}
        tmp=target.with_suffix('.tmp')
        tmp.write_text(json.dumps({'name':name,'evidence':list(merged.values()),'discovery':d},ensure_ascii=False)+'\n')
        tmp.replace(target)
        # Preserve candidates for consultation; uncertainty is metadata, not a deletion rule.
        existing={json.dumps(r,sort_keys=True):r for r in state['records']}
        existing.update({json.dumps(r,sort_keys=True):r for r in found})
        state['records']=route_records(list(existing.values()))
        state['entities'][name]={'status':'candidates_available' if found else 'evidence_saved' if evidence else 'investigation_pending','checked':now,'candidates':list(d['hits'])}
        save()
    except Exception as exc: error(name,'investigation',exc)
save()
print('Coverage:',sum(bool(state['entities'][n].get('checked')) for n in names),'/',len(names),'records:',len(state['records']))

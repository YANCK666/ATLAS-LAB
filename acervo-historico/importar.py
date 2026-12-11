"""Import structured evidence without treating missing dates as confirmed."""
import json, pathlib, urllib.request, urllib.parse
ROOT=pathlib.Path(__file__).parent
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'ATLAS-LAB (https://github.com/YANCK666/ATLAS-LAB)'}),timeout=45) as r:
        return json.load(r)
def run():
    out=ROOT/'importados.json'
    state=json.loads(out.read_text()) if out.exists() else {'sources':{},'errors':{}}
    sources={
        'commons': 'https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','prop':'revisions','rvprop':'content','rvslots':'main','format':'json','formatversion':2,'titles':'Data:FlagsData.tab'}),
        'niemela':'https://raw.githubusercontent.com/niemela/flags/master/flags.json'
    }
    for name,url in sources.items():
        try:
            data=fetch(url)
            if not data or (isinstance(data,dict) and 'error' in data): raise ValueError(str(data)[:500])
            if name=='commons':
                raw=data['query']['pages'][0]['revisions'][0]['slots']['main']['content']
                data=json.loads(raw) if isinstance(raw,str) else raw
                if not isinstance(data.get('data'),list): raise ValueError('Invalid table')
            state['sources'][name]={'url':url,'status':'candidate','data':data}
            state['errors'].pop(name,None)
        except Exception as exc:
            state['errors'][name]=str(exc)
        tmp=out.with_suffix('.tmp')
        tmp.write_text(json.dumps(state,ensure_ascii=False)+'\n')
        tmp.replace(out)
    rows=state.get('sources',{}).get('commons',{}).get('data',{}).get('data',[])
    normalized=[]
    for row in rows:
        if not isinstance(row,list) or len(row)<4: continue
        qid,file,start,end=row[:4]
        if not isinstance(qid,str) or not qid.startswith('Q') or not isinstance(file,str): continue
        normalized.append([qid,file,start,end,'Commons FlagsData · acervo importado'])
    target=ROOT/'simbolos-index.json'
    tmp=target.with_suffix('.tmp')
    tmp.write_text(json.dumps({'rows':normalized,'source':'https://commons.wikimedia.org/wiki/Data:FlagsData.tab'},ensure_ascii=False)+'\n')
    tmp.replace(target)
    print('Normalized rows:',len(normalized))
    print('Imported sources:',list(state['sources']),'errors:',state['errors'])
    return state
if __name__=='__main__': run()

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
        'commons': 'https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'jsondata','title':'Data:FlagsData.tab','format':'json'}),
        'niemela':'https://raw.githubusercontent.com/niemela/flags/master/flags.json'
    }
    for name,url in sources.items():
        try:
            data=fetch(url)
            if not data or (isinstance(data,dict) and 'error' in data): raise ValueError(str(data)[:500])
            state['sources'][name]={'url':url,'status':'candidate','data':data}
            state['errors'].pop(name,None)
        except Exception as exc:
            state['errors'][name]=str(exc)
        tmp=out.with_suffix('.tmp')
        tmp.write_text(json.dumps(state,ensure_ascii=False)+'\n')
        tmp.replace(out)
    print('Imported sources:',list(state['sources']),'errors:',state['errors'])
    return state
if __name__=='__main__': run()

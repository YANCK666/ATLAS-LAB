import xml.etree.ElementTree as ET
import urllib.request, urllib.parse, json, re
def request(url,params):
    with urllib.request.urlopen(urllib.request.Request(url+'?'+urllib.parse.urlencode(params),headers={'User-Agent':'ATLAS-LAB (https://github.com/YANCK666/ATLAS-LAB)'}),timeout=25) as r:
        return r.read()
def japan(query):
    raw=request('https://ndlsearch.ndl.go.jp/api/opensearch',{'any':query,'cnt':20})
    root=ET.fromstring(raw)
    return [{'title':i.findtext('title'),'url':i.findtext('link'),'original':ET.tostring(i,encoding='unicode'),'source':'National Diet Library Japan','query':query,'status':'candidate'} for i in root.iter() if i.tag.split('}')[-1]=='item']
def translate(text,source,target):
    if source==target: return text
    from argostranslate import translate as tr
    return tr.translate(text,source,target)
def loc(query):
    data=json.loads(request('https://www.loc.gov/search/',{'q':query,'fo':'json','c':20}))
    return [{'title':i.get('title'),'url':i.get('url'),'original':i,'source':'Library of Congress','query':query,'status':'candidate'} for i in data.get('results',[])]
def france(query):
    raw=request('https://gallica.bnf.fr/SRU',{'operation':'searchRetrieve','version':'1.2','query':'gallica all "'+query.replace('"','')+'"','maximumRecords':20})
    root=ET.fromstring(raw)
    return [{'title':next((v.text for v in i.iter() if v.tag.split('}')[-1]=='title'),None),'url':next((v.text for v in i.iter() if v.tag.split('}')[-1]=='identifier' and (v.text or '').startswith('http')),None),'original':ET.tostring(i,encoding='unicode'),'source':'Bibliothèque nationale de France','query':query,'status':'candidate'} for i in root.iter() if i.tag.split('}')[-1]=='record']
def china(query):
    data=json.loads(request('https://archive.org/advancedsearch.php',{'q':query,'output':'json','rows':20}))
    return [{'title':i.get('title'),'url':'https://archive.org/details/'+i['identifier'],'original':i,'source':'Internet Archive','query':query,'status':'candidate'} for i in data.get('response',{}).get('docs',[]) if i.get('identifier')]
def local_search(name,terms,territories=()):
    key=' '.join([name,*territories]).casefold()
    routes=[]
    if re.search(r'japan|japão|tokugawa|日本',key): routes.append(('ja',japan))
    if re.search(r'france|frança|french|frank',key): routes.append(('fr',france))
    if re.search(r'united states|usa|estados unidos|american',key): routes.append(('en',loc))
    if re.search(r'china|chinese|qing|ming dynasty|中国|中國|清朝|明朝',key): routes.append(('zh',china))
    records=[]; errors=[]
    for lang,provider in routes:
        queries=[t['text'] for t in terms if t['language']==lang]
        if not queries:
            queries={'zh':['中国 历史 地图','中國 歷史 地圖',name],'ja':['日本 歴史 地図',name],'fr':[name],'en':[name]}.get(lang,[name])
        for query in dict.fromkeys(queries):
            try:
                for row in provider(query):
                    row['language']=lang
                    records.append(row)
            except Exception as exc: errors.append(provider.__name__+': '+str(exc))
    return {'status':'partial' if errors else 'queried' if routes else 'provider_not_configured','records':records,'errors':errors}

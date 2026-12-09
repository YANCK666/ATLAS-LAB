import xml.etree.ElementTree as ET
import urllib.request, urllib.parse
def japan(query):
    url='https://ndlsearch.ndl.go.jp/api/opensearch?'+urllib.parse.urlencode({'any':query,'cnt':20})
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'ATLAS-LAB historical research'}),timeout=25) as r:
        root=ET.fromstring(r.read())
    return [{'title':i.findtext('title'),'url':i.findtext('link'),'original':ET.tostring(i,encoding='unicode'),'source':'National Diet Library Japan','query':query,'status':'candidate'} for i in root.findall('.//item')]
def translate(text, source, target):
    from argostranslate import translate as tr
    return tr.translate(text,source,target)
def local_search(name, terms):
    # Routing is provisional; never infer historical sovereignty from this list.
    japan_terms={'japan','japanese empire','imperial japan','empire of japan','tokugawa shogunate','japão','xogunato tokugawa'}
    if name.casefold() not in japan_terms:
        return {'status':'provider_not_configured','records':[]}
    queries=[t['text'] for t in terms if t['language']=='ja']
    if not queries:
        queries=[translate(name,'en','ja')]
    records=[]
    for query in dict.fromkeys(queries):
        records.extend(japan(query))
    return {'status':'queried','records':records}

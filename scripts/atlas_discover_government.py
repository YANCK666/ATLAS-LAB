"""Atlas: descoberta de fontes contemporâneas, candidatos não publicados."""
import argparse, concurrent.futures, json, re, time, socket, ipaddress, urllib.request, urllib.parse, urllib.error, urllib.robotparser, xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
import unicodedata, hashlib, tempfile, subprocess, shutil, functools, threading
from datetime import datetime, timezone
UA='ATLAS-LAB/1.0 (public government source research)'
ROOT=Path('geography/regions')
# Known public sources are test controls, not a per-territory requirement.
SEEDS={'CN-AH':['https://www.ah.gov.cn/','https://wh.ahzwfw.gov.cn/bog-bsdt/static/about.html','https://ahca.miit.gov.cn/xxgk/zfxxgkzl/index.html','https://www.cnjx.gov.cn/XxgkRules/show/2892.html'],'AO-BGU':['https://benguela.gov.ao/']}
TERMS={'CN':'人民政府 官方网站 国徽','TW':'政府 官方網站 徽章','JP':'都道府県 公式サイト 県章','KR':'지방정부 공식 상징','IR':'استانداری نشان رسمی','IQ':'المحافظة الموقع الرسمي الشعار','SA':'إمارة المنطقة الموقع الرسمي الشعار','AE':'الحكومة الموقع الرسمي الشعار','EG':'المحافظة الموقع الرسمي الشعار','BR':'governo estadual brasão site oficial','AO':'governo provincial brasão portal oficial','PT':'governo brasão sítio oficial','MZ':'governo provincial emblema portal oficial','RU':'правительство официальный сайт герб','UA':'обласна адміністрація офіційний сайт герб','FR':'gouvernement site officiel blason','DE':'Landesregierung offizielles Wappen','ES':'gobierno sitio oficial escudo','MX':'gobierno estatal escudo sitio oficial','AR':'gobierno provincial escudo sitio oficial','TR':'valilik resmi sitesi amblem','IN':'राज्य सरकार आधिकारिक प्रतीक','ID':'pemerintah daerah situs resmi lambang','TH':'รัฐบาลจังหวัด เว็บไซต์ ตราประจำจังหวัด','VN':'ủy ban nhân dân cổng thông tin biểu trưng','PL':'urząd oficjalna strona herb','IT':'regione sito ufficiale stemma','NL':'provincie officiële website wapen'}
def gov(url):
    h=(urllib.parse.urlsplit(url).hostname or '').lower()
    return h=='canada.ca' or bool(re.search(r'(^|\.)(gov|gouv|gob|go|govt|gobierno|mil)(\.|$)',h)) or h.endswith(('.gc.ca','.canada.ca','.admin.ch','.bund.de','.gv.at','.overheid.nl','.lg.jp','.nic.in')) or bool(re.fullmatch(r'(?:[a-z0-9-]+\.)?pref\.[a-z0-9-]+\.jp',h))
def safe(url):
    p=urllib.parse.urlsplit(url)
    if p.scheme!='https' or not p.hostname or p.username or p.password or p.port not in (None,443): raise ValueError('URL não HTTPS pública')
    for a in socket.getaddrinfo(p.hostname,443,type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(a[4][0]).is_global: raise ValueError('IP não público')
    return url
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None
opener=urllib.request.build_opener(NoRedirect())
def get(url,limit=1500000,allowed=None,timeout=9):
    for _ in range(4):
        safe(url)
        if allowed and not allowed(url): raise ValueError('host fora do escopo')
        try:
            with opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'*/*'}),timeout=timeout) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise ValueError('arquivo excede limite')
                return r.status,r.headers.get_content_type(),data,r.geturl(),r.headers.get_content_charset() or 'utf-8'
        except urllib.error.HTTPError as e:
            if e.code in (301,302,303,307,308) and e.headers.get('Location'):
                url=urllib.parse.urljoin(url,e.headers['Location']);continue
            raise
    raise ValueError('redirecionamentos excessivos')
def equivalent_host(a,b):
    return (a or '').lower().removeprefix('www.')==(b or '').lower().removeprefix('www.')
@functools.lru_cache(maxsize=128)
def robots_rules(base):
    p=urllib.parse.urlsplit(base)
    for attempt in range(2):
        try:
            _,_,b,_,_=get(base+'/robots.txt',200000,lambda u:equivalent_host(urllib.parse.urlsplit(u).hostname,p.hostname),timeout=12)
            rp=urllib.robotparser.RobotFileParser();rp.parse(b.decode('utf-8','replace').splitlines());return rp
        except urllib.error.HTTPError as e:
            if e.code not in (404,410):print('ATLAS_ROBOTS_HTTP',base,e.code,flush=True)
            # Respect explicit denial. Retry once only for temporary upstream errors.
            if attempt==0 and e.code in (502,503,504):time.sleep(2);continue
            return e.code in (404,410)
        except Exception as e:
            print('ATLAS_ROBOTS_ERROR',base,str(e),flush=True)
            if attempt==0 and ('timed out' in str(e) or 'temporarily unavailable' in str(e).lower()):time.sleep(2);continue
            return False
    return False
def robots(url):
    p=urllib.parse.urlsplit(url); rules=robots_rules(p.scheme+'://'+p.netloc)
    if isinstance(rules,bool):return rules
    allowed=rules.can_fetch(UA,url)
    if not allowed:print('ATLAS_ROBOTS_DENIED',url,flush=True)
    return allowed
class Page(HTMLParser):
    def __init__(self): super().__init__();self.images=[];self.links=[];self.header=0;self.title=False;self.t=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='header':self.header+=1
        if tag=='title':self.title=True
        if tag=='img':
            src=a.get('src') or a.get('data-src')
            if src:self.images.append((src,' '.join(a.get(k) or '' for k in ('alt','title','id','class')),self.header>0))
        if tag=='a' and a.get('href'):self.links.append(a['href'])
    def handle_endtag(self,tag):
        if tag=='header':self.header=max(0,self.header-1)
        if tag=='title':self.title=False
    def handle_data(self,data):
        if self.title:self.t.append(data)
def search(query):
    # Public RSS endpoint. Failure is recorded, not silently treated as no source.
    url='https://www.bing.com/search?'+urllib.parse.urlencode({'q':query,'format':'rss'})
    if not robots(url):raise ValueError('provedor não permite consulta automatizada ou robots indisponível')
    _,_,b,_,_=get(url,500000,lambda u:urllib.parse.urlsplit(u).hostname=='www.bing.com')
    root=ET.fromstring(b)
    return [x.findtext('link') for x in root.findall('.//item') if x.findtext('link')]
def osm_lookup(rows):
    codes=[r['iso'] for r in rows if r['iso'] and re.fullmatch(r'[A-Z]{2}-[A-Z0-9-]+',r['iso'])]
    out={}
    for i in range(0,len(codes),20):
        query='[out:json][timeout:20];('+''.join('relation["ISO3166-2"="'+x+'"];' for x in codes[i:i+20])+');out tags;'
        for host in ('overpass-api.de','overpass.private.coffee'):
            url='https://'+host+'/api/interpreter?'+urllib.parse.urlencode({'data':query})
            try:
                _,_,b,_,_=get(url,2000000,lambda u:urllib.parse.urlsplit(u).hostname==host,timeout=30)
                for e in json.loads(b).get('elements',[]):
                    t=e.get('tags',{});code=t.get('ISO3166-2')
                    if code:out[code]={'name':t.get('name'),'website':t.get('website') or t.get('official_website') or t.get('contact:website'),'osm_relation':e.get('id')}
                break
            except Exception as e:print('ATLAS_OSM_ERROR',host,str(e),flush=True)
        if i+20<len(codes):time.sleep(2)
    return out

# Country-level public directories, not a manual list of individual territories.
DIRECTORIES={
    'JP':['https://www.nga.gr.jp/pref_info/','https://www.e-gov.go.jp/government-directory/local-governments.html'],
    'AO':['https://www.governo.gov.ao/angola/provincias','https://aapc.co.ao/links-uteis/'],
    'IN':['https://igod.gov.in/sg/states','https://www.indianembassynetherlands.gov.in/page/indian-states-and-union-territories/'],
    'CN':['https://www.gov.cn/home/2023-03/29/content_5748954.htm','https://www.xsbn.gov.cn/new_global_nav'],
    'SA':['https://my.gov.sa/en/content/govmechanism','https://mot.gov.sa/en/government-agencies'],
    'BR':['https://bvsms.saude.gov.br/bvs/svs/links_gov_estaduais.php'],
}
class DirectoryPage(HTMLParser):
    def __init__(self):
        super().__init__();self.links=[];self.current=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and a.get('href'):self.current=[a['href'],a.get('title','')]
    def handle_data(self,data):
        if self.current:self.current[1]+=' '+data
    def handle_endtag(self,tag):
        if tag=='a' and self.current:self.links.append(self.current);self.current=None
def normal(v):
    return ''.join(x for x in unicodedata.normalize('NFKD',v.casefold()) if x.isalnum())
def https_candidate(url):
    p=urllib.parse.urlsplit(url)
    if p.scheme=='http':url=urllib.parse.urlunsplit(p._replace(scheme='https'))
    return url if urllib.parse.urlsplit(url).scheme=='https' else None
def directory_lookup(rows):
    for cc in sorted({r['country'] for r in rows}):
        for directory in DIRECTORIES.get(cc,[]):
            host=urllib.parse.urlsplit(directory).hostname
            try:
                if not robots(directory):raise ValueError('robots não permite ou indisponível')
                _,mime,b,final,charset=get(directory,3000000,lambda u:urllib.parse.urlsplit(u).hostname in (host,host.removeprefix('www.')),timeout=12)
                if mime!='text/html':raise ValueError('resposta não HTML: '+mime)
                p=DirectoryPage();p.feed(b.decode(charset,'replace'))
                count=0
                for r in rows:
                    if r['country']!=cc:continue
                    aliases={normal(a) for a in r['aliases'] if (len(normal(a))>=3 or (len(normal(a))>=2 and any(ord(c)>127 for c in a))) and (not r.get('identity_conflicts') or any(e.get('value')==a and '/cldr/' not in e.get('source','') for e in r['name_evidence']))}
                    for href,label in p.links:
                        dest=https_candidate(urllib.parse.urljoin(final,href))
                        if not dest or not gov(dest):continue
                        label_norm=normal(label)
                        if not any(a in label_norm or (2<=len(label_norm)<=4 and all('\u3400'<=ch<='\u9fff' for ch in label_norm) and a.startswith(label_norm)) for a in aliases):continue
                        candidate={'url':dest,'source':directory,'method':'national_directory','anchor':label.strip(),'verification':'candidate; territorial association requires corroboration'}
                        if dest not in [v['url'] for v in r.setdefault('directory_candidates',[])]:r['directory_candidates'].append(candidate);count+=1
                print('ATLAS_DIRECTORY',json.dumps({'country':cc,'url':directory,'links':len(p.links),'matches':count}),flush=True)
            except Exception as e:print('ATLAS_DIRECTORY_ERROR',directory,str(e),flush=True)

# Additional directory records may be extracted by any independent public search/document provider.
# These records are a test fixture, with named official documents and evidence retained.
DOCUMENT_EVIDENCE=[
    {'country':'JP','names':['広島県','Hiroshima','Hiroshima Prefecture'],'url':'https://www.pref.hiroshima.lg.jp/soshiki/19/1168842433111.html','source':'https://www.pref.hiroshima.lg.jp/soshiki/19/1168842433111.html','scope':'second independently located official prefecture profile and symbol explanation'},
    {'country':'JP','names':['広島県','Hiroshima','Hiroshima Prefecture'],'url':'https://www.pref.hiroshima.lg.jp/soshiki/19/kids-02.html','source':'https://www.pref.hiroshima.lg.jp/soshiki/19/kids-02.html','scope':'official prefectural-symbol page; test control, not global per-territory requirement'},
    {'country':'SA','names':['الشرقية','المنطقة الشرقية','Eastern Province','Ash Sharqiyah'],'url':'https://www.sharqiah.gov.sa/en','source':'https://my.gov.sa/ar/agencies/17219','corroboration':'https://www.moi.gov.sa/wps/wcm/connect/93d643e4-43a1-4a0a-8303-4ad30e059448/MOI.pdf?CVID=nriJ9rL&MOD=AJPERES'},
    {'country':'IR','names':['آذربایجان غربی','استان آذربایجان غربی','West Azerbaijan'],'iso':'IR-04','url':'https://www.ostan-ag.gov.ir/','source':'https://assets.publishing.service.gov.uk/media/6968c9343f43dfed1544b093/Iran_Toponymic_Factfile.pdf'},
    {'country':'IR','names':['مازندران','Mazandaran'],'iso':'IR-02','url':'https://www.ostan-mz.ir/','source':'https://assets.publishing.service.gov.uk/media/6968c9343f43dfed1544b093/Iran_Toponymic_Factfile.pdf'},
]
def import_document_evidence(rows):
    # Identity by country and matching original labels. ISO conflicts are retained for review,
    # never automatically applied to borders or assigned to another territory.
    for r in rows:
        original={normal(v) for v in r['aliases'] if v and any(e.get('value')==v and 'cldr/' not in e.get('source','') for e in r['name_evidence'])}
        for item in DOCUMENT_EVIDENCE:
            if item['country']!=r['country']:continue
            named=bool(original.intersection(normal(v) for v in item['names']))
            if named:
                r.setdefault('document_candidates',[]).append(dict(item,method='official_document_evidence',verification='name association; live target and territorial image scope still require validation'))
                if item.get('iso') and r['iso']!=item['iso']:
                    conflict={'id':r['id'],'atlas_iso':r['iso'],'source_iso':item['iso'],'names':item['names'],'source':item['source']}
                    r.setdefault('identity_conflicts',[]).append(conflict)
                    print('ATLAS_IDENTITY_CONFLICT',json.dumps(conflict,ensure_ascii=False),flush=True)
            elif item.get('iso') and item['iso']==r['iso']:
                print('ATLAS_IDENTITY_REJECT',json.dumps({'id':r['id'],'code':r['iso'],'reason':'code matches but original names do not corroborate; keep territorial identity unchanged','source':item['source']},ensure_ascii=False),flush=True)

def identifier_lookup(rows):
    # Fallback only: Wikidata is used as an address book (P856), not as an image source.
    # Validate all returned links independently at the official host.
    ids=sorted({r['qid'] for r in rows if re.fullmatch(r'Q[1-9][0-9]*',r['qid'] or '')})
    lookup={};symbol_lookup={};lifecycle={};historical_addresses={}
    for i in range(0,len(ids),15):
        url='https://www.wikidata.org/w/api.php?'+urllib.parse.urlencode({'action':'wbgetentities','ids':'|'.join(ids[i:i+15]),'props':'claims','format':'json'})
        try:
            _,mime,b,_,_=get(url,16000000,lambda u:urllib.parse.urlsplit(u).hostname=='www.wikidata.org',timeout=15)
            if mime!='application/json':raise ValueError('resposta não JSON: '+mime)
            data=json.loads(b)
            if 'error' in data:raise ValueError(str(data['error']))
            for qid,ent in data.get('entities',{}).items():
                claims=ent.get('claims',{})
                candidates=[];historic=[];symbols=[]
                def times(claim,prop):
                    return [v['datavalue']['value']['time'] for v in claim.get('qualifiers',{}).get(prop,[]) if isinstance(v.get('datavalue',{}).get('value'),dict) and v['datavalue']['value'].get('time')]
                for prop,kind in [('P94','coat_of_arms'),('P41','flag')]:
                    for claim in claims.get(prop,[]):
                        if claim.get('rank')=='deprecated':continue
                        v=claim.get('mainsnak',{}).get('datavalue',{}).get('value')
                        if not isinstance(v,str) or not v.strip():continue
                        refs=[]
                        for ref in claim.get('references',[]):
                            for snak in ref.get('snaks',{}).get('P854',[]):
                                val=snak.get('datavalue',{}).get('value')
                                if isinstance(val,str):refs.append(val)
                        symbols.append({'file':v,'kind':kind,'claim_id':claim.get('id'),'rank':claim.get('rank'),'valid_from':times(claim,'P580'),'valid_to':times(claim,'P582'),'reference_urls':list(dict.fromkeys(refs))})
                symbol_lookup[qid]=symbols
                ended=[v.get('mainsnak',{}).get('datavalue',{}).get('value',{}).get('time') for v in claims.get('P576',[]) if isinstance(v.get('mainsnak',{}).get('datavalue',{}).get('value'),dict)]
                lifecycle[qid]={'reported_dissolution_dates':[x for x in ended if x],'source':'https://www.wikidata.org/wiki/'+qid,'verification':'secondary claim; absence of date is not proof of active government'}
                for claim in claims.get('P856',[]):
                    if claim.get('rank')=='deprecated':continue
                    v=claim.get('mainsnak',{}).get('datavalue',{}).get('value')
                    if not isinstance(v,str):continue
                    u=https_candidate(v)
                    if claim.get('qualifiers',{}).get('P582'):
                        if u and gov(u):historic.append({'url':u,'valid_to':times(claim,'P582')})
                        continue
                    if u and gov(u):
                        candidates.append({'url':u,'source':'https://www.wikidata.org/wiki/'+qid,'method':'identifier_P856','original_url':v,'verification':'address candidate only'})
                        # Standard Indian government namespace alternative; independently verify HTTPS and robots.
                        h=urllib.parse.urlsplit(u).hostname or ''
                        if h.endswith('.nic.in'):
                            p=urllib.parse.urlsplit(u); alt=urllib.parse.urlunsplit(p._replace(netloc=h[:-7]+'.gov.in'))
                            candidates.append({'url':alt,'source':u,'method':'government_namespace_candidate','verification':'candidate only; different official public domain if verified'})
                lookup[qid]=candidates;historical_addresses[qid]=historic
        except Exception as e:print('ATLAS_IDENTIFIER_ERROR',str(e),flush=True)
        if i+15<len(ids):time.sleep(1)
    for r in rows:
        if r['qid'] in lookup:r['identifier_candidates']=lookup[r['qid']]
        if r['qid'] in symbol_lookup:r['symbol_claims']=symbol_lookup[r['qid']]
        if r['qid'] in lifecycle:r['lifecycle_evidence']=lifecycle[r['qid']]
        if r['qid'] in historical_addresses:r['historical_address_candidates']=historical_addresses[r['qid']]
    print('ATLAS_IDENTIFIER',json.dumps({'queried':len(ids),'returned':len(lookup),'with_address':sum(bool(v) for v in lookup.values())}),flush=True)

def names(*values):
    return list(dict.fromkeys(x.strip() for v in values if isinstance(v,str) for x in re.split(r'[|;]',v) if x.strip()))
def presentation_names():
    # Read the existing Atlas labels directly, never retype or discard them.
    html=Path('index.html').read_text()
    m=re.search(r'const label=regionalText\|\|\((\{[^{}]+\})\)\[p\.adm1_code\]',html)
    if not m:raise ValueError('acervo de nomes da apresentação não encontrado; revisar adaptador')
    return json.loads(m.group(1))
def catalog():
    index=json.loads((ROOT/'index.json').read_text())
    existing=json.loads(Path('flags/regional-public.json').read_text())
    labels=presentation_names()
    by_id={}
    for row in index:
        by_id.setdefault(row.get('id'),[]).append(row)
    out={}
    for key in sorted({r['key'] for r in index}):
        for f in json.loads((ROOT/(key+'.json')).read_text())['features']:
            p=f['properties']; ident=p.get('adm1_code')
            if not ident:continue
            linked=by_id.get(ident,[])
            local=names(p.get('name_local'),labels.get(ident))
            aliases=names(*local,p.get('name'),p.get('name_en'),p.get('name_pt'),*(r.get('name') for r in linked))
            iso=p.get('iso_a2') or next((r.get('iso') for r in linked if r.get('iso')),'')
            evidence=[]
            for field in ('name_local','name','name_en','name_pt'):
                if p.get(field):evidence.append({'value':p[field],'source':str(ROOT/(key+'.json')),'field':field})
            if ident in labels:evidence.append({'value':labels[ident],'source':'index.html','field':'existing presentation label','verification':'existing Atlas label; provenance not independently confirmed'})
            for row in linked:
                if row.get('name'):evidence.append({'value':row['name'],'source':str(ROOT/'index.json'),'field':'name'})
            state='local_field' if p.get('name_local') else 'reused_presentation' if local else 'other_names_available' if aliases else 'identifiers_only'
            out[ident]={'id':ident,'iso':p.get('iso_3166_2'),'country':iso,'admin':p.get('admin') or next((r.get('alias') for r in linked if r.get('alias')),None),'aliases':aliases,'native_names':local,'native_available':bool(local),'native_field_present':bool(p.get('name_local')),'name_state':state,'name_evidence':evidence,'qid':p.get('wikidataid'),'existing':p.get('wikidataid') in existing,'coordinates':[p.get('latitude'),p.get('longitude')],'geometry_source':str(ROOT/(key+'.json')),'geometry_properties':p,'index_records':linked}
    return list(out.values())
def cldr_enrich(rows):
    # ISO 3166-2 -> local-language names, independent of text matching.
    base='https://raw.githubusercontent.com/unicode-org/cldr/release-48/common/'
    allow=lambda u:urllib.parse.urlsplit(u).hostname=='raw.githubusercontent.com'
    try:
        _,_,data,_,_=get(base+'supplemental/supplementalData.xml',3000000,allow,timeout=20)
        root=ET.fromstring(data)
    except Exception as e:
        print('ATLAS_CLDR_ERROR',str(e),flush=True);return
    langs={}
    for t in root.findall('.//territoryInfo/territory'):
        official=[x.get('type') for x in t.findall('languagePopulation') if x.get('officialStatus') in ('official','de_facto_official','official_regional') and x.get('type')]
        if official:langs[t.get('type')]=official
    # Keep official languages as alternatives, not a prerequisite for acquisition.
    wanted={l for r in rows if r['iso'] for l in langs.get(r['country'],[]) }
    def load(lang):
        try:
            _,_,b,_,_=get(base+'subdivisions/'+lang+'.xml',2000000,allow,timeout=15)
            return lang,{x.get('type'):x.text for x in ET.fromstring(b).findall('.//subdivision') if x.text and not x.get('alt')}
        except Exception as e:
            print('ATLAS_CLDR_LANGUAGE',lang,str(e),flush=True);return lang,{}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        dictionaries=dict(pool.map(load,sorted(wanted)))
    added=0
    for r in rows:
        code=(r['iso'] or '').lower().replace('-','')
        found=[]
        for lang in langs.get(r['country'],[]):
            v=dictionaries.get(lang,{}).get(code)
            if not v:continue
            found.append(v)
            r['name_evidence'].append({'value':v,'source':base+'subdivisions/'+lang+'.xml','field':code,'language':lang,'verification':'CLDR ISO association; not proof of historical usage'})
        if found:
            if not r['native_available']:
                r['name_state']='cldr_localized';added+=1
            r['native_names']=names(*r['native_names'],*found)
            r['native_available']=bool(r['native_names'])
            r['aliases']=names(*r['aliases'],*r['native_names'])
    print('ATLAS_CLDR',json.dumps({'languages':len(wanted),'loaded':sum(bool(x) for x in dictionaries.values()),'new_name_records':added}),flush=True)

# Discovery is separate from confirmation. A URL, logo, or raster is never a verified
# territorial emblem merely because a public government site supplied its bytes.
SYMBOL_TERM=re.compile(r'logo|emblem|coats?[\s_-]*of[\s_-]*arms|wappen|blason|bras[aã]o|escudo|herb|herald|crest|国徽|國徽|徽章|県章|都章|府章|道章|герб|نشان|شعار|s[eí]mbolo|symbole|symbol|flag|bandeira|bandera',re.I)
STRONG_TERM=re.compile(r'coats?[\s_-]*of[\s_-]*arms|wappen|blason|bras[aã]o|escudo|herb|herald|県章|都章|府章|道章|герб|国徽|國徽|徽章|شعار|نشان|emblem',re.I)
CSS_URL=re.compile(r"""url\(\s*['"]?([^'")\s]+)['"]?\s*\)""",re.I)
CSS_RULE=re.compile(r'([^{}]+)\{([^{}]*)\}')
REGISTRY_SOURCES={
    'ZA':{'url':'https://www.nationalarchives.gov.za/index.php/provincial-coats-arms','mode':'image_labels','scope':'provincial arms catalogue'},
    'CA':{'url':'https://www.canada.ca/en/canadian-heritage/services/provincial-territorial-symbols-canada.html','mode':'linked_pages','scope':'provincial and territorial symbols catalogue'},
}
PDF_SOURCES=[
    {'country':'ZA','url':'https://www.gov.za/sites/default/files/gcis_documents/National-Identity-Passport-booklet.pdf','page':13,'scope':'provincial heraldry catalogue'},
    {'country':'SA','url':'https://www.sharqiah.gov.sa/sites/default/files/2026-11/dlyl_alhwyt_albsryt_lamart_almntqt_alshrqyt.pdf','page':4,'names':['الشرقية','المنطقة الشرقية','Eastern Province'],'scope':'official visual identity manual'},
    {'country':'IN','url':'https://cdnbbsr.s3waas.gov.in/s395192c98732387165bf8e396c0f2dad2/uploads/2026/08/202608041863839492.pdf','page':1,'names':['Ladakh','लद्दाख़'],'scope':'administrative document; national emblem candidate, not province arms'},
]
class ExtendedPage(Page):
    def __init__(self):
        super().__init__();self.styles=[];self.css_urls=[];self.style_depth=0;self.extra=[];self.anchor=None;self.anchor_links=[];self.registry_images=[]
    def handle_starttag(self,tag,attrs):
        super().handle_starttag(tag,attrs);a=dict(attrs)
        context=' '.join(a.get(k) or '' for k in ('alt','title','aria-label','id','class'))
        if a.get('style'):
            for u in CSS_URL.findall(a['style']):
                if SYMBOL_TERM.search(context+' '+u):self.extra.append((u,context,'inline_css'))
        if tag=='img' and (a.get('src') or a.get('data-src')):
            self.registry_images.append((a.get('src') or a.get('data-src'),a.get('alt') or a.get('title') or '',False))
        if tag in ('img','source'):
            for candidate in (a.get('srcset') or a.get('data-srcset') or '').split(',')[:3]:
                u=candidate.strip().split()
                if u and SYMBOL_TERM.search(context+' '+u[0]):self.extra.append((u[0],context,'srcset'))
        if tag=='link':
            rel=(a.get('rel') or '').lower().split();u=a.get('href')
            if u and 'stylesheet' in rel:self.css_urls.append(u)
            # Do not count favicons as territorial evidence.
        if tag=='style':self.style_depth+=1
        if tag=='a' and a.get('href'):self.anchor=[a['href'],a.get('title') or '']
    def handle_data(self,data):
        super().handle_data(data)
        if self.style_depth:self.styles.append(data)
        if self.anchor:self.anchor[1]+=' '+data
    def handle_endtag(self,tag):
        super().handle_endtag(tag)
        if tag=='style':self.style_depth=max(0,self.style_depth-1)
        if tag=='a' and self.anchor:self.anchor_links.append(self.anchor);self.anchor=None
def css_assets(css):
    for selector,body in CSS_RULE.findall(css):
        for u in CSS_URL.findall(body):
            if SYMBOL_TERM.search(selector+' '+u):yield u,selector.strip()[:160],'css_background'
def inline_svg_assets(html):
    # Store only the digest and metadata; no executable SVG is rendered or published.
    for m in re.finditer(r'<svg\b[^>]*>.*?</svg\s*>',html,re.I|re.S):
        raw=m.group(0)
        if len(raw)>300000:continue
        opening=raw.split('>',1)[0]
        title=re.search(r'<title\b[^>]*>(.*?)</title>',raw,re.I|re.S)
        ctx=opening+' '+(title.group(1) if title else '')
        if not SYMBOL_TERM.search(ctx):continue
        b=raw.encode()
        yield {'url':None,'context':ctx[:300],'method':'inline_svg','classification':'candidate_unverified','license':'unknown','valid_from':None,'status':200,'mime':'image/svg+xml','bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
def normalized_asset_url(base,src):
    u=urllib.parse.urljoin(base,src)
    p=urllib.parse.urlsplit(u)
    if p.scheme!='https' or not p.hostname:return None
    return urllib.parse.urlunsplit(p._replace(fragment=''))
def documented_symbol_date(text):
    m=re.search(r'(\d{4})\)?\s*年?\s*(\d{1,2})月(\d{1,2})日\s*(?:制定|採用|公布)',text)
    if m:
        y,mo,d=map(int,m.groups())
        try:return datetime(y,mo,d).date().isoformat()
        except ValueError:return None
    return None
def image_candidate(url,context,method,allowed,territorial_target=None,territorial_source=None,territorial_basis='exact title or caption in official heraldic registry',**kwargs):
    a={'url':url,'context':context[:500],'method':method,'classification':'candidate_unverified','license':'unknown','valid_from':None,**kwargs}
    try:
        if not allowed(url):raise ValueError('host fora do escopo')
        if not robots(url):raise ValueError('robots não permite ou indisponível')
        st,mt,bb,_,_=get(url,3000000,allowed,timeout=9)
        if not mt.startswith('image/'):raise ValueError('resposta não gráfica: '+mt)
        a.update(status=st,mime=mt,bytes=len(bb),sha256=hashlib.sha256(bb).hexdigest())
        if territorial_target:
            explicit_date=documented_symbol_date(context)
            if explicit_date:a['documented_adoption_date']=explicit_date
            try:
                target=territorial_target
                if target.get('existing'):
                    manifest=json.loads(Path('flags/regional-public.json').read_text())
                    a['visual_comparison']=compare_atlas_reference(bb,target,manifest)
                else:
                    a['staged_candidate']=stage_territorial_image(bb,target['id'],territorial_source or url)
                    a['staged_candidate'].update({'asset_url':url,'territorial_basis':territorial_basis,'source_label':context,'coordinates':target.get('coordinates'),'documented_adoption_date':explicit_date})
                    print('ATLAS_STAGED',json.dumps(a['staged_candidate'],ensure_ascii=False),flush=True)
            except Exception as e:a['candidate_processing_error']=str(e)
    except Exception as e:a['error']=str(e)
    return a
def registry_aliases(r):
    # Only existing (pre-CLDR) names, to avoid association by an outdated ISO alone.
    return {normal(v) for v in names(*[e['value'] for e in r['name_evidence'] if e.get('value') and '/cldr/' not in e.get('source','')]) if len(normal(v))>=3}
def alias_matches(label,r):
    n=normal(label)
    if not n:return False
    return n in registry_aliases(r)
def registry_lookup(rows):
    results=[]
    for cc,source in REGISTRY_SOURCES.items():
        targets=[r for r in rows if r['country']==cc]
        if not targets:continue
        url=source['url'];host=urllib.parse.urlsplit(url).hostname
        allowed=lambda u:equivalent_host(urllib.parse.urlsplit(u).hostname,host)
        result={'country':cc,'url':url,'mode':source['mode'],'examined':len(targets),'matched':[],'errors':[]}
        try:
            if not robots(url):raise ValueError('robots não permite ou indisponível')
            _,mime,b,final,charset=get(url,5000000,allowed,timeout=14)
            if mime!='text/html':raise ValueError('resposta não HTML')
            p=ExtendedPage();p.feed(b.decode(charset,'replace'));result['status']=200
            if source['mode']=='image_labels':
                for src,label,header in p.registry_images:
                    for r in targets:
                        if not alias_matches(label,r):continue
                        u=normalized_asset_url(final,src)
                        if not u or not allowed(u):continue
                        asset=image_candidate(u,label,'national_heraldic_registry',allowed,territorial_target=r,territorial_source=url)
                        result['matched'].append({'id':r['id'],'name':label,'source':url,'asset':asset,'existing':r['existing']})
            else:
                for href,label in p.anchor_links:
                    for r in targets:
                        if not alias_matches(label,r):continue
                        dest=normalized_asset_url(final,href)
                        if not dest or not allowed(dest):continue
                        if any(x['id']==r['id'] and x.get('page')==dest for x in result['matched']):continue
                        try:
                            if not robots(dest):raise ValueError('robots não permite ou indisponível')
                            _,mime,bb,final2,cs=get(dest,4000000,allowed,timeout=12)
                            if mime!='text/html':raise ValueError('resposta não HTML')
                            sub=ExtendedPage();sub.feed(bb.decode(cs,'replace'))
                            for src,alt,header in sub.images:
                                if not STRONG_TERM.search(alt+' '+src):continue
                                if re.search(r'canada[-_ ]?(wordmark|flag|symbol)|government of canada|symbol of the government|sig-blk',alt+' '+src,re.I):continue
                                u=normalized_asset_url(final2,src)
                                if not u or not allowed(u):continue
                                a=image_candidate(u,alt,'national_heraldic_registry',allowed,territorial_target=r,territorial_source=dest)
                                result['matched'].append({'id':r['id'],'name':label.strip(),'source':url,'page':dest,'asset':a,'existing':r['existing']})
                                if a.get('sha256'):break
                        except Exception as e:result['errors'].append({'id':r['id'],'page':dest,'error':str(e)})
        except Exception as e:result['errors'].append({'error':str(e)})
        result['territories_with_assets']=len({m['id'] for m in result['matched'] if m['asset'].get('sha256')})
        result['distinct_assets']=len({m['asset']['sha256'] for m in result['matched'] if m['asset'].get('sha256')})
        print('ATLAS_REGISTRY',json.dumps(result,ensure_ascii=False),flush=True);results.append(result)
    return results

def visual_pixels(raw):
    """Visual fingerprint from pixels only, independent of labels and filenames."""
    import pymupdf as mu
    if raw.startswith(b'\x89PNG\r\n\x1a\n'):fmt='png'
    elif raw.startswith(b'\xff\xd8'):fmt='jpeg'
    elif raw.startswith(b'GIF'):fmt='gif'
    elif raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':fmt='webp'
    elif b'<svg' in raw[:4096].lower():fmt='svg'
    else:raise ValueError('unsupported graphical format')
    with mu.open(stream=raw,filetype=fmt) as doc:
        page=doc[0];rect=page.rect
        if rect.width<=0 or rect.height<=0:raise ValueError('empty image')
        scale=240/max(rect.width,rect.height)
        pix=page.get_pixmap(matrix=mu.Matrix(scale,scale),colorspace=mu.csRGB,alpha=False)
        w,h=pix.width,pix.height;src=pix.samples
    # Remove external white canvas only; the emblem's own white details remain.
    pts=[]
    for y in range(h):
        for x in range(w):
            k=(y*w+x)*3;r,g,b=src[k:k+3]
            if min(r,g,b)<224:pts.append((x,y))
    if len(pts)<16:raise ValueError('image has insufficient visible detail')
    x0=min(x for x,y in pts);x1=max(x for x,y in pts)+1
    y0=min(y for x,y in pts);y1=max(y for x,y in pts)+1
    pw,ph=x1-x0,y1-y0
    # Fit shape to a common canvas while keeping the aspect ratio.
    step=max(pw,ph)/60
    left=(64-pw/step)/2;top=(64-ph/step)/2
    out=bytearray([255])*(64*64*3)
    for y in range(64):
        for x in range(64):
            ix=int((x-left)*step+x0);iy=int((y-top)*step+y0)
            if not (x0<=ix<x1 and y0<=iy<y1) or x<left or y<top:continue
            i=(iy*w+ix)*3;j=(y*64+x)*3
            out[j:j+3]=src[i:i+3]
    return bytes(out)

def robust_pigment_mask(raw):
    import pymupdf as mu
    import math
    if raw.startswith(b'\x89PNG'):fmt='png'
    elif raw.startswith(b'\xff\xd8'):fmt='jpeg'
    elif raw.startswith(b'GIF'):fmt='gif'
    elif raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':fmt='webp'
    elif b'<svg' in raw[:4096].lower():fmt='svg'
    else:raise ValueError('format')
    with mu.open(stream=raw,filetype=fmt) as doc:
        p=doc[0];q=p.get_pixmap(matrix=mu.Matrix(240/max(p.rect.width,p.rect.height),240/max(p.rect.width,p.rect.height)),alpha=False,colorspace=mu.csRGB)
        w,h=q.width,q.height; b=q.samples
    # Conservative mask for actual pigment, rather than light compression grain.
    mask=[(min(b[i:i+3])<200 and (max(b[i:i+3])-min(b[i:i+3])>40 or max(b[i:i+3])<190)) for i in range(0,len(b),3)]
    pts=[(x,y) for y in range(1,h-1) for x in range(1,w-1) if mask[y*w+x] and sum(mask[(y+dy)*w+x+dx] for dx,dy in ((0,1),(0,-1),(1,0),(-1,0)))>=2]
    if len(pts)<16:raise ValueError('no strong foreground')
    x0=min(x for x,y in pts);x1=max(x for x,y in pts)+1;y0=min(y for x,y in pts);y1=max(y for x,y in pts)+1
    pw,ph=x1-x0,y1-y0; step=max(pw,ph)/60; left=(64-pw/step)/2;top=(64-ph/step)/2
    out=set();color=[]
    for y in range(64):
        for x in range(64):
            ix=math.floor((x-left+0.5)*step+x0);iy=math.floor((y-top+0.5)*step+y0)
            if x0<=ix<x1 and y0<=iy<y1 and mask[iy*w+ix]:
                out.add((x,y));color.append(b[(iy*w+ix)*3:(iy*w+ix)*3+3])
    return out,color,pw/ph

def robust_variant_compare(a,b):
    A,ca,ra=robust_pigment_mask(a);B,cb,rb=robust_pigment_mask(b)
    if not A or not B:raise ValueError('empty foreground')
    C=max(({(x+dx,y+dy) for x,y in B} for dx in range(-2,3) for dy in range(-2,3)),key=lambda C:len(A&C)/len(A|C))
    shape=len(A&C)/len(A|C)
    def edges(points):
        return {p for p in points if any((p[0]+dx,p[1]+dy) not in points for dx,dy in ((0,1),(1,0),(0,-1),(-1,0)))}
    def expand(points):
        return {(x+dx,y+dy) for x,y in points for dx in range(-2,3) for dy in range(-2,3) if dx*dx+dy*dy<=4}
    E,F=edges(A),edges(C)
    edge=(len(E&expand(F))/max(1,len(E))+len(F&expand(E))/max(1,len(F)))/2
    def mean(c):return tuple(sum(p[k] for p in c)/len(c) for k in range(3))
    color=1-sum(abs(x-y) for x,y in zip(mean(ca),mean(cb)))/765
    aspect=min(ra,rb)/max(ra,rb)
    # Pilot-tested conservative supplemental criteria, not proof of territorial identity.
    ok=shape>=.83 and edge>=.87 and color>=.90 and aspect>=.95
    return {'silhouette':round(shape,4),'tolerant_edge':round(edge,4),'pigment':round(color,4),'aspect':round(aspect,4),'strong_variant_support':ok}

def visual_compare(a,b):
    # Compare identical or visually close renderings, not merely matching filenames.
    aa=visual_pixels(a);bb=visual_pixels(b)
    n=len(aa)//3;union=inter=dist=0;edge_a=edge_b=edge_both=0
    luma_a=[];luma_b=[]
    for i in range(n):
        j=i*3;pa=aa[j:j+3];pb=bb[j:j+3]
        fa=min(pa)<225;fb=min(pb)<225
        if fa or fb:
            union+=1;inter+=fa and fb
            dist+=sum(abs(x-y) for x,y in zip(pa,pb))/765
        luma_a.append(sum(pa)/3);luma_b.append(sum(pb)/3)
    for i in range(n):
        if i%64==63 or i>=n-64:continue
        ea=max(abs(luma_a[i]-luma_a[i+1]),abs(luma_a[i]-luma_a[i+64]))>45
        eb=max(abs(luma_b[i]-luma_b[i+1]),abs(luma_b[i]-luma_b[i+64]))>45
        edge_a+=ea;edge_b+=eb;edge_both+=ea and eb
    shape=inter/max(1,union);color=1-dist/max(1,union);edge=2*edge_both/max(1,edge_a+edge_b)
    score=.45*color+.35*shape+.20*edge
    if a==b or aa==bb:code=1;state='identical_render'
    elif (color>=.84 and shape>=.82 and edge>=.60) or (color>=.93 and shape>=.93 and edge>=.50):code=1;state='strong_visual_match'
    elif color<.61 or shape<.55:code=0;state='different_visual_render'
    else:code=None;state='review_visual_variant'
    result={'match_code':code,'state':state,'score':round(score,4),'color':round(color,4),'silhouette':round(shape,4),'edge':round(edge,4),'method':'rasterized_visual_content_v1','meaning_verified':False,'territorial_identity_verified':False}
    if code is None:
        try:
            robust=robust_variant_compare(a,b);result['robust_variant']=robust
            if robust['strong_variant_support']:
                result.update(match_code=1,state='strong_visual_variant_match',method='rasterized_visual_content_v1+pigment_contour_v2')
        except Exception as exc:result['robust_variant_error']=str(exc)
    return result

def read_atlas_reference(path):
    local=Path(path)
    if not path.startswith('flags/regional/') or '..' in local.parts:raise ValueError('invalid catalog path')
    if local.is_file():return local.read_bytes()
    import os
    ref=os.environ.get('GITHUB_SHA','main')
    if ref!='main' and not re.fullmatch(r'[0-9a-f]{40}',ref):raise ValueError('invalid repository reference')
    u='https://raw.githubusercontent.com/YANCK666/ATLAS-LAB/'+ref+'/'+urllib.parse.quote(path,safe='/')
    _,_,data,_,_=get(u,5000000,lambda u:urllib.parse.urlsplit(u).hostname=='raw.githubusercontent.com',timeout=10)
    return data

def compare_atlas_reference(raw,target,manifest,official_refs=None):
    path=manifest.get(target.get('qid'))
    result={'territory':target['id'],'candidate_path':path}
    if not path:return {**result,'match_code':None,'state':'no_local_candidate'}
    try:
        data=read_atlas_reference(path)
        compared=visual_compare(raw,data)
        # Blind visual tournament: score all known official symbols, irrespective of filename or territory name.
        # Only after ranking compare the best image's territorial ID to the known Atlas territory.
        if official_refs and len(official_refs)>1:
            ranks=[]
            for other_id,other_bytes in official_refs.items():
                metrics=compared if other_id==target['id'] else visual_compare(other_bytes,data)
                ranks.append({'id':other_id,**{k:metrics[k] for k in ('score','color','silhouette','edge','match_code')}})
            ranks.sort(key=lambda x:x['score'],reverse=True)
            best=ranks[0];gap=round(best['score']-ranks[1]['score'],4);top_matches=best['id']==target['id']
            compared.update({'blind_rank':next(i+1 for i,v in enumerate(ranks) if v['id']==target['id']),'blind_top_id':best['id'],'blind_margin':gap,'blind_scores':ranks,'relative_visual_support':bool(top_matches and gap>=.05 and best['score']>=.60 and best['silhouette']>=.60)})
        return {**result,**compared}
    except Exception as e:return {**result,'match_code':None,'state':'visual_comparison_error','error':str(e)}

def stage_territorial_image(raw,ident,source,mime='image/png',root=None):
    """Write candidate bytes to the LAB evidence artifact, never to flags/regional-public.json."""
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',ident):raise ValueError('invalid territorial ID')
    if not raw or len(raw)>5000000:raise ValueError('candidate byte limit')
    # Validate decodable image bytes instead of accepting a file extension or HTTP MIME alone.
    import pymupdf as mu
    if raw.startswith(b'\x89PNG\r\n\x1a\n'):extension='png'
    elif raw.startswith(b'\xff\xd8'):extension='jpeg'
    elif raw.startswith((b'GIF87a',b'GIF89a')):extension='gif'
    elif raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':extension='webp'
    elif b'<svg' in raw[:4096].lower():extension='svg'
    else:raise ValueError('unsupported staging format')
    with mu.open(stream=raw,filetype=extension) as doc:
        rect=doc[0].rect
        if rect.width<=0 or rect.height<=0:raise ValueError('empty visual')
        width,height=round(rect.width),round(rect.height)
    sha=hashlib.sha256(raw).hexdigest()
    base=Path(root or 'atlas-discovery/candidate-assets')
    dest=base/ident/(sha+'.'+extension);dest.parent.mkdir(parents=True,exist_ok=True)
    if not dest.exists():
        # Atomic replacement prevents a partially written file being counted.
        with tempfile.NamedTemporaryFile(dir=dest.parent,delete=False) as tmp:
            tmp.write(raw);temp_path=Path(tmp.name)
        temp_path.replace(dest)
    stored=dest.read_bytes()
    if hashlib.sha256(stored).hexdigest()!=sha or len(stored)!=len(raw):raise ValueError('candidate readback integrity mismatch')
    return {'territory_id':ident,'path':str(dest),'sha256':sha,'bytes':len(stored),'width_points':width,'height_points':height,
            'source':source,'integrity':'verified_readback','state':'candidate_staged_not_published','publication_eligible':False,'rights':'not_assessed'}

def mupdf_extract(path,page,targets,compare_atlas=False,stage_source=None):
    import pymupdf as mu
    with mu.open(str(path)) as pdf:
        if page<1 or page>len(pdf):raise ValueError('página fora do PDF')
        p=pdf[page-1]
        text=p.get_text('text')
        render=p.get_pixmap(matrix=mu.Matrix(1.6,1.6),alpha=False).tobytes('png')
        infos=p.get_image_info(xrefs=True)
        assets=[];raw_by_index={}
        for k,info in enumerate(infos[:60]):
            rect=mu.Rect(info['bbox']) & p.rect
            if rect.is_empty or rect.width<15 or rect.height<15:continue
            raw=p.get_pixmap(matrix=mu.Matrix(1.5,1.5),clip=rect,alpha=False).tobytes('png')
            raw_by_index[k]=raw
            assets.append({'index':k,'bbox':list(rect),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'xref':info.get('xref',0)})
        # Use labels that are visible in the actual PDF, not merely page order or guessed coordinates.
        line_groups={}
        for word in p.get_text('words'):
            key=(word[5],word[6]);line_groups.setdefault(key,[]).append(word)
        labels=[]
        alias_index={}
        for r in targets:
            for a in registry_aliases(r):alias_index.setdefault(a,set()).add(r['id'])
        # PDF producers often store all labels in a single text line, even across columns.
        # Match whole contiguous word spans and use their own bounding boxes, not the entire row.
        for group in line_groups.values():
            group=sorted(group,key=lambda w:w[0])
            for i in range(len(group)):
                for j in range(i+1,min(len(group),i+8)+1):
                    segment=group[i:j]
                    if any(b[0]-a[2]>28 for a,b in zip(segment,segment[1:])):break
                    phrase=' '.join(w[4] for w in segment)
                    ids=alias_index.get(normal(phrase),set())
                    if len(ids)!=1:continue
                    rect=mu.Rect(min(w[0] for w in segment),min(w[1] for w in segment),max(w[2] for w in segment),max(w[3] for w in segment))
                    labels.append({'id':next(iter(ids)),'text':phrase,'bbox':list(rect)})
        # Another layout fallback: native PDF text search can locate labels across different blocks.
        for r in targets:
            if any(x['id']==r['id'] for x in labels):continue
            for alias in names(*[e['value'] for e in r['name_evidence'] if e.get('value') and '/cldr/' not in e.get('source','')]):
                for variant in (alias,alias.replace('-',' ')):
                    if len(normal(variant))<3 or alias_index.get(normal(variant))!={r['id']}:continue
                    hits=p.search_for(variant)
                    # Strictly single location; do not resolve ambiguous duplicates by guessing.
                    if len(hits)==1:
                        labels.append({'id':r['id'],'text':variant,'bbox':list(hits[0])});break
                if any(x['id']==r['id'] for x in labels):break
        associated=[]
        unique_labels={x['id']:x for x in labels if sum(y['id']==x['id'] for y in labels)==1}
        for ident,lab in unique_labels.items():
            x0,y0,x1,y1=lab['bbox'];cx=(x0+x1)/2
            choices=[]
            for a in assets:
                ax0,ay0,ax1,ay1=a['bbox'];acx=(ax0+ax1)/2
                gap=y0-ay1
                # Emblem must be spatially near and above its own visible caption.
                if -5<=gap<=80 and ax0-8<=cx<=ax1+8 and (ax1-ax0)<p.rect.width*0.65 and (ay1-ay0)<p.rect.height*0.65:
                    choices.append((abs(gap)+abs(acx-cx)*0.5,a))
            if not choices:continue
            choices.sort(key=lambda q:q[0]);best=choices[0][1]
            if len(choices)>1 and choices[1][0]-choices[0][0]<5:continue
            associated.append({'id':ident,'label':lab['text'],'asset':best,'existing':next((r.get('existing',False) for r in targets if r['id']==ident),False),'method':'visible_pdf_caption_and_nearby_image','verification':'association candidate; verify visual scope and rights'})
        # Do not let one image be matched to several regions.
        associated=[x for x in associated if sum(z['asset']['index']==x['asset']['index'] for z in associated)==1]
        if compare_atlas:
            manifest=json.loads(Path('flags/regional-public.json').read_text())
            by_id={r['id']:r for r in targets}
            official_refs={m['id']:raw_by_index[m['asset']['index']] for m in associated}
            for m in associated:
                m['visual_comparison']=compare_atlas_reference(raw_by_index[m['asset']['index']],by_id[m['id']],manifest,official_refs)
                print('ATLAS_VISUAL',json.dumps(m['visual_comparison'],ensure_ascii=False),flush=True)
                # Missing image is not a failed comparison: acquire the official reference itself.
                if not m['existing'] and stage_source:
                    try:
                        rect=mu.Rect(m['asset']['bbox']);preview=p.get_pixmap(matrix=mu.Matrix(3,3),clip=rect,alpha=False)
                        m['staged_candidate']=stage_territorial_image(preview.tobytes('png'),m['id'],stage_source+'#page='+str(page))
                        m['staged_candidate'].update({'pixel_width':preview.width,'pixel_height':preview.height,'bbox':m['asset']['bbox'],'source_image_sha256':m['asset']['sha256'],'source_label':m['label'],'source_page':page,'territorial_basis':'official document caption uniquely linked to catalog ID','coordinates':by_id[m['id']].get('coordinates')})
                        print('ATLAS_STAGED',json.dumps(m['staged_candidate'],ensure_ascii=False),flush=True)
                    except Exception as e:m['stage_error']=str(e);print('ATLAS_STAGE_ERROR',m['id'],str(e),flush=True)
        return {'engine':'PyMuPDF','text_excerpt':text[:2500],'rendered_bytes':len(render),'rendered_sha256':hashlib.sha256(render).hexdigest(),'embedded_images':len(assets),'embedded_distinct':len({a['sha256'] for a in assets}),'embedded':assets,'label_boxes':list(unique_labels.values()),'associated':associated}

def pdf_extract(path,page,targets=None,compare_atlas=False,stage_source=None):
    targets=targets or []
    try:
        import pymupdf
    except ImportError:pass
    else:return mupdf_extract(path,page,targets,compare_atlas,stage_source)
    # Poppler is a local parser; only process the downloaded public PDF, no external resources.
    if not all(shutil.which(n) for n in ('pdftotext','pdfimages','pdftoppm')):raise RuntimeError('Poppler indisponível')
    with tempfile.TemporaryDirectory(prefix='atlas-pdf-render-') as wd:
        args=[str(page),'-l',str(page)]
        text=subprocess.run(['pdftotext','-f',*args,'-layout',str(path),'-'],capture_output=True,check=True,timeout=25).stdout.decode('utf-8','replace')
        listing=subprocess.run(['pdfimages','-f',*args,'-list',str(path)],capture_output=True,check=True,timeout=25).stdout.decode('utf-8','replace')
        subprocess.run(['pdfimages','-f',*args,'-png',str(path),wd+'/asset'],capture_output=True,check=True,timeout=25)
        subprocess.run(['pdftoppm','-f',*args,'-r','110','-png','-singlefile',str(path),wd+'/page'],capture_output=True,check=True,timeout=30)
        rendered=Path(wd+'/page.png').read_bytes()
        files=[p for p in Path(wd).glob('asset-*.png') if p.is_file()]
        assets=[{'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in files]
        return {'text_excerpt':text[:2500],'rendered_bytes':len(rendered),'rendered_sha256':hashlib.sha256(rendered).hexdigest(),'embedded_images':len(assets),'embedded_distinct':len({a['sha256'] for a in assets}),'embedded':assets,'listing':listing[:3000]}
def pdf_lookup(rows,countries=None):
    results=[]
    for doc in PDF_SOURCES:
        if countries and doc['country'] not in countries:continue
        url=doc['url'];host=urllib.parse.urlsplit(url).hostname
        result=dict(doc)
        allowed=lambda u:equivalent_host(urllib.parse.urlsplit(u).hostname,host)
        try:
            if not robots(url):raise ValueError('robots não permite ou indisponível')
            st,mime,b,_,_=get(url,30000000,allowed,timeout=20)
            if not b.startswith(b'%PDF-'):raise ValueError('resposta não PDF: '+mime)
            result.update(status=st,bytes=len(b))
            with tempfile.TemporaryDirectory(prefix='atlas-pdf-') as wd:
                p=Path(wd)/'document.pdf';p.write_bytes(b)
                result.update(pdf_extract(p,doc['page'],[r for r in rows if r['country']==doc['country']],compare_atlas=True,stage_source=url))
            result['caption_associations']=len(result.get('associated',[]))
            if doc['country']=='ZA':
                content=normal(result['text_excerpt'])
                result['label_matches']=[r['id'] for r in rows if r['country']=='ZA' and any(a in content for a in registry_aliases(r))]
                result['caption_associations']=len(result.get('associated',[]))
            else:
                result['label_matches']=[r['id'] for r in rows if r['country']==doc['country'] and registry_aliases(r).intersection(normal(x) for x in doc.get('names',[]))]
        except Exception as e:result['error']=str(e)
        print('ATLAS_PDF',json.dumps(result,ensure_ascii=False),flush=True);results.append(result)
    return results

def native_index_lookup(bases=None):
    # Sitemap is a direct publisher-provided index, independent of external search services.
    results=[]
    for base in (bases if bases is not None else ('https://www.pref.hiroshima.lg.jp','https://ahca.miit.gov.cn')):
        host=urllib.parse.urlsplit(base).hostname;allowed=lambda u:equivalent_host(urllib.parse.urlsplit(u).hostname,host)
        row={'host':host,'provider':'official_sitemap','matches':[]}
        try:
            rp=robots_rules(base)
            mapped=(rp.site_maps() or []) if not isinstance(rp,bool) else []
            urls=list(dict.fromkeys(mapped+[base+'/sitemap.xml']))[:2]
            for url in urls:
                if not allowed(url) or not robots(url):continue
                try:
                    st,mt,bb,_,_=get(url,3000000,allowed,timeout=10)
                    root=ET.fromstring(bb)
                    locs=[n.text for n in root.iter() if n.tag.split('}')[-1]=='loc' and n.text]
                    row['status']=st;row['root_kind']=root.tag.split('}')[-1]
                    if row['root_kind']=='sitemapindex':
                        row['child_sitemaps']=len(locs);entries=[]
                        for idx_url in sorted(locs,key=lambda u:not bool(re.search(r'page|static|content',urllib.parse.urlsplit(u).path,re.I)))[:3]:
                            if not allowed(idx_url) or not robots(idx_url):continue
                            try:
                                _,_,data,_,_=get(idx_url,20000000,allowed,timeout=15)
                                if data[:2]==b'\x1f\x8b':
                                    import gzip,io
                                    with gzip.GzipFile(fileobj=io.BytesIO(data)) as gz:
                                        data=gz.read(20000001)
                                    if len(data)>20000000:raise ValueError('sitemap descompactado excede limite')
                                nested=ET.fromstring(data)
                                entries.extend(n.text for n in nested.iter() if n.tag.split('}')[-1]=='loc' and n.text)
                            except Exception as e:row.setdefault('errors',[]).append({'url':idx_url,'error':str(e)})
                        locs=entries
                    row['indexed']=len(locs)
                    hits=list(dict.fromkeys(u for u in locs if allowed(u) and SYMBOL_TERM.search(urllib.parse.unquote(u)) and not re.search(r'\.(png|jpe?g|gif|svg|webp|mp4)(?:$|\?)',u,re.I)))
                    def priority(u):
                        path=urllib.parse.unquote(urllib.parse.urlsplit(u).path)
                        return (bool(re.search(r'gallery|news|campaign|videos|press|flagged.off|campanha',path,re.I)),not bool(STRONG_TERM.search(path)))
                    row['matches']=sorted(hits,key=priority)[:20]
                    break
                except Exception as e:row.setdefault('errors',[]).append({'url':url,'error':str(e)})
        except Exception as e:row['error']=str(e)
        print('ATLAS_NATIVE_INDEX',json.dumps(row,ensure_ascii=False),flush=True);results.append(row)
    return results
@functools.lru_cache(maxsize=128)
def native_index_for_host(base):
    return native_index_lookup([base])[0]

def targeted_archive_index(exact='https://www.pref.hiroshima.lg.jp/soshiki_file/kouhou/kids/kids02-01.jpg'):
    # Exact URL metadata, low-cost alternative to broad Common Crawl wildcard request.
    row={'provider':'Internet Archive CDX public index','target':exact}
    url='https://web.archive.org/cdx/search/cdx?'+urllib.parse.urlencode({'url':exact,'output':'json','filter':'statuscode:200','limit':'5'})
    try:
        _,_,bb,_,_=get(url,200000,lambda u:urllib.parse.urlsplit(u).hostname=='web.archive.org',timeout=12)
        output=json.loads(bb);row['count']=max(0,len(output)-1);row['metadata']=output
        if isinstance(output,list) and len(output)>1 and 'timestamp' in output[0]:
            idx=output[0].index('timestamp');row['latest_documented_capture']=max((x[idx] for x in output[1:] if len(x)>idx),default=None)
    except Exception as e:row['error']=str(e)
    print('ATLAS_ARCHIVE_INDEX',json.dumps(row,ensure_ascii=False),flush=True);return row

def public_index_lookup():
    # Query public archival metadata only, in a bounded test; do not fetch archived pages
    # to bypass live-host access restrictions. Large jobs must use the offline columnar index.
    host='index.commoncrawl.org';allow=lambda u:urllib.parse.urlsplit(u).hostname==host
    result={'provider':'Common Crawl CDX index','queries':[]}
    try:
        _,_,data,_,_=get('https://index.commoncrawl.org/collinfo.json',3000000,allow,timeout=12)
        latest=json.loads(data)[0]['cdx-api']
        if not latest.startswith('https://index.commoncrawl.org/'):raise ValueError('endpoint inesperado')
        result['index']=latest
        for domain,path in [('www.pref.hiroshima.lg.jp','img/new/header/*'),('ahca.miit.gov.cn','xxgk/*')]:
            q=latest+'?'+urllib.parse.urlencode({'url':domain+'/'+path,'output':'json','filter':'status:200','limit':'20'})
            row={'query':domain+'/'+path}
            try:
                _,_,b,_,_=get(q,1000000,allow,timeout=12)
                hits=[json.loads(line) for line in b.decode().splitlines() if line.strip()]
                row['count']=len(hits)
                row['urls']=[{'url':h.get('url'),'timestamp':h.get('timestamp'),'mime':h.get('mime')} for h in hits[:20]]
            except Exception as e:row['error']=str(e)
            result['queries'].append(row);time.sleep(2)
    except Exception as e:result['error']=str(e)
    print('ATLAS_INDEX',json.dumps(result,ensure_ascii=False),flush=True);return result

class SymbolContextParser(HTMLParser):
    """Associate a visible figure/table/card caption with its own image, not the filename."""
    VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
    def __init__(self):
        super().__init__(convert_charrefs=True);self.stack=[];self.images=[];self.blocks=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='img':
            src=a.get('data-src') or a.get('src')
            if src:
                item={'src':src,'alt':a.get('alt') or a.get('title') or '','blocks':list(self.stack)}
                self.images.append(item)
                for b in self.stack:b['image_count']+=1
        if tag=='a' and a.get('href'):
            for b in self.stack:
                if len(b['links'])<12:b['links'].append(a['href'])
        if tag not in self.VOID:
            self.stack.append({'tag':tag,'text':[],'chars':0,'image_count':0,'links':[]})
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in self.VOID:self.handle_endtag(tag)
    def handle_data(self,data):
        if any(b['tag'] in ('script','style','noscript') for b in self.stack):return
        t=data.strip()
        if not t:return
        for b in self.stack:
            if b['chars']<1000:
                b['text'].append(t[:1000-b['chars']]);b['chars']+=len(t)
    def handle_endtag(self,tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i]['tag']==tag:
                del self.stack[i:];break

NEGATIVE_SCOPE=re.compile(r'campaign|campanha|department|departamento|secretaria|sports|games|mascot|mascote|ministry|ministério|portal oficial|national portal|brand|branding|prajapalana|キャンペーン|ロゴ画像',re.I)
def official_symbol_candidates(html,base,target,page_title):
    parser=SymbolContextParser();parser.feed(html);aliases=registry_aliases(target)
    def belongs(text):
        n=normal(text)
        return any(a in n for a in aliases)
    def scoped(text):
        return bool(text and len(text)<600 and belongs(text) and STRONG_TERM.search(text) and not NEGATIVE_SCOPE.search(text))
    seen=set();out=[]
    for im in parser.images:
        visible=None;block=None
        for ancestor in reversed(im['blocks']):
            if ancestor['tag'] not in ('figure','table','tr','td','div','section','article','li','p'):continue
            if ancestor['image_count']!=1 or ancestor['chars']>600:continue
            t=' '.join(ancestor['text'])
            if scoped(t):visible=t;block=ancestor;break
        # Explicit accessibility description is evidence, but a file name is not.
        alt=im['alt'].strip()
        explicit_regional_caption=bool(belongs(page_title) and re.search(r'県章|都章|府章|道章|provincial coat of arms|prefectural emblem|brasão provincial|brasão estadual',alt,re.I))
        if not visible and not ((scoped(alt) or explicit_regional_caption) and belongs(page_title) and not re.search(r'\.(?:png|jpe?g|svg|gif|eps)$',alt,re.I)):continue
        label=(visible or alt)[:500]
        u=normalized_asset_url(base,im['src'])
        archive_url=None
        if block:
            links=[normalized_asset_url(base,h) for h in block['links']]
            images=[h for h in links if h and re.search(r'\.(png|jpe?g|svg)(?:$|\?)',h,re.I) and equivalent_host(urllib.parse.urlsplit(h).hostname,urllib.parse.urlsplit(base).hostname)]
            if images:u=images[0]
            archives=[h for h in links if h and re.search(r'\.zip(?:$|\?)',h,re.I) and equivalent_host(urllib.parse.urlsplit(h).hostname,urllib.parse.urlsplit(base).hostname)]
            if visible and len(archives)==1:archive_url=archives[0]
        if not u or not gov(u) or u in seen:continue
        seen.add(u)
        out.append({'url':u,'archive_url':archive_url,'label':label,'basis':'visible local caption identifies territorial emblem' if visible else 'official page title and explicit accessibility description identify territorial emblem'})
    return out[:3]

def download_symbol_archive(url,source,label,target):
    # Read bounded archives in memory; never execute or extract arbitrary paths to disk.
    import zipfile,io
    host=urllib.parse.urlsplit(url).hostname
    allow=lambda u:gov(u) and equivalent_host(urllib.parse.urlsplit(u).hostname,host)
    output=[]
    try:
        if not robots(url):raise ValueError('robots não permite ou indisponível')
        st,mt,raw,_,_=get(url,8000000,allow,timeout=20)
        if not raw.startswith(b'PK'):raise ValueError('not ZIP')
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            infos=archive.infolist()
            if len(infos)>30 or sum(i.file_size for i in infos)>15000000:raise ValueError('archive expansion limit')
            for item in infos:
                if item.is_dir() or item.flag_bits&1 or item.file_size>5000000:continue
                data=archive.read(item)
                if not (data.startswith(b'\x89PNG\r\n\x1a\n') or data.startswith(b'\xff\xd8')):continue
                asset={'url':url,'archive_member':Path(item.filename).name,'context':label,'method':'official_caption_download_archive','classification':'official_territorial_caption_candidate','status':st,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
                if target.get('existing'):
                    manifest=json.loads(Path('flags/regional-public.json').read_text());asset['visual_comparison']=compare_atlas_reference(data,target,manifest)
                else:
                    stage=stage_territorial_image(data,target['id'],source)
                    stage.update({'asset_url':url,'archive_member':Path(item.filename).name,'territorial_basis':'explicit official download card caption; verified image member','source_label':label,'coordinates':target.get('coordinates')})
                    asset['staged_candidate']=stage
                    print('ATLAS_STAGED',json.dumps(stage,ensure_ascii=False),flush=True)
                output.append(asset)
                if len(output)>=2:break
        if not output:raise ValueError('archive contains no supported PNG/JPEG; keep official preview')
    except Exception as e:output.append({'url':url,'method':'official_caption_download_archive','classification':'official_download_attempt','error':str(e)})
    print('ATLAS_ARCHIVE_DOWNLOAD',json.dumps({'id':target['id'],'url':url,'results':len([x for x in output if x.get('sha256')]),'errors':[a['error'] for a in output if a.get('error')]},ensure_ascii=False),flush=True)
    return output

def inspect(url,target=None):
    row={'url':url,'images':[]}
    try:
        if not gov(url):raise ValueError('domínio não reconhecido como governamental; requer verificação')
        if not robots(url):raise ValueError('robots não permite ou indisponível')
        status,mime,b,final,charset=get(url,allowed=gov)
        row.update(status=status,final=final,mime=mime)
        if mime!='text/html':return row
        html=b.decode(charset,'replace');p=ExtendedPage();p.feed(html);row['title']=' '.join(p.t)
        if target:
            for scoped in official_symbol_candidates(html,final,target,row['title']):
                if scoped.get('archive_url'):
                    downloaded=download_symbol_archive(scoped['archive_url'],final,scoped['label'],target);row['images'].extend(downloaded)
                    if any(x.get('sha256') for x in downloaded):continue
                a=image_candidate(scoped['url'],scoped['label'],'official_territorial_caption',gov,territorial_target=target,territorial_source=final,territorial_basis=scoped['basis'])
                a['classification']='official_territorial_caption_candidate'
                row['images'].append(a)
        for src,label,header in sorted(p.images,key=lambda x:not(x[2] or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',x[0]+' '+x[1],re.I)))[:12]:
            if not (header or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',src+' '+label,re.I)):continue
            u=urllib.parse.urljoin(final,src)
            if not gov(u) or any(x.get('url')==u for x in row['images']):continue
            a={'url':u,'context':label,'header':header,'method':'html_img','classification':'candidate_unverified','license':'unknown','valid_from':None}
            try:
                if not robots(u):raise ValueError('robots não permite ou indisponível')
                st,mt,bb,_,_=get(u,2000000,gov)
                if not mt.startswith('image/'):raise ValueError('resposta não gráfica: '+mt)
                a.update(status=st,mime=mt,bytes=len(bb),sha256=hashlib.sha256(bb).hexdigest())
            except Exception as e:a['error']=str(e)
            row['images'].append(a)
            if len(row['images'])>=3:break

        # Extend the same portal scan, not a territory-specific extractor.
        extras=list(p.extra)
        for css in p.styles:extras.extend(css_assets(css))
        for raw_css in list(dict.fromkeys(p.css_urls))[:2]:
            css_url=normalized_asset_url(final,raw_css)
            if not css_url or not gov(css_url):continue
            try:
                if not robots(css_url):continue
                _,mt,css_data,css_final,cs=get(css_url,1000000,gov,timeout=7)
                if mt not in ('text/css','text/plain','application/octet-stream'):continue
                for src,label,method in css_assets(css_data.decode(cs,'replace')):
                    u=normalized_asset_url(css_final,src)
                    if u:extras.append((u,label,method))
            except Exception as e:row.setdefault('extra_errors',[]).append({'stylesheet':css_url,'error':str(e)})
        seen={a['url'] for a in row['images']}
        n=0
        for src,label,method in extras:
            if n>=3:break
            u=normalized_asset_url(final,src)
            if not u or not gov(u) or u in seen:continue
            seen.add(u);n+=1
            row['images'].append(image_candidate(u,label,method,gov))
        row['images'].extend(list(inline_svg_assets(html))[:3])
        row['symbol_links']=[];row['pdf_links']=[]
        for href,label in p.anchor_links:
            if STRONG_TERM.search(label+' '+href):
                dest=normalized_asset_url(final,href)
                if dest and gov(dest) and dest!=final:
                    dest_record={'url':dest,'label':label.strip()[:200]}
                    if urllib.parse.urlsplit(dest).path.lower().endswith('.pdf'):
                        row['pdf_links'].append(dest_record)
                    else:row['symbol_links'].append(dest_record)
        row['symbol_links']=row['symbol_links'][:3];row['pdf_links']=row['pdf_links'][:4]
    except urllib.error.HTTPError as e:row.update(status=e.code,error=str(e))
    except Exception as e:row['error']=str(e)
    return row
def probe(r):
    query=' '.join([r['aliases'][0] if r['aliases'] else r['id'],r['admin'] or '',TERMS.get(r['country'],'official regional government emblem')])
    out=dict(r,query=query,observed_at=datetime.now(timezone.utc).isoformat(),sources=[])
    urls=[c['url'] for c in r.get('document_candidates',[])]
    urls += [c['url'] for c in r.get('directory_candidates',[])]
    urls += list(SEEDS.get(r['iso'],[]))
    urls += [c['url'] for c in r.get('identifier_candidates',[])]
    if r.get('osm',{}).get('website'):urls.append(r['osm']['website'])
    if not urls:out['search_error']='sem endereço confirmado nos provedores alternativos; investigação permanece pendente'
    def url_key(u):
        p=urllib.parse.urlsplit(u);return urllib.parse.urlunsplit(p._replace(path=p.path or '/',fragment=''))
    for url in list(dict.fromkeys(url_key(u) for u in urls if u and gov(u)))[:6]:
        row=inspect(url,r);out['sources'].append(row)
        # Never treat a successful HTML page or a logo as verified territorial identity.
        # An unverified logo cannot stop the examination of the remaining official sources.
    # Follow one public symbol-specific link if present; keep it distinct from baseline pages.
    child_urls=list(dict.fromkeys(x['url'] for page in out['sources'] for x in page.get('symbol_links',[])))
    already={p['url'] for p in out['sources']}
    for u in [x for x in child_urls if x not in already][:1]:
        child=inspect(u,r);child['discovery_method']='symbol_page_link';out['sources'].append(child)
        # A 404 is a broken path, not a prohibition. Try the same symbol page's slug
        # at the confirmed publisher root; never do this for 401/403/412 or robots denial.
        parts=[x for x in urllib.parse.urlsplit(u).path.split('/') if x]
        if child.get('status')==404 and len(parts)>1 and STRONG_TERM.search(parts[-1]):
            parsed=urllib.parse.urlsplit(u);recovered=urllib.parse.urlunsplit(parsed._replace(path='/'+parts[-1]+'/',query='',fragment=''))
            if recovered not in {p['url'] for p in out['sources']}:
                fixed=inspect(recovered,r);fixed['discovery_method']='broken_symbol_link_root_slug';out['sources'].append(fixed)
    # No provider is mandatory. Reuse each verified government's own index.
    # Bound the number of hosts/pages per territory; other rows continue on errors.
    out['native_indexes']=[]
    indexed_pdf_links=[]
    successful=[p for p in out['sources'] if p.get('status')==200 and p.get('mime')=='text/html']
    if successful:
        host_candidates=list(dict.fromkeys('https://'+urllib.parse.urlsplit(p.get('final') or p['url']).netloc for p in successful))
        base=host_candidates[0]
        idx=native_index_for_host(base);out['native_indexes'].append(idx)
        already={p['url'] for p in out['sources']}
        for dest in idx.get('matches',[]):
            if dest in already:continue
            if urllib.parse.urlsplit(dest).path.lower().endswith('.pdf'):
                indexed_pdf_links.append(dest)
                continue
            if sum(p.get('discovery_method')=='native_sitemap' for p in out['sources'])>=1:continue
            child=inspect(dest,r);child['discovery_method']='native_sitemap';out['sources'].append(child)
    out['discovered_pdfs']=list(dict.fromkeys(indexed_pdf_links+[x['url'] for p in out['sources'] for x in p.get('pdf_links',[])]))[:4]
    return out

def discover_pdf_documents(rows,portal_results,known):
    known_urls={d['url'] for d in known}
    docs={}
    for result in portal_results:
        for url in result.get('discovered_pdfs',[]):
            if url not in known_urls:
                docs.setdefault((result['country'],url),set()).add(result['id'])
    output=[]
    for (country,url),origins in list(docs.items())[:4]:
        host=urllib.parse.urlsplit(url).hostname
        allowed=lambda u:gov(u) and equivalent_host(urllib.parse.urlsplit(u).hostname,host)
        doc={'country':country,'url':url,'source_method':'automatic_official_pdf','origin_ids':sorted(origins),'scope':'public official document; scope unverified'}
        try:
            import pymupdf as mu
            if not robots(url):raise ValueError('robots não permite ou indisponível')
            st,mt,b,_,_=get(url,30000000,allowed,timeout=20)
            if not b.startswith(b'%PDF-'):raise ValueError('resposta não PDF: '+mt)
            doc.update(status=st,bytes=len(b))
            targets=[r for r in rows if r['country']==country]
            with tempfile.TemporaryDirectory(prefix='atlas-pdf-auto-') as wd:
                path=Path(wd)/'document.pdf';path.write_bytes(b)
                with mu.open(str(path)) as pdf:
                    candidates=[]
                    for pg in range(min(len(pdf),12)):
                        txt=normal(pdf[pg].get_text('text'))
                        matched=[r for r in targets if any(a in txt for a in registry_aliases(r))]
                        if matched and STRONG_TERM.search(pdf[pg].get_text('text')):
                            candidates.append((len(matched),pg+1))
                    doc['scanned_pages']=min(len(pdf),12);doc['candidate_pages']=len(candidates)
                for _,page in sorted(candidates,reverse=True)[:3]:
                    data=mupdf_extract(path,page,targets,compare_atlas=True,stage_source=url)
                    result={**doc,**data,'page':page,'caption_associations':len(data['associated'])}
                    output.append(result)
                    print('ATLAS_AUTO_PDF',json.dumps(result,ensure_ascii=False),flush=True)
        except Exception as e:doc['error']=str(e)
        print('ATLAS_AUTO_PDF_DOCUMENT',json.dumps(doc,ensure_ascii=False),flush=True)
    return output

def plain_metadata(value):
    from html import unescape
    return ' '.join(unescape(re.sub(r'<[^>]*>',' ',str(value or ''))).split())[:1000]
def commons_query(params):
    endpoint='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','prop':'imageinfo','iiprop':'url|size|mime|extmetadata',**params})
    _,_,b,_,_=get(endpoint,5000000,lambda u:urllib.parse.urlsplit(u).hostname=='commons.wikimedia.org',timeout=12)
    data=json.loads(b)
    if data.get('error'):raise ValueError(str(data['error']))
    return list(data.get('query',{}).get('pages',{}).values())
def open_collection_fallback(selected,portal_results,registries,pdfs):
    # Research route independent of municipal server availability. A Commons claim is
    # a lead, not an authoritative territorial validation. Date of upload is NOT validity.
    official={}
    for r in portal_results:
        for p in r['sources']:
            for a in p['images']:
                if a.get('staged_candidate'):official.setdefault(r['id'],[]).append(a['staged_candidate'])
    for reg in registries:
        for m in reg['matched']:
            if m['asset'].get('staged_candidate'):official.setdefault(m['id'],[]).append(m['asset']['staged_candidate'])
    for doc in pdfs:
        for m in doc.get('associated',[]):
            if m.get('staged_candidate'):official.setdefault(m['id'],[]).append(m['staged_candidate'])
    output=[]
    for r in selected:
        if r.get('existing'):continue
        result={'id':r['id'],'provider':'open_collection_secondary','country':r['country'],'attempts':[],'images':[],'lifecycle_evidence':r.get('lifecycle_evidence')}
        claims=r.get('symbol_claims',[])
        # Active/undated claims first, then most recently ended documented version.
        def date_order(value):
            m=re.match(r'([+-]?\d+)-(\d+)-(\d+)',value or '')
            return tuple(map(int,m.groups())) if m else (-999999,0,0)
        latest=sorted(claims,key=lambda q:(not bool(q.get('valid_to')),max((date_order(v) for v in q.get('valid_to') or q.get('valid_from') or ['']),default=(-999999,0,0)),q.get('rank')=='preferred'),reverse=True)[:2]
        docs=[]
        for claim in latest:
            try:docs.extend((d,claim) for d in commons_query({'titles':'File:'+claim['file']}));result['attempts'].append({'route':'structured_symbol_claim','kind':claim['kind'],'file':claim['file'],'status':'queried'})
            except Exception as e:result['attempts'].append({'route':'structured_symbol_claim','file':claim['file'],'error':str(e)})
        docs=[item for item in docs if item[0].get('imageinfo')]
        if not docs:
            # Search with native terminology and a second language. Search titles are
            # discovery only; the image description/structured claim must corroborate the scope.
            local_term={'CN':'省徽','JP':'県章','AO':'brasão','BR':'brasão','IN':'राज्य चिह्न','IR':'نشان','RU':'герб','SA':'شعار','FR':'blason','DE':'Wappen','ES':'escudo','IT':'stemma','PL':'herb','KR':'문장','TR':'arma'}.get(r['country'],'coat of arms')
            aliases=list(dict.fromkeys(r.get('aliases',[])[:3]))
            queries=list(dict.fromkeys(['"'+aliases[0]+'" "'+local_term+'"','"'+aliases[-1]+'" "coat of arms"'])) if aliases else []
            for query in queries[:2]:
                try:
                    pages=commons_query({'generator':'search','gsrnamespace':6,'gsrlimit':4,'gsrsearch':query})
                    docs.extend((d,None) for d in pages if d.get('imageinfo'));result['attempts'].append({'route':'open_collection_search','query':query,'results':len(pages)})
                    if any(any(a in normal(plain_metadata((d.get('imageinfo') or [{}])[0].get('extmetadata',{}).get('ImageDescription',{}).get('value'))) for a in registry_aliases(r)) for d in pages):break
                except Exception as e:result['attempts'].append({'route':'open_collection_search','query':query,'error':str(e)})
        for doc,claim in docs[:4]:
            info=(doc.get('imageinfo') or [{}])[0];ext=info.get('extmetadata',{})
            url=info.get('url');source=info.get('descriptionurl')
            if not url or not source:continue
            desc=plain_metadata(ext.get('ImageDescription',{}).get('value'))
            license_name=plain_metadata(ext.get('LicenseShortName',{}).get('value'))
            attributed=bool(any(a in normal(desc) for a in registry_aliases(r)) and STRONG_TERM.search(desc) and not NEGATIVE_SCOPE.search(desc))
            # Accept a structured claim as a lead, never as verified official meaning.
            if not claim and not attributed:continue
            asset={'url':url,'context':desc,'method':'open_collection_claim_or_description','classification':'secondary_candidate_needs_independent_validation','license_reported':license_name,'source':source,'claim':claim,'territorial_description_match':attributed}
            result['images'].append(asset)
            # Only reuse explicitly open/PD files; not all public uploads are reusable.
            if not re.search(r'public domain|CC BY|CC0|GFDL|CC BY-SA',license_name,re.I):asset['error']='license not established for secondary staging';continue
            try:
                if urllib.parse.urlsplit(url).hostname!='upload.wikimedia.org':raise ValueError('unexpected file host')
                if info.get('size',0)>5000000:raise ValueError('file size exceeds candidate limit')
                if not robots(url):raise ValueError('robots não permite ou indisponível')
                st,mt,raw,_,_=get(url,5000000,lambda u:urllib.parse.urlsplit(u).hostname=='upload.wikimedia.org',timeout=15)
                asset.update(status=st,mime=mt,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
                if official.get(r['id']):
                    compared=[]
                    for ref in official[r['id']]:
                        try:compared.append({'official_source':ref['source'],**visual_compare(Path(ref['path']).read_bytes(),raw)})
                        except Exception as e:compared.append({'error':str(e)})
                    asset['official_visual_comparisons']=compared
                else:
                    stage=stage_territorial_image(raw,r['id'],source)
                    stage.update({'asset_url':url,'territorial_basis':'secondary structured association or explicit description; independent corroboration required','source_authority':'secondary_collection','license_reported':license_name,'claim':claim,'valid_from':claim.get('valid_from') if claim else None,'valid_to':claim.get('valid_to') if claim else None,'coordinates':r.get('coordinates')})
                    asset['staged_candidate']=stage
                    print('ATLAS_STAGED',json.dumps(stage,ensure_ascii=False),flush=True)
            except Exception as e:asset['error']=str(e)
        # Inactive government: keep separately dated evidence; never infer dissolution from a broken website.
        if not result['images'] and r.get('lifecycle_evidence',{}).get('reported_dissolution_dates'):
            old=sorted(r.get('historical_address_candidates',[]),key=lambda v:max(v.get('valid_to') or ['']),reverse=True)
            if old:result['archive_metadata']=targeted_archive_index(old[0]['url'])
        print('ATLAS_OPEN_FALLBACK',json.dumps(result,ensure_ascii=False),flush=True);output.append(result)
    return output

ADMIN_RULES={'CN':{'sources':['https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/bgt/art/2023/art_f79dc4897ec5425188bf7be71cd77d9a.html','https://www.gov.cn/xinwen/2020-12/24/5572912/files/6879f640a5c742f6bf506783a34f68ec.pdf'],'required_terms':['国徽','各级人民政府'],'role':'national_emblem_in_administrative_use','scope':'government at all levels; not proof of distinct territorial arms'}}
def administrative_reference(country):
    rule=ADMIN_RULES.get(country)
    if not rule:return None
    record={'country':country,'role':rule['role'],'scope':rule['scope'],'attempts':[],'provincial_symbol_confirmed':False}
    for url in rule['sources']:
        try:
            host=urllib.parse.urlsplit(url).hostname
            if not robots(url):raise ValueError('robots não permite ou indisponível')
            st,mime,b,_,cs=get(url,6000000,lambda u:equivalent_host(urllib.parse.urlsplit(u).hostname,host),timeout=15)
            if b.startswith(b'%PDF-'):
                import pymupdf as mu
                with mu.open(stream=b,filetype='pdf') as pdf:text=' '.join(pdf[i].get_text() for i in range(min(len(pdf),8)))
            else:text=plain_metadata(b.decode(cs,'replace'))
                # Many legal pages exceed the short metadata excerpt limit; use full visible body.
            if not b.startswith(b'%PDF-'):text=re.sub(r'<[^>]*>',' ',b.decode(cs,'replace'))
            if all(normal(t) in normal(text) for t in rule['required_terms']):
                record.update(source=url,status=st,verification='official rule text matched',artwork_reference='https://www.locpg.gov.cn/zggq/2014-01/04/c_125956244.htm');break
            record['attempts'].append({'url':url,'status':st,'error':'required rule text not found'})
        except Exception as e:record['attempts'].append({'url':url,'error':str(e)})
    print('ATLAS_ADMIN_REFERENCE',json.dumps(record,ensure_ascii=False),flush=True);return record

def compare_distinct_official_references(evidence):
    # Two different official document pages can support visual continuity, but do not
    # imply two independent authors or prove a historical adoption date.
    for ident,values in evidence.items():
        staged=[v.get('staged_candidate') for v in values if v.get('staged_candidate') and v['staged_candidate'].get('source_authority')!='secondary_collection']
        results=[]
        for value in values:
            if not value.get('staged_candidate'):continue
            official_sources=list(dict.fromkeys(x['source'] for x in value.get('sources',[]) if x.get('source') and x.get('method') in ('official_territorial_caption','official_caption_download_archive','pdf_visible_caption','national_heraldic_registry')))
            if len(official_sources)>1:
                results.append({'source_a':official_sources[0],'source_b':official_sources[1],'match_code':1,'state':'identical_image_digest','score':1,'meaning_verified':False})
        for i,a in enumerate(staged):
            for b in staged[i+1:]:
                if a['source']==b['source']:continue
                try:results.append({'source_a':a['source'],'source_b':b['source'],**visual_compare(Path(a['path']).read_bytes(),Path(b['path']).read_bytes())})
                except Exception as e:results.append({'source_a':a['source'],'source_b':b['source'],'error':str(e)})
        if results:
            for v in values:v['distinct_official_reference_comparisons']=results
            print('ATLAS_OFFICIAL_CROSSCHECK',json.dumps({'id':ident,'comparisons':results},ensure_ascii=False),flush=True)
    return evidence

def gap_diagnostics(selected,results,registries,pdfs,secondary,evidence):
    by_id={r['id']:r for r in results};fallback={r['id']:r for r in secondary};diags={};admin_cache={}
    for r in selected:
        ident=r['id'];portal=by_id.get(ident,{});source_rows=portal.get('sources',[])
        assets=evidence.get(ident,[])
        staged=[a['staged_candidate'] for a in assets if a.get('staged_candidate')]
        sources=[{'url':p.get('url'),'status':p.get('status'),'error':p.get('error'),'images':sum(bool(x.get('sha256')) for x in p.get('images',[]))} for p in source_rows]
        related_pdf=[{'url':d['url'],'status':d.get('status'),'error':d.get('error'),'territory_matches':sum(x['id']==ident for x in d.get('associated',[]))} for d in pdfs if d.get('country')==r['country']]
        related_registry=[{'url':v['url'],'status':v.get('status'),'errors':v.get('errors'),'territory_matches':sum(x['id']==ident for x in v.get('matched',[]))} for v in registries if v.get('country')==r['country']]
        if staged:state='candidate_acquired_compare_independent_source';reason='actual file staged; territory and epoch still require corroboration'
        elif assets:state='candidate_unvalidated';reason='images retrieved but no sufficiently specific territorial caption/claim or usable file'
        elif not sources:state='no_official_address_identified';reason='no territorial government address found in attempted providers'
        elif not any(p.get('status')==200 for p in sources):state='official_access_failed';reason='official sources returned access/network/availability errors, not proof of absent emblem'
        else:state='no_territorial_image_confirmed';reason='reachable sources lack a matched territorial image in the bounded scan'
        admin=None
        if not staged and r['country'] in ADMIN_RULES:
            if r['country'] not in admin_cache:admin_cache[r['country']]=administrative_reference(r['country'])
            admin=admin_cache[r['country']]
            if admin and admin.get('verification')=='official rule text matched':
                state='national_administrative_reference_known';reason='official national emblem requirement documented; no separate provincial emblem verified'
        if not staged and assets:
            labels=[a.get('context','') for p in source_rows for a in p.get('images',[]) if a.get('sha256')]
            if labels and all(re.search(r'logo|logotipo|entidade|portal|ministério|ministerio',v,re.I) for v in labels):
                reason='available graphic labels identify generic portal/entity/department logos rather than a confirmed territorial emblem'
        diag={'id':ident,'administrative_reference':admin,'state':state,'reason':reason,'existing':r['existing'],'portal_attempts':sources,'registry_attempts':related_registry,'pdf_attempts':related_pdf,'secondary_attempts':fallback.get(ident,{}).get('attempts',[]),'secondary_errors':[x.get('error') for x in fallback.get(ident,{}).get('images',[]) if x.get('error')],'lifecycle_evidence':r.get('lifecycle_evidence'),'no_symbol_proven':False,'all_world_sources_exhausted':False}
        diags[ident]=diag
        print('ATLAS_GAP',json.dumps(diag,ensure_ascii=False),flush=True)
    Path('atlas-discovery/gap-diagnostics.json').write_text(json.dumps(diags,ensure_ascii=False,indent=2))
    return diags

def write_evidence_index(path,portal_results,registries,pdfs,secondary=None):
    # All routes return their successful evidence under the same Atlas ID.
    # Keep scope and origin; publication requires a separate approval/rights assessment.
    grouped={}
    def add(ident,asset,source,scope,method):
        sha=asset.get('sha256')
        if not sha:return
        evidence=grouped.setdefault(ident,{}).setdefault(sha,{'sha256':sha,'publication_eligible':False,'sources':[]})
        record={'source':source,'asset_url':asset.get('url'),'bbox':asset.get('bbox'),'asset_index':asset.get('index'),'context':asset.get('context') or scope,'scope':scope,'method':method,'license':'unknown','state':'candidate_unverified'}
        if record not in evidence['sources']:evidence['sources'].append(record)
    for r in portal_results:
        for p in r['sources']:
            for a in p['images']:
                add(r['id'],a,p.get('final') or p['url'],a.get('classification','candidate_unverified'),a.get('method','html_img'))
                if a.get('sha256'):
                    entry=grouped[r['id']][a['sha256']]
                    for key in ('staged_candidate','visual_comparison','documented_adoption_date'):
                        if a.get(key):entry[key]=a[key]
    for reg in registries:
        for m in reg['matched']:
            asset=m['asset']
            add(m['id'],asset,m.get('page') or m['source'],'national heraldic registry; territorial label matched','national_heraldic_registry')
            if asset.get('sha256'):
                entry=grouped[m['id']][asset['sha256']]
                for key in ('staged_candidate','visual_comparison'):
                    if asset.get(key):entry[key]=asset[key]
    for doc in pdfs:
        for m in doc.get('associated',[]):
            source=doc['url']+'#page='+str(doc['page'])
            add(m['id'],m['asset'],source,m['label'],'pdf_visible_caption')
            staged=m.get('staged_candidate')
            if staged:
                evidence=grouped[m['id']][m['asset']['sha256']]
                evidence['staged_candidate']=staged
                evidence['visual_comparison']=m.get('visual_comparison')
            elif m.get('visual_comparison'):
                grouped[m['id']][m['asset']['sha256']]['visual_comparison']=m['visual_comparison']
    for result in (secondary or []):
        for asset in result.get('images',[]):
            add(result['id'],asset,asset.get('source'),asset.get('classification'),'open_collection_secondary')
            if asset.get('sha256'):
                entry=grouped[result['id']][asset['sha256']]
                for key in ('staged_candidate','official_visual_comparisons','claim','license_reported'):
                    if asset.get(key):entry[key]=asset[key]
    data={ident:list(values.values()) for ident,values in grouped.items()}
    Path(path).write_text(json.dumps(data,ensure_ascii=False,indent=2))
    staged=[e['staged_candidate'] for values in data.values() for e in values if e.get('staged_candidate')]
    Path('atlas-discovery/candidate-assets-manifest.json').write_text(json.dumps(staged,ensure_ascii=False,indent=2))
    print('ATLAS_EVIDENCE_INDEX',json.dumps({'territories':len(data),'territory_asset_pairs':sum(len(v) for v in data.values()),'staged_missing_territories':len({a['territory_id'] for a in staged}),'staged_files':len({a['path'] for a in staged}),'staged_bytes':sum(a['bytes'] for a in staged),'publishable':0}),flush=True)
    return data

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--limit',type=int,default=12);ap.add_argument('--offset',type=int,default=0);ap.add_argument('--countries',default='',help='optional comma-separated ISO country filter for normal queue');ap.add_argument('--ids',default='',help='exact Atlas territorial IDs for a queue batch');ap.add_argument('--test',action='store_true');ap.add_argument('--test-pdf',action='store_true',help='only PDF and alternate indexes, not a repeat of previous full test');ap.add_argument('--pdf-country',default='',help='limit targeted PDF run to one country');args=ap.parse_args()
    rows=catalog();missing=[r for r in rows if not r['existing']]
    print('ATLAS_CATALOG',json.dumps({'total':len(rows),'missing_public_catalog':len(missing),'countries':len({r['country'] for r in rows}),'with_identifier':sum(bool(re.fullmatch(r'Q[1-9][0-9]*',r['qid'] or '')) for r in rows),'native_name_present':sum(r['native_available'] for r in rows)}),flush=True)
    Path('atlas-discovery').mkdir(exist_ok=True)
    Path('atlas-discovery/queue.json').write_text(json.dumps(missing,ensure_ascii=False))
    Path('atlas-discovery/identities.json').write_text(json.dumps(rows,ensure_ascii=False))
    print('ATLAS_NAMES',json.dumps(dict(Counter(r['name_state'] for r in rows))),flush=True)
    if args.test_pdf:
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            f1=pool.submit(pdf_lookup,rows,[args.pdf_country] if args.pdf_country else None);f2=pool.submit(native_index_lookup)
            f3=pool.submit(targeted_archive_index) if not args.pdf_country else None
            report={'pdfs':f1.result(),'native_indexes':f2.result(),'archive_index':f3.result() if f3 else {'skipped':'previous targeted archive test succeeded'}}
        Path('atlas-discovery/independent-routes-pdf.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        write_evidence_index('atlas-discovery/candidate-evidence-pdf.json',[],[],report['pdfs'])
        print('ATLAS_TARGETED_TOTAL',json.dumps({'pdf_downloaded':sum(x.get('status')==200 for x in report['pdfs']),'pdf_rendered':sum(bool(x.get('rendered_sha256')) for x in report['pdfs']),'embedded_images':sum(x.get('embedded_images',0) for x in report['pdfs']),'caption_associations':sum(x.get('caption_associations',0) for x in report['pdfs'])}),flush=True);return
    if args.test:
        assert all(r['aliases'] or r['name_state']=='identifiers_only' for r in rows)
        for code in ('IRN-3237','SAU-1098','IRQ-3046'):
            rr=next(r for r in rows if r['id']==code)
            assert rr['native_names'] and rr['aliases'][0] in rr['native_names']
            print('ATLAS_REUSE',json.dumps({'id':code,'names':rr['native_names'],'state':rr['name_state'],'evidence':rr['name_evidence']},ensure_ascii=False),flush=True)
        selected=[r for r in rows if r['iso'] in ('CN-AH','AO-BGU')]
        for iso in ('IR','JP','IN','SA','BR','RU','CN','AO'):
            match=next((r for r in missing if r['country']==iso and r not in selected),None)
            if match:selected.append(match)
    else:
        queue=missing
        if args.ids:
            requested=list(dict.fromkeys(x.strip() for x in args.ids.split(',') if x.strip()))
            by_id={r['id']:r for r in rows}
            unknown=[i for i in requested if i not in by_id]
            if unknown:raise ValueError('IDs territoriais desconhecidos: '+','.join(unknown))
            if len(requested)>100:raise ValueError('lote excede 100 IDs')
            queue=[by_id[i] for i in requested]
        elif args.countries:
            codes=set(args.countries.upper().split(','));queue=[r for r in missing if r['country'] in codes]
            # Interleave countries so the first batch is geographically varied.
            groups={c:[r for r in queue if r['country']==c] for c in sorted(codes)}
            queue=[group[i] for i in range(max((len(g) for g in groups.values()),default=0)) for group in groups.values() if i<len(group)]
        selected=queue if args.ids else queue[max(0,args.offset):max(0,args.offset)+max(1,min(100,args.limit))]
    print('ATLAS_SELECTED',json.dumps({'count':len(selected),'ids':[r['id'] for r in selected],'existing':sum(r['existing'] for r in selected)}),flush=True)
    cldr_enrich(rows if args.test else selected)
    print('ATLAS_NAMES_ENRICHED',json.dumps(dict(Counter(r['name_state'] for r in rows))),flush=True)
    import_document_evidence(rows)
    directory_lookup(selected)
    identifier_lookup(selected)
    # Overpass is optional while the public endpoints are unreliable; no retries against blocked services.
    osm={}
    for r in selected:
        if r['iso'] in osm:
            r['osm']=osm[r['iso']]
            native=osm[r['iso']].get('name')
            if native:
                r['aliases']=names(*r['native_names'],native,*r['aliases'])
                r['name_evidence'].append({'value':native,'source':'OpenStreetMap relation '+str(r['osm'].get('osm_relation')),'field':'name','verification':'local name candidate'})
                if not r['native_available']:r['name_state']='osm_candidate'
    print('ATLAS_OSM',json.dumps({'matches':len(osm),'websites':sum(bool(x.get('website')) for x in osm.values())}),flush=True)
    Path('atlas-discovery/queue.json').write_text(json.dumps(missing,ensure_ascii=False))
    Path('atlas-discovery/identities.json').write_text(json.dumps(rows,ensure_ascii=False))
    Path('atlas-discovery/region-names.json').write_text(json.dumps({r['id']:{'names':r['native_names'],'aliases':r['aliases'],'state':r['name_state'],'evidence':r['name_evidence']} for r in rows},ensure_ascii=False))
    # Run independent source routes concurrently, without blocking delivery from each other.
    extra_pool=concurrent.futures.ThreadPoolExecutor(max_workers=3)
    registry_future=extra_pool.submit(registry_lookup,rows if args.test else selected)
    selected_countries={r['country'] for r in selected}
    pdf_future=extra_pool.submit(pdf_lookup,rows,None if args.test else sorted(selected_countries or {'__none__'}))
    index_future=extra_pool.submit(public_index_lookup) if args.test else None
    results=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for r in pool.map(probe,selected):
            results.append(r);print('ATLAS_DISCOVERY',json.dumps(r,ensure_ascii=False),flush=True)
    registries=registry_future.result(); pdfs=pdf_future.result(); index_result=index_future.result() if index_future else {}; extra_pool.shutdown()
    pdfs.extend(discover_pdf_documents(rows,results,pdfs))
    print('ATLAS_NORMAL_ROUTES',json.dumps({'native_indexes':sum(len(r.get('native_indexes',[])) for r in results),'native_index_pages':sum(p.get('discovery_method')=='native_sitemap' and p.get('status')==200 for r in results for p in r['sources']),'discovered_pdf_urls':len({u for r in results for u in r.get('discovered_pdfs',[])}),'pdf_caption_associations':sum(d.get('caption_associations',0) for d in pdfs),'pdf_missing_candidates':len({m['id'] for d in pdfs for m in d.get('associated',[]) if not m.get('existing')})}),flush=True)
    Path('atlas-discovery/independent-routes.json').write_text(json.dumps({'registries':registries,'pdfs':pdfs,'public_index':index_result},ensure_ascii=False,indent=2))
    secondary=open_collection_fallback(selected,results,registries,pdfs)
    evidence=write_evidence_index('atlas-discovery/candidate-evidence.json',results,registries,pdfs,secondary)
    compare_distinct_official_references(evidence)
    Path('atlas-discovery/candidate-evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2))
    Path('atlas-discovery/open-collection.json').write_text(json.dumps(secondary,ensure_ascii=False,indent=2))
    gap_diagnostics(selected,results,registries,pdfs,secondary,evidence)
    assets={}
    for r in results:
        for p in r['sources']:
            for a in p['images']:
                if a.get('sha256'):assets.setdefault(a['sha256'],set()).add(r['id'])
    for r in results:
        for p in r['sources']:
            for a in p['images']:
                peers=assets.get(a.get('sha256'),set())
                if len(peers)>1:a['classification']='shared_image_requires_scope_validation';a['territories_sharing_asset']=sorted(peers)
    methods={}
    for r in results:
        for p in r['sources']:
            for a in p['images']:
                if a.get('sha256'):methods.setdefault(a.get('method','html_img'),set()).add(a['sha256'])
    print('ATLAS_METHODS',json.dumps({k:len(v) for k,v in methods.items()}),flush=True)
    print('ATLAS_SHARED_ASSETS',json.dumps({'shared':sum(len(v)>1 for v in assets.values()),'distinct':len(assets)}),flush=True)
    Path('atlas-discovery/results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print('ATLAS_ALTERNATIVES',json.dumps({'territories_with_directory':sum(bool(r.get('directory_candidates')) for r in results),'territories_with_identifier':sum(bool(r.get('identifier_candidates')) for r in results),'territories_with_page':sum(any(p.get('status')==200 for p in r['sources']) for r in results),'territories_with_image_candidate':sum(any(a.get('mime','').startswith('image/') for p in r['sources'] for a in p['images']) for r in results)}),flush=True)
    print('ATLAS_TOTAL',json.dumps({'attempted':len(results),'source_pages':sum(s.get('status')==200 for r in results for s in r['sources']),'images':sum(a.get('mime','').startswith('image/') for r in results for s in r['sources'] for a in s['images']),'search_errors':sum('search_error' in r for r in results)}),flush=True)
if __name__=='__main__':main()


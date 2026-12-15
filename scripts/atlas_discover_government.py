"""Atlas: descoberta de fontes contemporâneas, candidatos não publicados."""
import argparse, concurrent.futures, json, re, time, socket, ipaddress, urllib.request, urllib.parse, urllib.error, urllib.robotparser, xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
from datetime import datetime, timezone
UA='ATLAS-LAB/1.0 (public government source research)'
ROOT=Path('geography/regions')
# Known public sources are test controls, not a per-territory requirement.
SEEDS={'CN-AH':['https://www.ah.gov.cn/','https://wh.ahzwfw.gov.cn/bog-bsdt/static/about.html','https://ahca.miit.gov.cn/xxgk/zfxxgkzl/index.html','https://www.cnjx.gov.cn/XxgkRules/show/2892.html'],'AO-BGU':['https://benguela.gov.ao/']}
TERMS={'CN':'人民政府 官方网站 国徽','TW':'政府 官方網站 徽章','JP':'都道府県 公式サイト 県章','KR':'지방정부 공식 상징','IR':'استانداری نشان رسمی','IQ':'المحافظة الموقع الرسمي الشعار','SA':'إمارة المنطقة الموقع الرسمي الشعار','AE':'الحكومة الموقع الرسمي الشعار','EG':'المحافظة الموقع الرسمي الشعار','BR':'governo estadual brasão site oficial','AO':'governo provincial brasão portal oficial','PT':'governo brasão sítio oficial','MZ':'governo provincial emblema portal oficial','RU':'правительство официальный сайт герб','UA':'обласна адміністрація офіційний сайт герб','FR':'gouvernement site officiel blason','DE':'Landesregierung offizielles Wappen','ES':'gobierno sitio oficial escudo','MX':'gobierno estatal escudo sitio oficial','AR':'gobierno provincial escudo sitio oficial','TR':'valilik resmi sitesi amblem','IN':'राज्य सरकार आधिकारिक प्रतीक','ID':'pemerintah daerah situs resmi lambang','TH':'รัฐบาลจังหวัด เว็บไซต์ ตราประจำจังหวัด','VN':'ủy ban nhân dân cổng thông tin biểu trưng','PL':'urząd oficjalna strona herb','IT':'regione sito ufficiale stemma','NL':'provincie officiële website wapen'}
def gov(url):
    h=(urllib.parse.urlsplit(url).hostname or '').lower()
    return bool(re.search(r'(^|\.)(gov|gouv|gob|go|govt|gobierno|mil)(\.|$)',h)) or h.endswith(('.gc.ca','.admin.ch','.bund.de','.gv.at','.overheid.nl'))
def safe(url):
    p=urllib.parse.urlsplit(url)
    if p.scheme!='https' or not p.hostname or p.username or p.password or p.port not in (None,443): raise ValueError('URL não HTTPS pública')
    for a in socket.getaddrinfo(p.hostname,443,type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(a[4][0]).is_global: raise ValueError('IP não público')
    return url
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None
opener=urllib.request.build_opener(NoRedirect())
def get(url,limit=1500000,allowed=None):
    for _ in range(4):
        safe(url)
        if allowed and not allowed(url): raise ValueError('host fora do escopo')
        try:
            with opener.open(urllib.request.Request(url,headers={'User-Agent':UA,'Accept':'*/*'}),timeout=9) as r:
                data=r.read(limit+1)
                if len(data)>limit: raise ValueError('arquivo excede limite')
                return r.status,r.headers.get_content_type(),data,r.geturl(),r.headers.get_content_charset() or 'utf-8'
        except urllib.error.HTTPError as e:
            if e.code in (301,302,303,307,308) and e.headers.get('Location'):
                url=urllib.parse.urljoin(url,e.headers['Location']);continue
            raise
    raise ValueError('redirecionamentos excessivos')
def robots(url):
    p=urllib.parse.urlsplit(url); base=p.scheme+'://'+p.netloc
    try:
        _,_,b,_,_=get(base+'/robots.txt',200000,lambda u:urllib.parse.urlsplit(u).hostname==p.hostname)
        rp=urllib.robotparser.RobotFileParser();rp.parse(b.decode('utf-8','replace').splitlines());return rp.can_fetch(UA,url)
    except urllib.error.HTTPError as e: return e.code in (404,410)
    except Exception: return False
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
        pattern='^('+'|'.join(re.escape(x) for x in codes[i:i+20])+')$'
        query='[out:json][timeout:25];relation["boundary"="administrative"]["ISO3166-2"~"'+pattern+'"];out tags;'
        url='https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':query})
        try:
            _,_,b,_,_=get(url,2000000,lambda u:urllib.parse.urlsplit(u).hostname=='overpass-api.de')
            for e in json.loads(b).get('elements',[]):
                t=e.get('tags',{});code=t.get('ISO3166-2')
                if code:out[code]={'name':t.get('name'),'website':t.get('website') or t.get('official_website') or t.get('contact:website'),'osm_relation':e.get('id')}
        except Exception as e:print('ATLAS_OSM_ERROR',str(e),flush=True)
        if i+20<len(codes):time.sleep(2)
    return out
def catalog():
    index=json.loads((ROOT/'index.json').read_text())
    existing=json.loads(Path('flags/regional-public.json').read_text())
    out={}
    for key in sorted({r['key'] for r in index}):
        for f in json.loads((ROOT/(key+'.json')).read_text())['features']:
            p=f['properties']; ident=p.get('adm1_code')
            if not ident:continue
            aliases=list(dict.fromkeys(x.strip() for v in (p.get('name_local'),p.get('name'),p.get('name_en'),p.get('name_pt')) if v for x in v.split('|') if x.strip()))
            iso=p.get('iso_a2') or ''
            out[ident]={'id':ident,'iso':p.get('iso_3166_2'),'country':iso,'admin':p.get('admin'),'aliases':aliases,'native_available':bool(p.get('name_local')),'qid':p.get('wikidataid'),'existing':p.get('wikidataid') in existing}
    return list(out.values())
def inspect(url):
    row={'url':url,'images':[]}
    try:
        if not gov(url):raise ValueError('domínio não reconhecido como governamental; requer verificação')
        if not robots(url):raise ValueError('robots não permite ou indisponível')
        status,mime,b,final,charset=get(url,allowed=gov)
        row.update(status=status,final=final,mime=mime)
        if mime!='text/html':return row
        p=Page();p.feed(b.decode(charset,'replace'));row['title']=' '.join(p.t)
        for src,label,header in sorted(p.images,key=lambda x:not(x[2] or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',x[0]+' '+x[1],re.I)))[:12]:
            if not (header or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',src+' '+label,re.I)):continue
            u=urllib.parse.urljoin(final,src)
            if not gov(u):continue
            a={'url':u,'context':label,'header':header,'classification':'candidate_unverified','license':'unknown','valid_from':None}
            try:
                if not robots(u):raise ValueError('robots não permite ou indisponível')
                st,mt,bb,_,_=get(u,2000000,gov);a.update(status=st,mime=mt,bytes=len(bb))
            except Exception as e:a['error']=str(e)
            row['images'].append(a)
            if len(row['images'])>=3:break
    except urllib.error.HTTPError as e:row.update(status=e.code,error=str(e))
    except Exception as e:row['error']=str(e)
    return row
def probe(r):
    query=' '.join([r['aliases'][0] if r['aliases'] else r['id'],r['admin'] or '',TERMS.get(r['country'],'official regional government emblem')])
    out=dict(r,query=query,observed_at=datetime.now(timezone.utc).isoformat(),sources=[])
    urls=list(SEEDS.get(r['iso'],[]))
    if r.get('osm',{}).get('website'):urls.append(r['osm']['website'])
    try:urls+=search(query)
    except Exception as e:out['search_error']=str(e)
    for url in list(dict.fromkeys(u for u in urls if u and gov(u)))[:5]:
        row=inspect(url);out['sources'].append(row)
        # Never treat a successful HTML page or a logo as verified territorial identity.
        if any(a.get('mime','').startswith('image/') for a in row['images']):break
    return out
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--limit',type=int,default=12);ap.add_argument('--offset',type=int,default=0);ap.add_argument('--test',action='store_true');args=ap.parse_args()
    rows=catalog();missing=[r for r in rows if not r['existing']]
    print('ATLAS_CATALOG',json.dumps({'total':len(rows),'missing_public_catalog':len(missing),'countries':len({r['country'] for r in rows}),'native_name_present':sum(r['native_available'] for r in rows)}),flush=True)
    Path('atlas-discovery').mkdir(exist_ok=True)
    Path('atlas-discovery/queue.json').write_text(json.dumps(missing,ensure_ascii=False))
    if args.test:
        selected=[r for r in rows if r['iso'] in ('CN-AH','AO-BGU')]
        for iso in ('IR','JP','IN','SA','BR','RU','CN','AO'):
            match=next((r for r in missing if r['country']==iso and r not in selected),None)
            if match:selected.append(match)
    else:selected=missing[max(0,args.offset):max(0,args.offset)+max(1,min(100,args.limit))]
    osm=osm_lookup(selected)
    for r in selected:
        if r['iso'] in osm:
            r['osm']=osm[r['iso']]
            native=osm[r['iso']].get('name')
            if native and not r['native_available']:r['aliases']=list(dict.fromkeys([native]+r['aliases']))
    print('ATLAS_OSM',json.dumps({'matches':len(osm),'websites':sum(bool(x.get('website')) for x in osm.values())}),flush=True)
    results=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for r in pool.map(probe,selected):
            results.append(r);print('ATLAS_DISCOVERY',json.dumps(r,ensure_ascii=False),flush=True)
    Path('atlas-discovery/results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print('ATLAS_TOTAL',json.dumps({'attempted':len(results),'source_pages':sum(s.get('status')==200 for r in results for s in r['sources']),'images':sum(a.get('mime','').startswith('image/') for r in results for s in r['sources'] for a in s['images']),'search_errors':sum('search_error' in r for r in results)}),flush=True)
if __name__=='__main__':main()

        query='[out:json][timeout:25];relation["boundary"="administrative"]["ISO3166-2"~"'+pattern+'"];out tags;'
        url='https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':query})
        try:
            _,_,b,_,_=get(url,2000000,lambda u:urllib.parse.urlsplit(u).hostname=='overpass-api.de')
            for e in json.loads(b).get('elements',[]):
                t=e.get('tags',{});code=t.get('ISO3166-2')
                if code:out[code]={'name':t.get('name'),'website':t.get('website') or t.get('official_website') or t.get('contact:website'),'osm_relation':e.get('id')}
        except Exception as e:print('ATLAS_OSM_ERROR',str(e),flush=True)
        if i+20<len(codes):time.sleep(2)
    return out
def catalog():
    index=json.loads((ROOT/'index.json').read_text())
    existing=json.loads(Path('flags/regional-public.json').read_text())
    out={}
    for key in sorted({r['key'] for r in index}):
        for f in json.loads((ROOT/(key+'.json')).read_text())['features']:
            p=f['properties']; ident=p.get('adm1_code')
            if not ident:continue
            aliases=list(dict.fromkeys(x.strip() for v in (p.get('name_local'),p.get('name'),p.get('name_en'),p.get('name_pt')) if v for x in v.split('|') if x.strip()))
            iso=p.get('iso_a2') or ''
            out[ident]={'id':ident,'iso':p.get('iso_3166_2'),'country':iso,'admin':p.get('admin'),'aliases':aliases,'native_available':bool(p.get('name_local')),'qid':p.get('wikidataid'),'existing':p.get('wikidataid') in existing}
    return list(out.values())
def inspect(url):
    row={'url':url,'images':[]}
    try:
        if not gov(url):raise ValueError('domínio não reconhecido como governamental; requer verificação')
        if not robots(url):raise ValueError('robots não permite ou indisponível')
        status,mime,b,final,charset=get(url,allowed=gov)
        row.update(status=status,final=final,mime=mime)
        if mime!='text/html':return row
        p=Page();p.feed(b.decode(charset,'replace'));row['title']=' '.join(p.t)
        for src,label,header in sorted(p.images,key=lambda x:not(x[2] or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',x[0]+' '+x[1],re.I)))[:12]:
            if not (header or re.search(r'logo|emblem|brasão|escudo|国徽|徽章|герб|نشان|شعار|県章',src+' '+label,re.I)):continue
            u=urllib.parse.urljoin(final,src)
            if not gov(u):continue
            a={'url':u,'context':label,'header':header,'classification':'candidate_unverified','license':'unknown','valid_from':None}
            try:
                if not robots(u):raise ValueError('robots não permite ou indisponível')
                st,mt,bb,_,_=get(u,2000000,gov);a.update(status=st,mime=mt,bytes=len(bb))
            except Exception as e:a['error']=str(e)
            row['images'].append(a)
            if len(row['images'])>=3:break
    except urllib.error.HTTPError as e:row.update(status=e.code,error=str(e))
    except Exception as e:row['error']=str(e)
    return row
def probe(r):
    query=' '.join([r['aliases'][0] if r['aliases'] else r['id'],r['admin'] or '',TERMS.get(r['country'],'official regional government emblem')])
    out=dict(r,query=query,observed_at=datetime.now(timezone.utc).isoformat(),sources=[])
    urls=list(SEEDS.get(r['iso'],[]))
    try:urls+=search(query)
    except Exception as e:out['search_error']=str(e)
    for url in list(dict.fromkeys(u for u in urls if u and gov(u)))[:5]:
        row=inspect(url);out['sources'].append(row)
        # Never treat a successful HTML page or a logo as verified territorial identity.
        if any(a.get('mime','').startswith('image/') for a in row['images']):break
    return out
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--limit',type=int,default=12);ap.add_argument('--offset',type=int,default=0);ap.add_argument('--test',action='store_true');args=ap.parse_args()
    rows=catalog();missing=[r for r in rows if not r['existing']]
    print('ATLAS_CATALOG',json.dumps({'total':len(rows),'missing_public_catalog':len(missing),'countries':len({r['country'] for r in rows}),'native_name_present':sum(r['native_available'] for r in rows)}),flush=True)
    Path('atlas-discovery').mkdir(exist_ok=True)
    Path('atlas-discovery/queue.json').write_text(json.dumps(missing,ensure_ascii=False))
    if args.test:
        selected=[r for r in rows if r['iso'] in ('CN-AH','AO-BGU')]
        for iso in ('IR','JP','IN','SA','BR','RU','CN','AO'):
            match=next((r for r in missing if r['country']==iso and r not in selected),None)
            if match:selected.append(match)
    else:selected=missing[args.offset:args.offset+args.limit]
    results=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for r in pool.map(probe,selected):
            results.append(r);print('ATLAS_DISCOVERY',json.dumps(r,ensure_ascii=False),flush=True)
    Path('atlas-discovery/results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print('ATLAS_TOTAL',json.dumps({'attempted':len(results),'source_pages':sum(s.get('status')==200 for r in results for s in r['sources']),'images':sum(a.get('mime','').startswith('image/') for r in results for s in r['sources'] for a in s['images']),'search_errors':sum('search_error' in r for r in results)}),flush=True)
if __name__=='__main__':main()

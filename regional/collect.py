"""Refresh public evidence outside the browser. Only fixed HTTPS endpoints."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,quote,urlsplit
import json,subprocess,sys,re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone

routes={
 'CN-NM':[('nmg2','HTML','https://open.nmgdata.org.cn/'),('China.body','oPortal','https://data.nmg.gov.cn/oportal/index')],
 'AO-LUA':[('Luanda.body','HTML','https://luanda.gov.ao/'),('Angola.body','NADA · nacional','https://andine.ine.gov.ao/nada/index.php/home')],
 'IQ-BA':[('wp','WordPress · nacional','https://ndp.cosit.gov.iq/wp-json/wp/v2/search?search=%D8%B4%D8%B9%D8%A7%D8%B1'),('basra','PDF','https://basra.gov.iq/ar/files/basra/21032019175808_506428610.pdf'),('Iraque.body','HTML · nacional','https://ndp.cosit.gov.iq/')],
 'BR-SP':[('arc','ArcGIS','https://geo.cati.sp.gov.br/server/rest/services?f=json'),('ckan','CKAN · nacional','https://dadosabertos.bcb.gov.br/api/3/action/package_search?q=bandeira&rows=10')],
 'EG-C':[('Egito.body','HTML','https://www.cairo.gov.eg/ar/about-governorate/cairo-in-lines/','شعار محافظة القاهرة','/images/cairo logo.png')],
 'KR-11':[('seoul.htm','HTML','https://www.seoul.go.kr/seoul/emblem.do','서울시 휘장','/res_newseoul/images/seoul/img_seoullogo.png')]
}
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images=[]
        self.links=[]
        self.scripts=0
        self.words=[]
        self.skip=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('script','style'):self.skip=True
        if tag=='script':self.scripts+=1
        if tag=='img':self.images.append((a.get('alt') or '',a.get('src') or ''))
        if tag=='a' and a.get('href'):self.links.append(a['href'])
    def handle_endtag(self,tag):
        if tag in ('script','style'):self.skip=False
    def handle_data(self,data):
        if not self.skip:self.words.extend(data.split())

def parse(platform,url,data,expected):
    kind=platform.split()[0]
    if kind in ('CKAN','WordPress','ArcGIS'):
        obj=json.loads(data)
        if kind=='CKAN':items=[v['title'] for v in obj['result']['results']]
        elif kind=='ArcGIS':items=obj['folders']+[v['name'] for v in obj['services']]
        else:items=[v['title'] for v in obj]
        return dict(status='índice consultado' if items else 'consulta vazia',records=len(items),sample=items[:2])
    if kind=='PDF':
        text=subprocess.run(['pdftotext','-','-'],input=data,stdout=subprocess.PIPE,timeout=15,check=True).stdout.strip()
        return dict(status='texto extraído' if text else 'requer OCR',bytes=len(text))
    p=Page()
    p.feed(data.decode('utf8','replace'))
    row=dict(status='sem identificação suficiente',images=len(p.images),scripts=p.scripts,words=len(p.words),links=len(p.links))
    for href in p.links:
        child=urljoin(url,href)
        if child.startswith('https://'+urlsplit(url).netloc+'/') and '/catalog/' in child:
            row['catalog']=child
            break
    for alt,src in p.images:
        if expected and alt.strip()==expected[0] and urljoin(url,src)==urljoin(url,expected[1]):
            row.update(status='emblema identificado na página',alt=alt,asset=quote(urljoin(url,src),safe=':/%'))
            break
    return row

def collect(code):
    rows=[]
    for file,platform,url,*expected in routes[code]:
        rec=dict(platform=platform,url=url,checked=datetime.now(timezone.utc).date().isoformat())
        rows.append(rec)
        try:
            if '--replay' in sys.argv:
                if file=='nmg2':raise ValueError('503')
                data=Path(('' if file=='seoul.htm' else 'fontes/')+file).read_bytes()
            else:
                data=subprocess.check_output(['curl','-fsS','--proto','=https','--max-time','20','--max-filesize','12000000','-w','%{http_code}',url])
                if data[-3:]!=b'200':raise ValueError('HTTP')
                data=data[:-3]
            rec.update(parse(platform,url,data,expected))
            if 'asset' in rec:break
        except (ValueError,KeyError,TypeError,OSError,subprocess.SubprocessError):
            rec.update(status='falha de acesso ou leitura')
    return code,rows

if __name__=='__main__':
    target=Path(__file__).with_name('evidence.json')
    old=json.loads(target.read_text()) if target.exists() else {}
    with ThreadPoolExecutor(4) as pool:result=dict(pool.map(collect,routes))
    for code,rows in result.items():
        if not any('asset' in row for row in rows):
            rows.extend(dict(row,status='registro anterior em revisão',previous=True) for row in old.get(code,[]) if 'asset' in row)
    target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')

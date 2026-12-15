"""Independent documentary route for Atlas. Publisher type is not an acceptance gate.
Public text evidence, visual observations and historical validity remain distinct.
"""
import re,json,urllib.parse,unicodedata,hashlib,concurrent.futures
from datetime import datetime
from pathlib import Path
from html.parser import HTMLParser
import atlas_symbol_language as language
import atlas_evidence_rank as ranking
SYMBOL=re.compile(r'logo|coat.of.arms|emblem|symbol|flag|seal|herald|blason|bras[aã]o|bandeira|emblema|escudo|wappen|flagge|герб|флаг|県章|旗章|省徽|徽章|国徽|문장|lambang|चिह्न|शासन',re.I)
HERALDIC=re.compile(r'\b(?:coat[ -]of[ -]arms|emblems?|flags?|state seal|provincial seal|heraldry|blason|bras[aã]o|bandeira|emblema|escudo|wappen|flagge|герб|флаг)\b|県章|旗章|省徽|徽章|国徽|문장|lambang|चिह्न',re.I)
NONHERALDIC=re.compile(r'phonetic symbols?|romanization|romanisation|pinyin|symbolic notation|prefectural (?:bird|flower|tree|fish|animal)|state (?:bird|flower|tree|fish|animal)|símbolos? fonéticos?',re.I)
MEANING=re.compile(r'represent|symboli[sz]|symbolis|meaning|signif|express|stands for|signifie|bedeut|steht für|символиз|обознач|象徴|表現|寓意|象征|상징|प्रतिनिधि',re.I)
DATE=re.compile(r'\b(?:1[0-9]{3}|20[0-9]{2})\s*[-–—]\s*(?:1[0-9]{3}|20[0-9]{2})\b|\b(?:adopted|abolished|in use|until|selected|decided|dated|approved)\b[^.;\n]{0,55}\b(?:1[0-9]{3}|20[0-9]{2})\b|\b(?:1[0-9]{3}|20[0-9]{2})-\d{2}-\d{2}\b',re.I)
NATIVE={'JP':'ja','CN':'zh','AO':'pt','BR':'pt','IN':'hi','RU':'ru','DE':'de','FR':'fr','IT':'it','ES':'es','MX':'es','IR':'fa','IQ':'ar','SA':'ar','AE':'ar','KR':'ko','ID':'id','TR':'tr','PL':'pl','UA':'uk','TH':'th','VN':'vi'}
def norm(s):
    return ' '.join(re.findall(r'\w+',''.join(c for c in unicodedata.normalize('NFKD',s.casefold()) if not unicodedata.combining(c))))
def contains_alias(text,aliases):
    n=' '+norm(text)+' '
    return any(((' '+norm(a)+' ') in n) or (any(ord(c)>127 for c in a) and len(a)>1 and norm(a) in n) for a in aliases if len(norm(a))>=3 or any(ord(c)>127 for c in a))
class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.parts=[];self.buf=[];self.title=[];self.head=[];self.images=[];self.links=[];self.skip=0;self.in_title=False;self.in_heading=False;self.anchor=None;self.og_images=[];self.positioned_images=[];self.published=[]
    def flush(self):
        p=' '.join(' '.join(self.buf).split());self.buf=[]
        if p:self.parts.append(p)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('script','style','nav','footer'):self.skip+=1
        if self.skip:return
        if tag in ('p','h1','h2','h3','li','tr','br','div','section','article'):self.flush()
        if tag=='title':self.in_title=True
        if tag=='h1':self.in_heading=True
        if tag=='meta' and a.get('property') in ('article:published_time','og:published_time') and a.get('content'):self.published.append(a['content'][:10])
        if tag=='meta' and a.get('property')=='og:image' and a.get('content'):self.og_images.append(a['content'])
        if tag=='img':
            src=a.get('data-src') or a.get('src')
            if src:
                alt=a.get('alt','') or a.get('title','');self.images.append((src,alt));self.positioned_images.append((src,alt,len(self.parts)))
        if tag=='a' and a.get('href'):self.anchor=[a['href'],[]]
    def handle_endtag(self,tag):
        if tag in ('script','style','nav','footer'):self.skip=max(0,self.skip-1);return
        if self.skip:return
        if tag in ('p','h1','h2','h3','li','tr','div','section','article'):self.flush()
        if tag=='title':self.in_title=False
        if tag=='h1':self.in_heading=False
        if tag=='a' and self.anchor:
            u,t=self.anchor;self.links.append((u,' '.join(t)));self.anchor=None
    def handle_data(self,data):
        if self.skip:return
        if self.in_title:self.title.append(data)
        if self.in_heading:self.head.append(data)
        if self.anchor:self.anchor[1].append(data)
        self.buf.append(data)
def host(url):return urllib.parse.urlsplit(url).hostname or ''
def public_url(url,base=''):
    u=urllib.parse.urljoin(base,url);p=urllib.parse.urlsplit(u)
    return urllib.parse.urlunsplit(p._replace(fragment='')) if p.scheme=='https' and p.hostname and not p.username and not p.password and p.port in (None,443) else None
def archive_capture_date(url):
    # Archive routing metadata is not a filename, creation date or adoption date.
    # Use the actual final response URL, never a requested timestamp alone.
    p=urllib.parse.urlsplit(url or '')
    if p.hostname!='web.archive.org':return None
    m=re.match(r'^/web/(\d{14})(?:[a-z_]+)?/',p.path)
    if not m:return None
    try:return datetime.strptime(m[1],'%Y%m%d%H%M%S').date().isoformat()
    except ValueError:return None
def scoped_passages(doc,aliases):
    title=' '.join(doc.title+doc.head);title_match=contains_alias(title,aliases)
    result=[]
    for p in doc.parts:
        if len(p)<35 or len(p)>4500:continue
        if not (title_match or contains_alias(p,aliases)):continue
        strong=bool(HERALDIC.search(p))
        if not strong:
            if NONHERALDIC.search(p):continue
            if not (re.search(r'\b(?:symbol of the prefecture|prefectural symbol|state symbol|territorial symbol|regional symbol)\b',p,re.I) or (MEANING.search(p) and language.concepts(p) and HERALDIC.search(title))):continue
        if NONHERALDIC.search(p) and not strong:continue
        motifs=sorted(language.concepts(p))
        meaning=bool(MEANING.search(p))
        dates=DATE.findall(p)
        if not (motifs or meaning or (dates and strong)):continue
        # Retain derived tokens and a digest, not a scraped article. The URL is the audit reference.
        result.append({'motifs':motifs,'meaning_statement':meaning,'date_mentions':list(dict.fromkeys(dates))[:8],
                       'text_sha256':hashlib.sha256(p.encode()).hexdigest(),'scope':'page_title_or_exact_territory_in_passage',
                       'meaning_terms':sorted(set(m.group(0).lower() for m in MEANING.finditer(p)))[:8],
                       'meaning_pairs':meaning_pairs(p)})
    return title,title_match,result[:18]
def meaning_pairs(p):
    # Do not assign a generic dictionary meaning. Associate an identified motif with the
    # nearby explicitly stated interpretation; wording is represented as normalized tokens.
    out=[]
    for sentence in re.split(r'(?<=[.!?。；;])\s*',p):
        for m in MEANING.finditer(sentence):
            before=sentence[max(0,m.start()-120):m.start()];after=sentence[m.end():m.end()+110]
            motifs=sorted(language.concepts(before))
            if not motifs:continue
            words=re.findall(r'[^\W_]+',after.lower(),re.UNICODE)[:8]
            if words:out.append({'motifs':motifs,'interpretation_tokens':words,'state':'source_assertion_not_universal_meaning'})
    return out[:8]
def discover(engine,target,seeds):
    urls=[];attempts=[]
    for u in seeds:
        if public_url(u):urls.append(u)
    iso=target.get('iso') or ''
    if re.fullmatch(r'[A-Z]{2}-[A-Z0-9]{1,8}',iso):
        urls.append('https://www.crwflags.com/fotw/flags/'+iso.lower()+'.html')
    qid=target.get('qid') or ''
    if re.fullmatch(r'Q[1-9][0-9]*',qid):
        langs=list(dict.fromkeys([NATIVE.get(target.get('country'),'en'),'en','pt']))[:3]
        api='https://www.wikidata.org/w/api.php?'+urllib.parse.urlencode({'action':'wbgetentities','ids':qid,'props':'sitelinks','sitefilter':'|'.join(x+'wiki' for x in langs),'format':'json'})
        try:
            _,_,raw,_,_=engine.get(api,1500000,lambda u:host(u)=='www.wikidata.org',timeout=9)
            ent=json.loads(raw)['entities'][qid]
            for lang in langs:
                title=ent.get('sitelinks',{}).get(lang+'wiki',{}).get('title')
                if title:urls.append('https://'+lang+'.wikipedia.org/wiki/'+urllib.parse.quote(title.replace(' ','_')))
            attempts.append({'provider':'linked_public_encyclopedia','found':len(ent.get('sitelinks',{}))})
        except Exception as exc:attempts.append({'provider':'linked_public_encyclopedia','error':str(exc)})
    return list(dict.fromkeys(urls))[:7],attempts
def research(engine,target,seeds,assets,observations,known_images,context_sources,pool,source_events):
    aliases=list(dict.fromkeys(target.get('aliases',[])+[target.get('name','')]+target.get('extra_aliases',[])))
    aliases=[a for a in aliases if a]
    urls,attempts=discover(engine,target,seeds)
    evidence=[];pending=list(urls);seen=set();external_count=0;chronology=[]
    while pending and len(seen)<8:
        url=pending.pop(0)
        if url in seen:continue
        seen.add(url);rec={'url':url,'publisher_host':host(url),'status':None,'passages':[],'image_references':[]}
        try:
            if not engine.robots(url):raise ValueError('public crawler rules unavailable or disallow')
            status,mime,raw,final,charset=engine.get(url,5000000,lambda u:engine.equivalent_host(host(u),host(url)),timeout=12)
            rec.update(status=status,final_url=final,publisher_host=host(final))
            doc=Document()
            if raw.startswith(b'%PDF-'):
                import pymupdf as mu
                with mu.open(stream=raw,filetype='pdf') as pdf:
                    doc.parts=[' '.join(p.get_text().split()) for p in list(pdf)[:8]]
            elif mime in ('text/html','application/xhtml+xml'):
                doc.feed(raw.decode(charset,'replace'));doc.flush()
            else:raise ValueError('unsupported document MIME '+mime)
            title,territory_match,passages=scoped_passages(doc,aliases)
            rec.update(title=title[:240],territory_in_title=territory_match,passages=passages,document_published=next((v for v in doc.published if re.fullmatch(r'\d{4}-\d{2}-\d{2}',v)),None))
            # Distinguish dated news/document events from the validity of a specific design.
            scoped_body=norm(' '.join(doc.parts))
            for ev in source_events:
                if ev['page']==url:
                    matched=all(norm(term) in scoped_body for term in ev['required_terms'])
                    chronology.append({k:v for k,v in ev.items() if k!='required_terms'}|{'source_text_confirmed':matched,'source_status':status,'image_validity_inferred':False})
                    if matched and ev.get('document_published'):rec['document_published']=ev['document_published']

            # Image location is a discovery clue only; labels do not establish visual identity.
            for src,alt in doc.images+doc.links:
                if not SYMBOL.search(alt) or not contains_alias(alt,aliases):continue
                image_url=public_url(src,final)
                if not image_url or (not (src,alt) in doc.images and not re.search(r'\.(?:png|gif|jpe?g|svg|webp)(?:$|\?)',image_url,re.I)):continue
                if image_url not in [v['url'] for v in rec['image_references']]:
                    rec['image_references'].append({'url':image_url,'label':alt[:180],'state':'documentary_link_only'})
            # In multi-region illustrated registries, a visible territorial label
            # and adjoining heraldic description can ground the image even if its
            # alt text does not itself say 'emblem'. Never inspect filenames for identity.
            for src,alt,pos in doc.positioned_images:
                if not contains_alias(alt,aliases):continue
                nearby=doc.parts[max(0,pos-1):pos+4]
                matches=[p for p in nearby if contains_alias(p,aliases) and HERALDIC.search(p) and language.concepts(p)]
                if not matches:continue
                u=public_url(src,final)
                if u and u not in [v['url'] for v in rec['image_references']]:
                    rec['image_references'].append({'url':u,'label':alt[:180],'state':'section_label_and_documented_description'})
            if territory_match and passages and (HERALDIC.search(title) or re.search(r'state logo|provincial logo|prefectural symbol',title,re.I)):
                for src in doc.og_images[:1]:
                    u=public_url(src,final)
                    if u and u not in [v['url'] for v in rec['image_references']]:
                        rec['image_references'].append({'url':u,'label':title[:180],'state':'article_image_lead_requires_visual_corroboration'})
            # Follow external references explicitly about the symbol, not arbitrary page photos.
            if (territory_match or passages) and external_count<3:
                for href,txt in doc.links:
                    u=public_url(href,final)
                    if u and host(u)!=host(final) and u not in seen and SYMBOL.search(txt) and contains_alias(txt,aliases):
                        pending.append(u);external_count+=1
                        if external_count>=3:break
        except Exception as exc:rec['error']=str(exc)
        evidence.append(rec)
    # For an explicitly identified public documentary image, retrieve and decode
    # for comparison only. Unknown reuse rights never erase textual findings.
    reference_bytes=[]
    for d in evidence:
        if not d['passages'] and not d.get('territory_in_title'):continue
        for known in known_images:
            if known.get('page')==d['url'] and public_url(known.get('url','')):
                old=next((v for v in d['image_references'] if v['url']==known['url']),None)
                if old is None:
                    old={'url':known['url'],'label':known.get('label',''),'state':'documentary_link_only'};d['image_references'].append(old)
                # This records the documented snapshot, not the adoption/expiry of current artwork.
                old.update({k:known[k] for k in ('documentary_version','document_published','valid_from','valid_to') if known.get(k)})
        d['image_references']=list({x['url']:x for x in reversed(d['image_references'])}.values())[::-1]
        for ref in d['image_references'][:2]:
            try:
                u=ref['url']
                if not engine.robots(u):raise ValueError('public crawler rules unavailable or disallow')
                st,mt,bb,actual_url,_=engine.get(u,5000000,lambda v:engine.equivalent_host(host(v),host(u)),timeout=10)
                if not mt.startswith('image/'):raise ValueError('not an image')
                engine.visual_pixels(bb)
                ref.update(status=st,actual_url=actual_url,archive_capture=archive_capture_date(actual_url),bytes=len(bb),sha256=hashlib.sha256(bb).hexdigest(),state='retrieved_decoded_reference',reuse_rights='unassessed',publication_eligible=False)
                if d['passages'] and not target.get('historical_probe'):
                    reference_bytes.append({'source':d['url'],'url':u,'bytes':bb,'documentary_version':('archive_capture_'+ref['archive_capture'] if ref.get('archive_capture') else None) or ref.get('documentary_version') or ('source_publication_'+d['document_published'] if d.get('document_published') else 'undated'),'archive_capture':ref.get('archive_capture'),'document_published':ref.get('document_published') or d.get('document_published'),'valid_from':ref.get('valid_from'),'valid_to':ref.get('valid_to')})

            except Exception as exc:ref['error']=str(exc)
    useful=[d for d in evidence if d['passages']]
    hosts={h.removeprefix('www.') for h in (d['publisher_host'] for d in useful)}
    motifs=set(m for d in useful for p in d['passages'] for m in p['motifs'])
    observed=[]
    for obs in observations:
        if obs['territory_id']!=target['id']:continue
        if not any(a.get('sha256')==obs['asset_sha256'] and (Path('atlas-global')/a['path']).is_file() and hashlib.sha256((Path('atlas-global')/a['path']).read_bytes()).hexdigest()==obs['asset_sha256'] for a in assets):continue
        visible=language.concepts(obs['description'])
        comparisons=[]
        for d in useful:
            ref=set(m for p in d['passages'] for m in p['motifs'])
            specific=visible-language.GENERIC
            overlap=specific&ref
            comparisons.append({'source':d['url'],'visible_motifs':sorted(visible),'matched_distinctive':sorted(overlap),'specific_coverage':round(len(overlap)/max(1,len(specific)),4),'match_code':1 if len(overlap)>=3 and len(overlap)/max(1,len(specific))>=.6 else None})
        observed.append({'asset_sha256':obs['asset_sha256'],'provenance':obs['provenance'],'comparison':comparisons})
    meanings=sum(p['meaning_statement'] for d in useful for p in d['passages'])
    dates=list(dict.fromkeys(v for d in useful for p in d['passages'] for v in p['date_mentions']))
    contexts=[]
    for entry in context_sources[:3]:
        url=entry['url'];record={'url':url,'scope':'broader_jurisdiction_not_territorial_identity','claim':entry['claim'],'matched':False}
        try:
            if not engine.robots(url):raise ValueError('public crawler rules unavailable or disallow')
            status,_,raw,_,charset=engine.get(url,5000000,lambda u:engine.equivalent_host(host(u),host(url)),timeout=12)
            d=Document();d.feed(raw.decode(charset,'replace'));d.flush();body=norm(' '.join(d.parts))
            record.update(status=status,matched=all(norm(x) in body for x in entry['required_terms']))
        except Exception as exc:record['error']=str(exc)
        contexts.append(record)
    dated=[]
    if target.get('historical_probe'):
        for d in useful:
            for v in d['image_references']:
                yr=re.search(r'\b(1[0-9]{3}|20[0-9]{2})\s*[-–—]\s*(1[0-9]{3}|20[0-9]{2})\b',v['label'])
                if yr and v.get('state')=='retrieved_decoded_reference':
                    dated.append({**v,'document':d['url'],'documented_period':[int(yr[1]),int(yr[2])],'current_territory_mapping':False})
    latest=max(dated,key=lambda d:(d['documented_period'][1],d['documented_period'][0]),default=None)
    rank=ranking.rank(engine,target['id'],reference_bytes,pool) if not target.get('historical_probe') else None
    if rank is not None:print('ATLAS_REVERSE_RANK',json.dumps({'id':target['id'],**rank},ensure_ascii=False),flush=True)
    return {'chronology':chronology,'image_evidence_rank':rank,'context_references':contexts,'latest_dated_image_reference':latest,'id':target['id'],'historical_probe':bool(target.get('historical_probe')),'coordinates':target.get('coordinates'),'source_attempts':attempts,'documents':evidence,'documentary_hosts':sorted(hosts),'meaning_passages':meanings,'matched_visible_observations':observed,'dates':dates,'motifs':sorted(motifs),'state':'documentary_evidence_found' if useful else 'continue_alternate_sources','meaning_automatically_proven':False,'publication_eligible':False}
def run(engine,targets,records,config):
    by_id=config.get('sources',{});obs=config.get('observations',[])
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futures={pool.submit(research,engine,t,by_id.get(t['id'],[]),records.get(t['id'],{}).get('assets',[]),obs,config.get('image_references',{}).get(t['id'],[]),config.get('context_sources',{}).get(t['id'],[]),ranking.load_pool(records,t['id']),config.get('source_events',{}).get(t['id'],[])):t['id'] for t in targets}
        result={}
        for f in concurrent.futures.as_completed(futures):
            ident=futures[f]
            try:r=f.result()
            except Exception as e:r={'id':ident,'error':str(e),'state':'continue_alternate_sources'}
            result[ident]=r
            print('ATLAS_DOCUMENTARY',json.dumps({'id':ident,'state':r['state'],'hosts':r.get('documentary_hosts',[]),'meaning_passages':r.get('meaning_passages',0),'dates':r.get('dates',[]),'chronology':r.get('chronology',[]),'motifs':r.get('motifs',[]),'contexts':r.get('context_references',[]),'latest_dated_image_reference':r.get('latest_dated_image_reference'),'visual_observations':r.get('matched_visible_observations',[]),'source_attempts':[{'url':d['url'],'status':d['status'],'error':d.get('error'),'passages':len(d['passages']),'image_references':len(d['image_references']),'decoded_references':sum(x.get('state')=='retrieved_decoded_reference' for x in d['image_references']),'image_errors':[x.get('error') for x in d['image_references'] if x.get('error')]} for d in r.get('documents',[])]},ensure_ascii=False),flush=True)
    return result


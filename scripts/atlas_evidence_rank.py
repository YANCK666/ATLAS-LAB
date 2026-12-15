"""Description-first visual tournament, with separate documentary epochs.
A source count is not a probability or proof of independent authorship.
"""
import hashlib,urllib.parse,re
from pathlib import Path
import atlas_geometric_match as geometry
def family(url):
    h=(urllib.parse.urlsplit(url or '').hostname or '').lower().removeprefix('www.')
    if h.endswith('.wikipedia.org'):return 'wikipedia.org'
    if h in ('crwflags.net','crwflags.com'):return 'flags-of-the-world'
    return h
def parsed_date(s,end=False):
    if isinstance(s,list):s=s[0] if len(s)==1 else None
    if not isinstance(s,str):return None
    m=re.match(r'^([+-]?\d{1,6})(?:-(\d{2})-(\d{2}))?',s)
    if not m:return None
    y=int(m[1]); mo=int(m[2] or (12 if end else 1));da=int(m[3] or (31 if end else 1))
    return (y,mo,da) if 1<=mo<=12 and 1<=da<=31 else None
def interval(value):
    return (parsed_date(value.get('valid_from') or value.get('documented_adoption_date')),parsed_date(value.get('valid_to'),True))
def incompatible(a,b):
    # Publication dates are deliberately absent from validity interval comparison.
    aa,az=interval(a);ba,bz=interval(b)
    return bool((aa and bz and aa>bz) or (ba and az and ba>az))
def load_pool(records,ident,limit=40):
    pool=[]
    for k in sorted(records,key=lambda x:(x!=ident,x)):
        for a in records[k].get('assets',[]):
            p=Path('atlas-global')/a.get('path','')
            try:
                if not p.is_file() or not p.resolve().is_relative_to(Path('atlas-global').resolve()):continue
                data=p.read_bytes();sha=hashlib.sha256(data).hexdigest()
                if sha!=a.get('sha256'):continue
                pool.append({'territory_id':k,'sha256':sha,'source':a.get('source'),'bytes':data,
                             'valid_from':a.get('valid_from'),'valid_to':a.get('valid_to'),'documented_adoption_date':a.get('documented_adoption_date')})
            except (OSError,ValueError):continue
            if len(pool)>=limit:return pool
    return pool
def rank_group(engine,target,refs,pool):
    entries=[];related=[];matrix=[]
    for candidate in pool:
        matched=[];geometric=[];rejected=0
        for ref in refs:
            item={'source':ref['source'],'image':ref['url'],'family':family(ref['source']),'candidate_id':candidate['territory_id'],'candidate_sha256':candidate['sha256']}
            if incompatible(candidate,ref):
                item.update(state='non_overlapping_documented_periods',match_code=None);matrix.append(item);continue
            try:
                metric=engine.visual_compare(candidate['bytes'],ref['bytes'])
                item.update(match_code=metric['match_code'],score=metric['score'],state=metric['state'])
                if metric['match_code']==1:matched.append(item)
                else:
                    try:
                        geo=geometry.compare(candidate['bytes'],ref['bytes']);item['geometry']=geo
                        if geo.get('related'):geometric.append(item)
                    except Exception as exc:item['geometry_error']=str(exc)
                    if metric['match_code']==0:rejected+=1
            except Exception as exc:item['error']=str(exc)
            matrix.append(item)
        base={'territory_id':candidate['territory_id'],'sha256':candidate['sha256'],'candidate_source':candidate.get('source'),'candidate_period':{k:candidate.get(k) for k in ('valid_from','valid_to','documented_adoption_date')}}
        if geometric:related.append({**base,'relationships':geometric,'state':'related_visual_family_not_same_dated_version'})
        if not matched:continue
        families={m['family'] for m in matched if m['family']};source_family=family(candidate.get('source'))
        independent={f for f in families if f!=source_family}
        entries.append({**base,'documentary_families':sorted(families),'distinct_from_candidate_source':sorted(independent),'supporting_links':matched,'negative_comparisons':rejected,'family_count':len(families|({source_family} if source_family and independent else set())),'best_visual_score':max(m['score'] for m in matched)})
    # Rank geometric family evidence, without silently treating it as exact temporal equivalence.
    def geo_order(c):
        strong=[m for m in c['relationships'] if m.get('geometry',{}).get('related')]
        pubs={m['family'] for m in strong if m.get('family') and m['family']!=family(c.get('candidate_source'))}
        highest=max((m['geometry']['consistent_keypoints'] for m in strong),default=0)
        c.update(independent_documentary_families=sorted(pubs),best_consistent_keypoints=highest)
        return len(pubs),highest
    for r in related:geo_order(r)
    related.sort(key=geo_order,reverse=True)
    family_best=related[0] if related else None
    family_conflict=bool(family_best and any(r['territory_id']!=family_best['territory_id'] for r in related))
    family_positive=bool(family_best and family_best['territory_id']==target and family_best['independent_documentary_families'] and not family_conflict)
    entries.sort(key=lambda c:(c['family_count'],len(c['distinct_from_candidate_source']),c['best_visual_score']),reverse=True)
    best=entries[0] if entries else None
    peers=[x for x in entries if best and x['family_count']==best['family_count'] and x['territory_id']!=best['territory_id']]
    state='insufficient_visual_corroboration'
    if best and best['territory_id']==target and best['distinct_from_candidate_source'] and not peers:state='best_supported_territorial_candidate'
    elif best and (best['territory_id']!=target or peers):state='cross_territory_conflict_review'
    elif related:state='geometry_related_variants_require_epoch_review'
    return {'state':state,'candidate_count':len(pool),'documentary_reference_count':len(refs),'positive_candidates':len(entries),'ranked':entries,'related_candidates':related,'geometric_family_match_code':1 if family_positive else None,'preferred_family_candidate_sha256':family_best['sha256'] if family_positive else None,'geometric_cross_territorial_conflict':family_conflict,'comparison_matrix':matrix,
            'preferred_sha256':best['sha256'] if state=='best_supported_territorial_candidate' else None,'territorial_match_code':1 if state=='best_supported_territorial_candidate' else None}
def rank(engine,target,refs,pool):
    # Explicit dated documentary snapshots remain separate from unknown periods.
    groups={}
    for r in refs:groups.setdefault(r.get('documentary_version') or 'undated',[]).append(r)
    if not groups:groups={'undated':[]}
    versions=[]
    for k,group in groups.items():
        ranked=rank_group(engine,target,group,pool)
        versions.append({'documentary_version':k,'reference_images':[{'source':r['source'],'url':r['url'],'sha256':hashlib.sha256(r['bytes']).hexdigest(),'document_published':r.get('document_published'),'archive_capture':r.get('archive_capture'),'valid_from':r.get('valid_from'),'valid_to':r.get('valid_to')} for r in group],**ranked})
    # The top-level result is positive only for corroborated groups, not for the
    # newest rendering by default. Related variants remain in their own groups.
    accepted=[v for v in versions if v['territorial_match_code']==1]
    family_groups=[v for v in versions if v.get('geometric_family_match_code')==1]
    return {'state':'best_supported_territorial_candidate' if accepted else ('geometry_related_variants_require_epoch_review' if any(v['related_candidates'] for v in versions) else 'insufficient_visual_corroboration'),
            'candidate_count':len(pool),'documentary_reference_count':len(refs),'positive_candidates':len({x['sha256'] for v in accepted for x in v['ranked'] if x['territory_id']==target}),
            'documentary_versions':versions,'geometric_family_match_code':1 if family_groups else None,'preferred_family_candidate_sha256':family_groups[0]['preferred_family_candidate_sha256'] if len(family_groups)==1 else None,'preferred_sha256':accepted[0]['preferred_sha256'] if len(accepted)==1 else None,'territorial_match_code':1 if accepted else None,'semantic_recognizer_used':False,'publication_eligible':False}

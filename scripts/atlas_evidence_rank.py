"""Description-first reference tournament: match real pixels, not filenames.
Text grounds the documentary image; visual corroboration ranks the candidates.
A source count is not a probability or proof of independent authorship.
"""
import hashlib,urllib.parse,re
from pathlib import Path

def family(url):
    h=(urllib.parse.urlsplit(url or '').hostname or '').lower().removeprefix('www.')
    if h.endswith('.wikipedia.org'):return 'wikipedia.org'
    if h in ('crwflags.net','crwflags.com'):return 'flags-of-the-world'
    return h

def load_pool(records,ident,limit=40):
    pool=[]
    for k in sorted(records,key=lambda x:(x!=ident,x)):
        for a in records[k].get('assets',[]):
            p=Path('atlas-global')/a.get('path','')
            try:
                if not p.is_file() or not p.resolve().is_relative_to(Path('atlas-global').resolve()):continue
                data=p.read_bytes();sha=hashlib.sha256(data).hexdigest()
                if sha!=a.get('sha256'):continue
                pool.append({'territory_id':k,'sha256':sha,'source':a.get('source'),'bytes':data})
            except (OSError,ValueError):continue
            if len(pool)>=limit:return pool
    return pool

def rank(engine,target,refs,pool):
    entries=[]
    # The historical period/type is not inferred from pixels; distinct dated versions remain separate.
    for candidate in pool:
        matched=[];inconclusive=[];rejected=0
        for ref in refs:
            # Scope already bound to documentary passage, not inferred from URL or filename.
            try:
                metric=engine.visual_compare(candidate['bytes'],ref['bytes'])
                item={'source':ref['source'],'image':ref['url'],'family':family(ref['source']),
                      'match_code':metric['match_code'],'score':metric['score'],'state':metric['state']}
                if metric['match_code']==1:matched.append(item)
                elif metric['match_code']==0:rejected+=1
                else:inconclusive.append(item)
            except Exception as exc:inconclusive.append({'source':ref['source'],'error':str(exc)})
        if not matched:continue
        families={m['family'] for m in matched if m['family']}
        source_family=family(candidate.get('source'))
        # Count the previously stored source only if at least one distinct documentary image corroborates it.
        independent={f for f in families if f!=source_family}
        entries.append({'territory_id':candidate['territory_id'],'sha256':candidate['sha256'],'candidate_source':candidate.get('source'),
                        'documentary_families':sorted(families),'distinct_from_candidate_source':sorted(independent),
                        'supporting_links':matched,'inconclusive':inconclusive,'negative_comparisons':rejected,
                        'family_count':len(families|({source_family} if source_family and independent else set())),
                        'best_visual_score':max(m['score'] for m in matched)})
    entries.sort(key=lambda c:(c['family_count'],len(c['distinct_from_candidate_source']),c['best_visual_score']),reverse=True)
    best=entries[0] if entries else None
    # Candidates only pass when the visual tournament selects the requested territorial ID
    # and corroboration comes from a different publisher family than the candidate's source.
    peers=[x for x in entries if best and x['family_count']==best['family_count'] and x['territory_id']!=best['territory_id']]
    state='insufficient_visual_corroboration'
    if best and best['territory_id']==target and best['distinct_from_candidate_source'] and not peers:state='best_supported_territorial_candidate'
    elif best and (best['territory_id']!=target or peers):state='cross_territory_conflict_review'
    return {'state':state,'candidate_count':len(pool),'documentary_reference_count':len(refs),'positive_candidates':len(entries),'ranked':entries,
            'preferred_sha256':best['sha256'] if state=='best_supported_territorial_candidate' else None,
            'territorial_match_code':1 if state=='best_supported_territorial_candidate' else None,
            'semantic_recognizer_used':False,'publication_eligible':False}

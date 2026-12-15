"""Atlas LAB: resumable territory-first acquisition and verification queue.
No writes to the published flags catalog. An attempted search is not a resolved territory.
"""
import argparse, hashlib, json, re, shutil, subprocess, sys, time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
import atlas_discover_government as engine
import atlas_open_documents as documents

ROOT=Path('atlas-global')
RUN_OUTPUT=Path('atlas-discovery')
ROUTE_GENERATION='ranked-geometric-family-and-dated-versions-v8'

def stamp():return datetime.now(timezone.utc).isoformat()
def read(path,default):
    try:return json.loads(Path(path).read_text())
    except (FileNotFoundError,json.JSONDecodeError):return default
def atomic_json(path,value):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix(path.suffix+'.tmp')
    tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2));tmp.replace(path)
def territory_plan(rows):
    plan=[]
    for r in sorted(rows,key=lambda x:(bool(x.get('existing')),x.get('country') or '',x['id'])):
        plan.append({'id':r['id'],'country':r.get('country'),'name':next(iter(r.get('aliases') or []),r['id']),
                     'iso':r.get('iso'),'qid':r.get('qid'),'coordinates':r.get('coordinates'),
                     'has_catalog_image':bool(r.get('existing'))})
    return plan

def pending_order(plan,records,phase='all',retry=False,priorities=()):
    eligible=[]
    for p in plan:
        if phase=='missing' and p['has_catalog_image']:continue
        if phase=='existing' and not p['has_catalog_image']:continue
        prev=records.get(p['id'])
        if phase=='documentary':
            if prev and prev.get('documentary_generation')==ROUTE_GENERATION:continue
        elif phase=='validation':
            if not prev or prev.get('state') not in ('candidate_acquired','evidence_only') or prev.get('validation_state')=='visual_corroborated':continue
            if prev.get('validation_generation')==ROUTE_GENERATION:continue
        elif prev:
            if prev.get('state') in ('candidate_acquired','visual_match'):continue
            if prev.get('attempts',0)>0 and not retry:continue
            # Retry only after a new strategy has been introduced, or explicitly requeue a failed attempt.
            if prev.get('route_generation')==ROUTE_GENERATION and prev.get('state')!='attempt_failed':continue
            if prev.get('route_generation')==ROUTE_GENERATION and prev.get('generation_attempts',0)>=2:continue
        eligible.append(p)
    # Prioritize some countries without removing the remaining world from the queue.
    groups={code:[p for p in eligible if p['country']==code] for code in priorities}
    front=[]
    for i in range(max((len(g) for g in groups.values()),default=0)):
        for code in priorities:
            if i<len(groups[code]):front.append(groups[code][i])
    ids={p['id'] for p in front}
    return front+[p for p in eligible if p['id'] not in ids]

def verified_staged(item,base,destination):
    """Verify the actual file, never infer acquisition from a reported digest."""
    ident=item.get('territory_id');sha=item.get('sha256');rel=Path(item.get('path') or '')
    if not ident or not re.fullmatch(r'[0-9a-f]{64}',sha or ''):return None
    if rel.parts and rel.parts[0]=='atlas-discovery':rel=Path(*rel.parts[1:])
    if rel.is_absolute() or '..' in rel.parts:return None
    p=base/rel
    if not p.is_file() or not p.resolve().is_relative_to(base.resolve()):return None
    data=p.read_bytes()
    if hashlib.sha256(data).hexdigest()!=sha or len(data)!=item.get('bytes'):return None
    to=destination/ident/(sha+p.suffix.lower());to.parent.mkdir(parents=True,exist_ok=True)
    if not to.exists():to.write_bytes(data)
    if hashlib.sha256(to.read_bytes()).hexdigest()!=sha:return None
    return {**item,'path':str(to.relative_to(ROOT)),'verified_after_copy':True}

def record_stage(item,records,plan_by_id,base,destination):
    if item.get('territory_id') not in plan_by_id:return False
    got=verified_staged(item,base,destination)
    if not got:return False
    ident=got['territory_id'];r=records.setdefault(ident,{'attempts':0})
    refs=r.setdefault('assets',[])
    if not any(x['sha256']==got['sha256'] for x in refs):refs.append(got)
    r.update(state='candidate_acquired',updated=stamp());r.setdefault('validation_state','needs_second_reference')
    return True

def import_seed(seed,records,plan_by_id):
    seed=Path(seed)
    if not seed.exists():return 0
    staged=read(seed/'candidate-assets-manifest.json',[])
    count=sum(record_stage(x,records,plan_by_id,seed,ROOT/'assets') for x in staged)
    print('ATLAS_GLOBAL_SEED',json.dumps({'verified_assets':count}),flush=True)
    return count

def process_batch(path,batch,records,plan_by_id,exit_code,phase='all'):
    selected={p['id'] for p in batch}
    findings=read(path/'candidate-evidence.json',{})
    staged=read(path/'candidate-assets-manifest.json',[])
    for ident in selected:
        r=records.setdefault(ident,{'attempts':0})
        r['attempts']=r.get('attempts',0)+1
        r['generation_attempts']=r.get('generation_attempts',0)+1 if r.get('route_generation')==ROUTE_GENERATION else 1
        r.update(last_attempt=stamp(),exit_code=exit_code,route_generation=ROUTE_GENERATION)
        if phase=='validation':r['validation_generation']=ROUTE_GENERATION
        if r.get('state') not in ('candidate_acquired','visual_match'):
            r['state']='attempted_no_evidence' if exit_code==0 else 'attempt_failed'
    for ident,values in findings.items():
        if ident not in plan_by_id:continue
        r=records.setdefault(ident,{'attempts':0})
        # Evidence can arrive for territories outside the batch from an official national catalog.
        evidence=r.setdefault('evidence',[])
        indexed={x.get('sha256'):x for x in evidence}
        for v in values:
            previous=indexed.get(v.get('sha256'))
            if previous:
                for src in v.get('sources',[]):
                    if src not in previous.setdefault('sources',[]):previous['sources'].append(src)
                for k in ('staged_candidate','visual_comparison','official_visual_comparisons','distinct_official_reference_comparisons','claim','license_reported'):
                    if v.get(k):previous[k]=v[k]
            else:evidence.append(v);indexed[v.get('sha256')]=v
        if r.get('state') not in ('candidate_acquired','visual_match'):
            if plan_by_id[ident]['has_catalog_image'] and any((v.get('visual_comparison') or {}).get('match_code')==1 for v in values):
                r['state']='visual_match'
            elif values:r['state']='evidence_only'
        if any(any(m.get('match_code')==1 for m in v.get('official_visual_comparisons',[])+v.get('distinct_official_reference_comparisons',[])) for v in values):
            r['validation_state']='visual_corroborated'
        r['updated']=stamp()
    for ident,diag in read(path/'gap-diagnostics.json',{}).items():
        if ident in plan_by_id:records.setdefault(ident,{'attempts':0})['diagnostic']=diag
    accepted=sum(record_stage(x,records,plan_by_id,path,ROOT/'assets') for x in staged)
    print('ATLAS_GLOBAL_BATCH',json.dumps({'selected':len(selected),'exit_code':exit_code,'territories_with_evidence':len(findings),'acquired_assets':accepted}),flush=True)
    return accepted

def validate_checkpoint_assets(records):
    for r in records.values():
        if r.get('state')!='candidate_acquired':continue
        good=[]
        for a in r.get('assets',[]):
            rel=Path(a.get('path',''))
            if rel.is_absolute() or '..' in rel.parts:continue
            path=ROOT/rel
            if path.is_file() and path.resolve().is_relative_to(ROOT.resolve()) and hashlib.sha256(path.read_bytes()).hexdigest()==a.get('sha256'):
                good.append(a)
        r['assets']=good
        if not good:
            r['state']='evidence_only';r['attempts']=0;r['integrity_issue']='staged file missing/corrupt; requeue for reacquisition'
def summary(plan,records):
    state=Counter(records.get(r['id'],{}).get('state','pending') for r in plan)
    missing=[r for r in plan if not r['has_catalog_image']]
    unresolved=[r['id'] for r in plan if records.get(r['id'],{}).get('state') not in ('candidate_acquired','visual_match')]
    return {'territories':len(plan),'countries':len({r['country'] for r in plan}),'missing_original':len(missing),
            'existing_original':len(plan)-len(missing),'searched':sum(bool(records.get(r['id'],{}).get('attempts')) for r in plan),
            'new_candidates_acquired':sum(records.get(r['id'],{}).get('state')=='candidate_acquired' for r in missing),
            'missing_without_staged':sum(records.get(r['id'],{}).get('state')!='candidate_acquired' for r in missing),
            'documentary_searched':sum(bool(r.get('documentary_generation')) for r in records.values()),
            'documentary_evidence':sum(r.get('documentary_evidence',{}).get('state')=='documentary_evidence_found' for r in records.values()),
            'documentary_meaning_passages':sum(r.get('documentary_evidence',{}).get('meaning_passages',0) for r in records.values()),'state_counts':dict(state),'unresolved':len(unresolved),'published':0}
def save_gaps(plan,records):
    gaps=[]
    for p in plan:
        if p['has_catalog_image']:continue
        r=records.get(p['id'],{})
        state=r.get('state','pending')
        if state=='candidate_acquired':
            action='confirm_visual_and_dated_semantic_reference' if r.get('validation_state')!='visual_corroborated' else 'verify_meaning_period_and_rights'
        elif state=='pending':action='start_territory_first_discovery'
        elif state=='attempt_failed':action='recover_failed_route_or_retry_after_transient_failure'
        else:action='alternate_independent_source; historical_record_if_inactive; preserve_diagnostic'
        gaps.append({**p,'documentary_state':r.get('documentary_evidence',{}).get('state'),'state':state,'validation_state':r.get('validation_state'),'attempts':r.get('attempts',0),'next_action':action,'diagnostic':r.get('diagnostic'),'absence_of_symbol_proven':False})
    atomic_json(ROOT/'gap-report.json',gaps)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--phase',choices=['all','missing','existing','validation','documentary'],default='all')
    ap.add_argument('--batch-size',type=int,default=8)
    ap.add_argument('--batches',type=int,default=1)
    ap.add_argument('--priority-countries',default='')
    ap.add_argument('--focus-ids',default='',help='explicit territorial recheck after a new source route')
    ap.add_argument('--retry-unresolved',action='store_true')
    ap.add_argument('--seed-dir',default='')
    ap.add_argument('--plan-only',action='store_true')
    ap.add_argument('--batch-timeout',type=int,default=360)
    args=ap.parse_args()
    ROOT.mkdir(exist_ok=True)
    catalog=engine.catalog();full_by_id={r['id']:r for r in catalog};plan=territory_plan(catalog);by_id={p['id']:p for p in plan}
    document_config=read(Path(__file__).with_name('atlas-documentary-sources.json'),{})
    cp=ROOT/'checkpoint.json';records=read(cp,{})
    if not isinstance(records,dict):raise ValueError('invalid checkpoint')
    # Ignore stale IDs but preserve every prior result for identities still in the catalog.
    records={k:v for k,v in records.items() if k in by_id}
    validate_checkpoint_assets(records)
    atomic_json(ROOT/'plan.json',plan)
    if args.seed_dir:import_seed(args.seed_dir,records,by_id)
    atomic_json(cp,records)
    print('ATLAS_GLOBAL_PLAN',json.dumps(summary(plan,records)),flush=True)
    if not args.plan_only:
        focus=list(dict.fromkeys(x.strip() for x in args.focus_ids.split(',') if x.strip()))
        if any(x not in by_id for x in focus):raise ValueError('unknown focus ID')
        for i in range(max(0,min(args.batches,20))):
            priorities=tuple(dict.fromkeys(c.strip().upper() for c in args.priority_countries.split(',') if c.strip()))
            remaining=[by_id[x] for x in focus] if args.focus_ids else pending_order(plan,records,args.phase,args.retry_unresolved,priorities)
            batch=remaining[:max(1,min(24,args.batch_size))]
            if not batch:break
            if focus:focus=focus[len(batch):]
            # Preserve each batch separately; do not overwrite earlier results.
            serial=len(list((ROOT/'batches').glob('batch-*')))+1
            folder=ROOT/'batches'/f'batch-{serial:04d}';folder.parent.mkdir(exist_ok=True)
            if RUN_OUTPUT.exists():raise RuntimeError('previous atlas-discovery output must be archived first')
            print('ATLAS_GLOBAL_START',json.dumps({'batch':serial,'ids':[p['id'] for p in batch],'countries':sorted({p['country'] for p in batch})}),flush=True)
            atomic_json(ROOT/'in-progress.json',{'batch':serial,'ids':[p['id'] for p in batch],'started':stamp()})
            # Independent route never waits for a government server or image import.
            targets=[{**full_by_id[p['id']],**p} for p in batch]
            for t in targets:t['extra_aliases']=document_config.get('extra_aliases',{}).get(t['id'],[])
            if args.phase=='documentary' and i==0:
                targets.extend(document_config.get('historical_probes',[]))
            docs=documents.run(engine,targets,records,document_config)
            for ident,v in docs.items():
                if ident in by_id:
                    target_record=records.setdefault(ident,{'attempts':0})
                    # Retain each dated documentary image and source event across subsequent searches.
                    ledger=target_record.setdefault('documentary_version_ledger',[])
                    events=target_record.setdefault('documentary_chronology',[])
                    for finding in (target_record.get('documentary_evidence',{}),v):
                        for doc in finding.get('documents',[]):
                            for img in doc.get('image_references',[]):
                                if img.get('state')!='retrieved_decoded_reference':continue
                                entry={**img,'document_source':doc['url'],'document_published':img.get('document_published') or doc.get('document_published'),'validity_not_inferred':True}
                                if not any(x.get('sha256')==entry.get('sha256') and x.get('document_source')==entry['document_source'] and x.get('document_published')==entry.get('document_published') for x in ledger):ledger.append(entry)
                        for event in finding.get('chronology',[]):
                            if event.get('source_text_confirmed') and event not in events:events.append(event)
                    target_record.update(documentary_evidence=v,documentary_generation=ROUTE_GENERATION)
                else:
                    atomic_json(ROOT/'historical-documentary'/f'{ident}.json',v)
            atomic_json(cp,records)
            if args.phase=='documentary':
                folder.mkdir()
                atomic_json(folder/'documentary-evidence.json',docs)
                atomic_json(ROOT/'summary.json',summary(plan,records));save_gaps(plan,records)
                (ROOT/'in-progress.json').unlink(missing_ok=True)
                continue
            try:
                proc=subprocess.run([sys.executable,str(Path(__file__).with_name('atlas_discover_government.py')),'--ids',','.join(p['id'] for p in batch)],timeout=max(30,min(900,args.batch_timeout)))
                code=proc.returncode
            except subprocess.TimeoutExpired:code=124;print('ATLAS_GLOBAL_TIMEOUT',serial,flush=True)
            if RUN_OUTPUT.exists():shutil.move(str(RUN_OUTPUT),str(folder))
            else:folder.mkdir()
            atomic_json(folder/'documentary-evidence.json',docs)
            process_batch(folder,batch,records,by_id,code,args.phase)
            atomic_json(cp,records);atomic_json(ROOT/'summary.json',summary(plan,records));save_gaps(plan,records)
            (ROOT/'in-progress.json').unlink(missing_ok=True)
    atomic_json(ROOT/'summary.json',summary(plan,records));save_gaps(plan,records)
    print('ATLAS_GLOBAL_TOTAL',json.dumps(summary(plan,records)),flush=True)
if __name__=='__main__':main()



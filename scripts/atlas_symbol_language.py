"""ATLAS LAB: match visible motifs against independent heraldic descriptions.
The observer is replaceable (human or vision model); text parsing cannot itself see images.
The terms describe geometry/motifs, not the universal meaning of a symbol.
"""
import re, unicodedata

# Canonical motif IDs. Extend with a dictionary/translator without changing the matching logic.
LEXICON={
'circle':('circle','circular','roundness','round shape','círculo','circular','円'),
'overlap':('overlap','overlapping','overlaps','sobreposição','sobrepostos','重なり'),
'katakana_hi':('katakana character of hi','katakana hi','katakana character hi','カタカナのヒ','片仮名のヒ'),
'kakatiya_gate':('kakatiya arch','kakatiya kala thoranam','kakatiya toranam','kakatiya gateway'),
'charminar':('charminar','चारमीनार','చార్మినార్'),
'ashoka_lion_capital':('ashoka symbol','ashoka emblem','ashoka lions','lion capital','ashoka lion capital'),
'hammer':('hammer','martelo','hammer','молот'),
'compass':('compass','compasses','compasso','zirkel','циркуль'),
'grain_wreath':('wreath of wheat','ring of rye','ears of grain','ears of wheat','grain wreath','wheat wreath','wreath of ears','coroa de trigo','ährenkranz'),
'horizontal_stripes':('horizontal stripes','horizontal bands','horizontal faixas','faixas horizontais'),

'anchor':('anchor','âncora','ancla'),
'grapes':('bunch of grapes','grapes','uva','uvas','racimo de uvas'),
'clay_pot':('clay pot','pottery vessel','ceramic vessel','vaso de barro','pote de barro','vasija de barro'),
'quagga':('quagga','cuaga','quaga'),
'bontebok':('bontebok','damaliscus dorcas'),
'table_mountain':('table mountain','montanha da mesa','montaña de la mesa'),
'protea':('protea','proteas','prótea'),
'beaded_headring':('beaded headring','beaded headdress','beaded headband','aro de contas'),
'ostrich_feather':('ostrich feathers','ostrich feather','penas de avestruz'),
'ring':('rings','ring','anéis','anel','anillos','anillo'),
'sable_antelope':('sable antelope','sable antelopes','antílope negro','antílopes negros','antílope sable'),
'antelope':('antelope','antelopes','antílope','antílopes'),
'calabash':('calabash','gourd','cabaça','cabaças','calabaza'),
'sunflower':('sunflower','sunflowers','girassol','girassóis','girasol'),
'horn':('horns','horn','chifres','chifre','cuernos'),
'shield':('shield','escudo'),
'crown':('crown','coronet','coroa','corona'),
'ribbon':('ribbon','riband','scroll','faixa','fita','cinta'),
'motto':('motto','lema'),
'star':('star','stars','estrela','estrelas','estrella'),
'sun':('sun','sol'),
'moon':('moon','lua','luna'),
'eagle':('eagle','águia','águila'),
'lion':('lion','lions','leão','leões','león'),
'horse':('horse','horses','cavalo','caballo'),
'tree':('tree','trees','árvore','árvores','árbol'),
'cross':('cross','cruz'),
'flower':('flower','flowers','flor','flores'),
'mountain':('mountain','mountains','montanha','montañas','montaña'),
'river':('river','rio','río'),
'book':('book','livro','libro'),
'sword':('sword','espada'),
'wheel':('wheel','roda','rueda'),
'red':('red','vermelho','rojo'),
'blue':('blue','azul'),
'green':('green','verde'),
'gold':('gold','golden','ouro','dourado','oro'),
'white':('white','branco','blanco'),
'black':('black','preto','negro'),
}
GENERIC={'shield','crown','ribbon','motto','ring','antelope','horn','flower','mountain','red','blue','green','gold','white','black'}
def normalize(text):
    return ' '.join(re.findall(r'\w+', ''.join(x for x in unicodedata.normalize('NFKD',text.casefold()) if not unicodedata.combining(x))))
def concepts(text):
    n=' '+normalize(text)+' '
    return {k for k,terms in LEXICON.items() if any(' '+normalize(t)+' ' in n for t in terms)}
def compare_language(observation,description):
    observed=concepts(observation);reference=concepts(description)
    specific=observed-GENERIC;matched=observed&reference
    distinctive=matched-GENERIC
    coverage=len(distinctive)/max(len(specific),1)
    # The independent documentary description is evidence about the image; it does not
    # prove that every visible motif has the same meaning or legal status in all periods.
    decision=1 if len(distinctive)>=3 and coverage>=0.6 else 0 if len(specific)>=3 and len(distinctive)==0 else None
    return {'language_match':decision,'visible_motifs':sorted(observed),'reference_motifs':sorted(reference), 'official_motifs':sorted(reference),
            'matched_motifs':sorted(matched),'distinctive_matches':sorted(distinctive),
            'unmatched_visible_motifs':sorted(observed-reference),'specific_coverage':round(coverage,4)}
def tournament(observation,official_descriptions):
    return sorted(({'reference':ident,**compare_language(observation,text)} for ident,text in official_descriptions.items()),
                  key=lambda x:(len(x['distinctive_matches']),x['specific_coverage'],len(x['matched_motifs'])),reverse=True)

# Blazon syntax: terms such as Or and Argent are recognized only when the
# input is explicitly a formal blazon; "or" in an ordinary sentence is not gold.
TINCTURES={'Gules':'red','Azure':'blue','Vert':'green','Argent':'silver','Or':'gold','Sable':'black','Purpure':'purple'}
ORDINARIES={'saltire':'diagonal_cross','chevron':'chevron','pale':'vertical_band','fess':'horizontal_band','bend':'diagonal_band','chief':'upper_field','cross':'cross'}
def parse_blazon(text):
    properties={}
    for token,canonical in TINCTURES.items():
        if re.search(r'\b'+token+r'\b',text):properties.setdefault('tinctures',[]).append(canonical)
    for word,canonical in ORDINARIES.items():
        if re.search(r'\b'+word+r'\b',text,re.I):properties.setdefault('ordinaries',[]).append(canonical)
    match=re.search(r'\bfimbriated\s+('+'|'.join(TINCTURES)+r')\b',text)
    if match:properties['ordinary_border_tincture']=TINCTURES[match[1]]
    if re.search(r'\b(?:in the cent(?:re|er)|centrally)\b',text,re.I):
        props=concepts(text[text.casefold().find('centre'):] if 'centre' in text.casefold() else text)
        properties['central_motif_candidates']=sorted(props-GENERIC)
    return properties
def compare_structure(observed,official):
    """Compare specific spatial properties, rather than global color frequencies."""
    return [{'property':key,'observed':observed[key],'official':value,
             'status':'match' if value==observed[key] else 'review_discrepancy'}
            for key,value in official.items() if key in observed and not isinstance(value,list)]
def evaluate_records(observations,references):
    descriptions={r['territory_id']:r['description'] for r in references}
    by_id={r['territory_id']:r for r in references}
    result=[]
    for observation in observations:
        ranked=tournament(observation['description'],descriptions)
        target=observation['territory_id'];r=by_id.get(target)
        comparison=next((x for x in ranked if x['reference']==target),None)
        best=ranked[0] if ranked else None
        structural=compare_structure(observation.get('properties',{}),parse_blazon(r['blazon'])) if r and r.get('blazon') else []
        result.append({'territory_id':target,'asset_sha256':observation.get('asset_sha256'),
                      'observation_provenance':observation.get('provenance','unverified'),
                      'reference_source':r.get('source') if r else None,
                      'blazon_source':r.get('blazon_source') if r else None,
                      'blind_best':best['reference'] if best else None,'matches_territory':bool(best and best['reference']==target),
                      'motif_comparison':comparison,'structural_comparison':structural,
                      'historical_meaning_evidence':r.get('meanings',{}) if r else {},
                      'meaning_verified_by_image_alone':False,
                      'publication_eligible':False})
    return result

if __name__=='__main__':
    import argparse,json
    from pathlib import Path
    parser=argparse.ArgumentParser(description='Atlas: compare independently observed motifs and documentary descriptions')
    parser.add_argument('--input',required=True,help='JSON: observations[] and references[] with territory_id and independent description')
    parser.add_argument('--output',required=True,help='JSON of evidence keyed by territory ID')
    args=parser.parse_args()
    data=json.loads(Path(args.input).read_text())
    evidence=evaluate_records(data['observations'],data['references'])
    Path(args.output).write_text(json.dumps(evidence,ensure_ascii=False,indent=2))
    print(json.dumps({'territories':len(evidence),'best_matches':sum(x['matches_territory'] for x in evidence),
                      'structural_discrepancies':sum(r['status']=='review_discrepancy' for x in evidence for r in x['structural_comparison'])}))


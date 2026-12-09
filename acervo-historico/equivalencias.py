"""Documented multilingual names; candidate identity is never inferred from translation."""
def expand_terms(query, discovery, languages):
    result = []
    seen = set()
    for qid, entity in discovery.get('claims', {}).items():
        for lang in languages:
            values = [entity.get('labels', {}).get(lang, {})] + entity.get('aliases', {}).get(lang, [])
            for value in values:
                name = value.get('value')
                if not name or (qid, lang, name) in seen:
                    continue
                seen.add((qid, lang, name))
                result.append({'text':name,'language':lang,'entity':qid,'source':'https://www.wikidata.org/wiki/'+qid,'status':'candidate'})
    return result

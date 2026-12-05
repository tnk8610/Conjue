import csv
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')
PERSONS = ['je', 'tu', 'il', 'nous', 'vous', 'ils']
MODES = {
    'indicatif': ('indicative_', {'présent':'present','passé composé':'passe_compose','imparfait':'imparfait','plus-que-parfait':'plus_que_parfait','futur simple':'futur_simple','futur antérieur':'futur_anterieur','passé simple':'passe_simple','passé antérieur':'passe_anterieur'}),
    'conditionnel': ('conditional_', {'présent':'present','passé':'past','passé première forme':'past','passé 1re forme':'past','passé 1ère forme':'past','passé (1re forme)':'past','passé (1ère forme)':'past','passé (première forme)':'past'}),
    'subjonctif': ('subjunctive_', {'présent':'present','passé':'past','imparfait':'imparfait','plus-que-parfait':'plus_que_parfait'}),
    'impératif': ('imperative_', {'présent':'present'}),
    'participe': ('', {'présent':'present_participle','participe présent':'present_participle'}),
}

def norm(s):
    return unicodedata.normalize('NFC', str(s)).strip().lower().replace('’', "'").replace('‘', "'")

def rows(path, delimiter=','):
    with path.open(encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f, delimiter=delimiter)

def expected(key):
    return ['tu','nous','vous'] if key == 'imperative_present' else ['form'] if key == 'present_participle' else PERSONS

def person(p):
    p = norm(p or '')
    p = re.sub(r"^qu(?:e\s+|')", '', p)
    aliases = {"j'":'je','elle':'il','on':'il','elles':'ils','il/elle':'il','ils/elles':'ils','il / elle':'il','ils / elles':'ils','il, elle':'il','ils, elles':'ils'}
    return aliases.get(p,p)

def values(raw):
    if not isinstance(raw, str):
        return []
    raw = raw.strip()
    if not raw or raw.lower() in {'-','–','—','−','…','...','n/a','non usité','inexistant'}:
        return []
    return [raw]

def verb_group(v):
    raw = v.get("groupe")
    if norm(v["verbe"]) in {"être", "avoir"}:
        return 3
    if type(raw) is int and raw in (1, 2, 3):
        return raw
    if isinstance(raw, str) and raw.strip() in {"1", "2", "3"}:
        return int(raw)
    return None

def convert_verb(v, level, meaning, unknown):
    word = v['verbe']
    conj, people, texts = {}, {}, {}
    past = ''
    h_elision = None
    for mode in v['modes']:
        m = norm(mode['mode'])
        for tense in mode['temps']:
            t = norm(tense['nom'])
            if m == 'participe' and t in {'passé','participe passé'}:
                for f in tense['formes']:
                    vals = values(f.get('valeur'))
                    if vals:
                        past = vals[0]; break
            prefix, mapping = MODES.get(m, ('', {}))
            if t not in mapping:
                unknown.add((m,t)); continue
            k = prefix + mapping[t]
            buckets = {p: [] for p in expected(k)}
            spoken = {}
            for f in tense['formes']:
                p = person(f.get('pronom'))
                vals = values(f.get('valeur'))
                if not vals: continue
                if k == 'present_participle': p = 'form'
                if k == 'imperative_present' and p not in buckets:
                    text = norm(f.get('texte',''))
                    for suffix, subject in [('-toi','tu'),('-nous','nous'),('-vous','vous')]:
                        if text.endswith(suffix): p = subject; break
                if p not in buckets:
                    unknown.add((k, 'pronom='+str(f.get('pronom')))); continue
                for val in vals:
                    if val not in buckets[p]: buckets[p].append(val)
                if p not in spoken and isinstance(f.get("texte"), str): spoken[p] = f["texte"].strip()
                if k == 'indicative_present' and p == 'je' and norm(vals[0]).startswith('h'):
                    h_elision = norm(f.get('texte','')).startswith("j'")
            ps = [p for p in buckets if buckets[p]]
            if ps and k not in conj:
                conj[k] = [buckets[p] for p in ps]; people[k] = ps; texts[k] = [spoken.get(p, "") for p in ps]
    return dict(id=norm(word), infinitive=word, meaning=meaning, level=level, group=verb_group(v), auxiliary=v.get('auxiliaire',''), pastParticiple=past, conjugations=conj, persons=people, texts=texts, hElision=h_elision)

def build(root=ROOT):
    data = root/'data'
    lex = data/'flelex'/'FleLex_TT_Beacco.tsv'
    words = {}
    for row in rows(lex, '\t'):
        if row['tag'] != 'VER' or row['level'] not in LEVELS: continue
        key = norm(row['word'])
        if key in words and words[key] != row['level']: raise ValueError(f'Conflicting levels: {key}')
        words[key] = row['level']
    translations = {}
    for level in LEVELS:
        found = set()
        for row in rows(data/'translations'/f'translations-{level}.csv'):
            key = norm(row['infinitive']); meaning = row['meaning'].strip()
            if key in found or not meaning or words.get(key) != level: raise ValueError(f'Invalid translation: {level}: {key}')
            found.add(key); translations[key] = meaning
        missing = {k for k,l in words.items() if l==level} - found
        if missing: raise ValueError(f'Missing translations {level}: {sorted(missing)}')
    source = {}
    for letter in 'abcdefghijklmnopqrstuvwxyz':
        path = data/'conjugaison-app'/f'conjugaisons-{letter}.json'
        obj = json.loads(path.read_text(encoding='utf-8-sig'))
        if len(obj['verbes']) != obj['nombre_verbes']: raise ValueError(f'Count mismatch: {path}')
        for v in obj['verbes']:
            key = norm(v['verbe'])
            if key in source and source[key] != v: raise ValueError(f'Duplicate conjugation: {key}')
            source[key] = v
    out=[]; missing=[]; empty=[]; unknown=set(); invalid_groups=[]
    for word, level in words.items():
        if word not in source:
            missing.append((word,level)); continue
        if verb_group(source[word]) is None:
            invalid_groups.append((word,level,source[word].get('groupe'))); continue
        v=convert_verb(source[word],level,translations[word],unknown)
        if not v['conjugations']: empty.append((word,level)); continue
        out.append(v)
    if not out: raise ValueError('No matching verbs')
    out.sort(key=lambda v:(LEVELS.index(v['level']),v['infinitive']))
    report={'source_verbs':len(source),'flelex_verbs':len(words),'matched_verbs':len(out),'questions':sum(len(v['conjugations']) for v in out),'levels':{l:sum(v['level']==l for v in out) for l in LEVELS},'groups':{str(g):sum(v['group']==g for v in out) for g in (1,2,3)},'invalid_groups':invalid_groups,'unmatched':missing,'no_supported_forms':empty,'unmapped_labels':sorted(unknown)}
    dest=root/'src'/'verbs.json'; tmp=dest.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8'); tmp.replace(dest)
    (data/'build-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'{len(out)} verbs, {report["questions"]} questions; unmatched: {len(missing)}, no supported forms: {len(empty)}, invalid groups: {len(invalid_groups)}')
    print('Report: data/build-report.json')
    return report

if __name__ == '__main__': build()

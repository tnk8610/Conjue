import csv,json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
keys=['indicative_present','indicative_passe_compose','indicative_imparfait','indicative_plus_que_parfait','indicative_futur_simple','indicative_futur_anterieur','indicative_passe_simple','indicative_passe_anterieur','conditional_present','conditional_past','subjunctive_present','subjunctive_past','subjunctive_imparfait','subjunctive_plus_que_parfait','imperative_present','present_participle']
def persons(k): return ['tu','nous','vous'] if k=='imperative_present' else ['form'] if k=='present_participle' else ['je','tu','il','nous','vous','ils']
cols=['動詞','難易度','日本語訳','種類','助動詞','過去分詞']+[f'{k}_{p}' for k in keys for p in persons(k)]
def convert(source):
 out=[]; seen=set()
 with open(source,encoding='utf-8-sig',newline='') as f:
  reader=csv.DictReader(f)
  if not set(cols)<=set(reader.fieldnames or []): raise ValueError('Missing columns')
  for row in reader:
   v=row['動詞'].strip(); level=row['難易度']; typ=row['種類']; aux=row['助動詞']
   if not v or v in seen or level not in ['基本','初級','中級1','中級2','上級'] or typ not in ['er','ir','re','irregular'] or aux not in ['avoir','être']: raise ValueError(f'Invalid row: {v}')
   seen.add(v); conj={}
   for k in keys:
    fields=[row[f'{k}_{p}'].strip() for p in persons(k)]
    if any(fields) and not all(fields): raise ValueError(f'Incomplete table: {v} {k}')
    if all(fields):
     conj[k]=[[x.strip() for x in field.split('|') if x.strip()] for field in fields]
     if not all(conj[k]): raise ValueError(f'Empty answer: {v} {k}')
   if not conj: raise ValueError(f'No conjugations: {v}')
   out.append(dict(id=v,infinitive=v,meaning=row['日本語訳'],level=level,type=typ,auxiliary=aux,pastParticiple=row['過去分詞'],conjugations=conj))
 (root/'src/verbs.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print(f'{len(out)} verbs, {sum(len(v["conjugations"]) for v in out)} questions')
if __name__=='__main__': convert(Path(sys.argv[1]) if len(sys.argv)>1 else root/'data/verbs.csv')

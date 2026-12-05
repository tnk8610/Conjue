export const groups = [
 ['直説法', [['indicative_present','現在'],['indicative_passe_compose','複合過去'],['indicative_imparfait','半過去'],['indicative_plus_que_parfait','大過去'],['indicative_futur_simple','単純未来'],['indicative_futur_anterieur','前未来'],['indicative_passe_simple','単純過去'],['indicative_passe_anterieur','前過去']]],
 ['条件法',[['conditional_present','現在'],['conditional_past','過去']]],
 ['接続法',[['subjunctive_present','現在'],['subjunctive_past','過去'],['subjunctive_imparfait','半過去'],['subjunctive_plus_que_parfait','大過去']]],
 ['命令法',[['imperative_present','現在']]],['分詞',[['present_participle','現在分詞']]]
] as const;
export const tenses=groups.flatMap(([g,ts])=>ts.map(([id,n])=>({id,name:g==='分詞'?n:g+n,group:g})));
export const levels=['A1','A2','B1','B2','C1','C2','苦手'];
export const verbGroups=[1,2,3] as const;
export const practiceCategories=[...levels,'カスタム練習','指定動詞の練習'];
export type VerbGroup=typeof verbGroups[number];
export type Verb={id:string;infinitive:string;meaning:string;level:string;group:VerbGroup;auxiliary:string;pastParticiple:string;persons?:Record<string,string[]>;texts?:Record<string,string[]>;hElision?:boolean|null;conjugations:Record<string,string[][]>};
export type Question={id:string;verbId:string;infinitive:string;meaning:string;level:string;group:VerbGroup;tense:string;solutions:string[][];personKeys?:string[];texts?:string[];hElision?:boolean|null};
export type Settings={selectedLevels?:string[];selectedVerbs?:string[];verbGroups:VerbGroup[];tenses:string[];count:number;countType?:'fixed'|'all';mode:'random'|'cycle'};
export type Result={id:string;question:Question;answers:string[];correct:boolean[];date:string};
export type Session={id:string;category:string;settings:Settings;questions:Question[];index:number;answers:string[];results:Result[];draftAnswers?:string[];retry:boolean;finished:boolean};
export function defaults():Settings{return {selectedLevels:['A1','A2'],selectedVerbs:[],verbGroups:[...verbGroups],tenses:['indicative_present'],count:5,countType:'fixed',mode:'random'}}
export function questionsFrom(verbs:Verb[]):Question[]{return verbs.flatMap(v=>Object.entries(v.conjugations).filter(([t,a])=>tenses.some(x=>x.id===t)&&a.length>0&&a.length<=fieldCount(t)&&(v.persons?.[t]?.length===a.length||a.length===fieldCount(t))&&a.every(x=>x.length&&x.every(y=>typeof y==='string'&&y.trim()))).map(([tense,solutions])=>({id:`${v.id}:${tense}`,verbId:v.id,infinitive:v.infinitive,meaning:v.meaning,level:v.level,group:v.group,tense,solutions,personKeys:v.persons?.[tense],texts:v.texts?.[tense],hElision:v.hElision})));}
export function fieldCount(t:string){return t==='imperative_present'?3:t==='present_participle'?1:6}
export function candidates(all:Question[],category:string,s:Settings,weak:string[]){return all.filter(q=>(category==='苦手'?weak.includes(q.id):category==='カスタム練習'?s.selectedLevels?.includes(q.level):category==='指定動詞の練習'?s.selectedVerbs?.includes(q.verbId):q.level===category)&&s.tenses.includes(q.tense)&&(category==='指定動詞の練習'||s.verbGroups.includes(q.group)))}
export function shuffle<T>(items:T[],rng=Math.random):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
export function validCount(n:number){return Number.isSafeInteger(n)&&n>0&&n<=0xffffffff;}
export function plannedCount(pool:Question[],s:Settings,checks:string[]){
 if(!pool.length)return 0;
 const checked=new Set(checks),remaining=s.mode==='cycle'?pool.filter(q=>!checked.has(q.id)).length:pool.length;
 const available=remaining||pool.length;
 if(s.countType==='all')return available;
 if(!validCount(s.count))return 0;
 return s.mode==='cycle'?Math.min(s.count,available):s.count;
}
export function draw(pool:Question[],s:Settings,checks:string[],rng=Math.random){
 const count=plannedCount(pool,s,checks);
 if(!count)return {questions:[],checks:[...checks]};
 if(s.mode==='random')return {questions:s.countType==='all'?shuffle(pool,rng):shuffle(Array.from({length:count},()=>pool[Math.floor(rng()*pool.length)]),rng),checks:[...checks]};
 const checked=new Set(checks);let remaining=pool.filter(q=>!checked.has(q.id));let updated=[...checks];
 if(!remaining.length){const ids=new Set(pool.map(q=>q.id));updated=checks.filter(id=>!ids.has(id));remaining=pool;}
 return {questions:shuffle(remaining,rng).slice(0,count),checks:updated};
}
export function normalize(s:string){return s.normalize('NFC').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/\s+/g,' ')}
export function grade(q:Question,answers:string[]){return q.solutions.map((forms,i)=>!!normalize(answers[i]||'')&&forms.some(f=>normalize(f)===normalize(answers[i])))}
export function label(t:string){return tenses.find(x=>x.id===t)?.name||t}
// Aspirated h in common verb stems; extend with the vocabulary as needed.
const aspiratedH=/^(?:haï|hai(?:s|t|ss|r)|ha(?:ch|let|l[eo]n|mp|nt|pp|cel|rd|rpon|t|uss|vr)|henn|heurt|hiss|ho(?:ch|ng|nt|quet|rl|uss)|hu(?:ch|l|r))/i;
export function elidesJe(answer:string){const a=answer.trim().normalize('NFC');return /^[aàâäæeéèêëiîïoôöœuùûüyÿ]/i.test(a)||(/^h/i.test(a)&&!aspiratedH.test(a));}
export function persons(q:Question,answers:string[]=[]){if(q.tense==='present_participle')return [''];const keys=q.personKeys||(q.tense==='imperative_present'?['tu','nous','vous']:['je','tu','il','nous','vous','ils']);return keys.map((p,i)=>{const a=(answers[i]||'').trim();const elide=/^h/i.test(a)&&q.hElision!=null?q.hElision:elidesJe(a);const subject=p==='je'&&elide?"j'":p;return q.tense.startsWith('subjunctive')?(p==='il'||p==='ils'?'qu’'+subject:'que '+subject):subject;});}
export function copyTail(source:string,target:string){const parts=source.trim().split(/[\s'’‘]+/u).filter(Boolean);const tail=parts.at(-1);if(!tail||/[\s'’‘]$/.test(source.trim()))return target;return target+(!target||/[\s'’‘]$/.test(target)?'':' ')+tail;}
export function totals(results:Result[]){return results.reduce((a,r)=>({correct:a.correct+r.correct.filter(Boolean).length,total:a.total+r.correct.length}),{correct:0,total:0})}

export function spokenForm(q:Question,i:number){const source=q.texts?.[i];if(source)return source;const f=q.solutions[i][0];if(q.tense==='imperative_present'||q.tense==='present_participle')return f;const a=q.solutions.map(x=>x[0]);const p=persons(q,a)[i];return p+(p.endsWith("'" )||p.endsWith("’")?'':' ')+f;}

// Results are a contiguous, immutable prefix; only the first ungraded question has a draft.
export function moveSession(session:Session,delta:-1|1):Session {
 const frontier=Math.min(session.results.length,session.questions.length-1);
 const target=session.index+delta;
 if(session.finished||target<0||target>frontier||target>=session.questions.length)return session;
 const draft=session.index===session.results.length?[...session.answers]:session.draftAnswers??[];
 return {...session,index:target,answers:[...(session.results[target]?.answers??draft)],draftAnswers:target===session.results.length?undefined:draft};
}

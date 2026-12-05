import {defaults,practiceCategories,verbGroups,type Settings,type Session,type Result} from './domain';
export type State={version:1;accentOpen?:boolean;audioRate?:number;settings:Record<string,Settings>;checks:Record<string,string[]>;weak:string[];session:Session|null;history:Result[];completed:string[]};
const KEY='conjugue-state-v1';
export const fresh=():State=>({version:1,settings:Object.fromEntries(practiceCategories.map(l=>[l,defaults()])),checks:{},weak:[],session:null,history:[],completed:[]});
export function cleanSettings(s:Settings):Settings{return {selectedLevels:s.selectedLevels??['A1','A2'],selectedVerbs:s.selectedVerbs??[],verbGroups:Array.isArray(s.verbGroups)?verbGroups.filter(g=>s.verbGroups.includes(g)):[...verbGroups],tenses:s.tenses,count:s.count,mode:s.mode}}
export function load():State{try{const raw=localStorage.getItem(KEY);if(raw){const s=JSON.parse(raw);if(s.version===1)return {...fresh(),...s,checks:{...s.checks,'all-levels':s.checks?.['all-levels']??[...new Set(practiceCategories.filter(l=>l!=='苦手').flatMap(l=>s.checks?.[l]||[]))]},settings:Object.fromEntries(practiceCategories.map(l=>[l,cleanSettings({...defaults(),...s.settings?.[l]})])),session:s.session&&practiceCategories.includes(s.session.category)?{...s.session,settings:cleanSettings({...defaults(),...s.session.settings})}:null}}}catch{}return fresh()}
export function save(s:State){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
export async function persist(){try{if(navigator.storage?.persist)await navigator.storage.persist()}catch{}}

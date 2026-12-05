import {defaults,levels,verbGroups,type Settings,type Session,type Result} from './domain';
export type State={version:1;settings:Record<string,Settings>;checks:Record<string,string[]>;weak:string[];session:Session|null;history:Result[];completed:string[]};
const KEY='conjugue-state-v1';
export const fresh=():State=>({version:1,settings:Object.fromEntries(levels.map(l=>[l,defaults()])),checks:{},weak:[],session:null,history:[],completed:[]});
export function cleanSettings(s:Settings):Settings{return {verbGroups:Array.isArray(s.verbGroups)?verbGroups.filter(g=>s.verbGroups.includes(g)):[...verbGroups],tenses:s.tenses,count:s.count,mode:s.mode}}
export function load():State{try{const raw=localStorage.getItem(KEY);if(raw){const s=JSON.parse(raw);if(s.version===1)return {...fresh(),...s,settings:Object.fromEntries(levels.map(l=>[l,cleanSettings({...defaults(),...s.settings?.[l]})])),session:s.session&&levels.includes(s.session.category)?{...s.session,settings:cleanSettings({...defaults(),...s.session.settings})}:null}}}catch{}return fresh()}
export function save(s:State){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
export async function persist(){try{if(navigator.storage?.persist)await navigator.storage.persist()}catch{}}

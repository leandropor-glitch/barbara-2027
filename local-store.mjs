export const KEY='barbara.local.workspace.v1';
export const empty=()=>({version:1,rooms:[],scenes:[],routines:[],notes:[],name:'Minha casa'});
export function valid(s){return !!s&&s.version===1&&['rooms','scenes','routines','notes'].every(k=>Array.isArray(s[k])&&s[k].length<=500&&s[k].every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.length<=100&&typeof x.detail==='string'&&x.detail.length<=2000))&&typeof s.name==='string';}
export function read(storage){try{const s=JSON.parse(storage.getItem(KEY));return valid(s)?s:empty();}catch{return empty();}}
export function save(storage,s){if(!valid(s))throw Error('Dados inválidos.');storage.setItem(KEY,JSON.stringify(s));return s;}
export function put(s,kind,item){if(!['rooms','scenes','routines','notes'].includes(kind))throw Error('Tipo inválido.');const next=structuredClone(s),i=next[kind].findIndex(x=>x.id===item.id);if(i<0)next[kind].push(item);else next[kind][i]=item;if(!valid(next))throw Error('Preencha nome e detalhes válidos.');return next;}
export function remove(s,kind,id){if(!['rooms','scenes','routines','notes'].includes(kind))throw Error('Tipo inválido.');const next=structuredClone(s);next[kind]=next[kind].filter(x=>x.id!==id);return next;}

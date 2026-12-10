const normalized=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
const clean=s=>s.trim().replace(/^["“]|["”]$/g,'').trim();
export function parseHouseRequest(text,state){
 const input=text.trim().replace(/[.!?]+$/,'');let m;
 function find(list,name){const matches=list.filter(x=>normalized(x.name)===normalized(clean(name)));if(matches.length!==1)throw new Error(matches.length?'Nome ambíguo. Use a edição na tela.':'Nome não encontrado: '+clean(name));return matches[0];}
 if((m=input.match(/^(?:criar|crie|adicionar|adicione) (?:o )?(?:pavimento|piso) (.+)$/i)))return {op:'add_floor',name:clean(m[1])};
 if((m=input.match(/^(?:criar|crie|adicionar|adicione) (?:o )?ambiente (.+) no (?:pavimento|piso) (.+)$/i)))return {op:'add_room',name:clean(m[1]),floorId:find(state.floors,m[2]).id};
 if((m=input.match(/^(?:renomear|renomeie) (?:o )?(pavimento|piso|ambiente) (.+) para (.+)$/i)))return {op:'rename',id:find(m[1].toLowerCase()==='ambiente'?state.rooms:state.floors,m[2]).id,name:clean(m[3])};
 if((m=input.match(/^(?:mover|mova) (?:o )?ambiente (.+) para (?:o )?(?:pavimento|piso) (.+)$/i)))return {op:'move_room',id:find(state.rooms,m[1]).id,floorId:find(state.floors,m[2]).id};
 if((m=input.match(/^(?:mover|mova) (?:o )?(?:pavimento|piso) (.+) antes (?:do|de) (?:pavimento |piso )?(.+)$/i)))return {op:'move_floor',id:find(state.floors,m[1]).id,beforeId:find(state.floors,m[2]).id};
 throw new Error('Pedido não reconhecido. Use um dos exemplos ou edite na tela.');
}
export function describeCommand(c,s){const name=id=>[...s.floors,...s.rooms].find(x=>x.id===id)?.name||id;
 return c.op==='add_floor'?`Criar pavimento “${c.name}”`:c.op==='add_room'?`Criar ambiente “${c.name}” em “${name(c.floorId)}”`:c.op==='rename'?`Renomear “${name(c.id)}” para “${c.name}”`:c.op==='move_room'?`Mover “${name(c.id)}” para “${name(c.floorId)}”`:c.op==='move_floor'?`Mover “${name(c.id)}” antes de “${name(c.beforeId)}”`:'Revisar edição';}

// Felyx tool contract, with Bárbara authentication and tenant isolation on the server.
const REMOTE = new Set(['memoria','favoritos','ambientes','automacoes','estado_casa','clima','dados_do_cumprimento','avisar_falha']);
export function isFelyxTool(name,args={}) {
  return REMOTE.has(name) || name === 'abrir_tela' || (name === 'controlar_casa' && typeof args.dispositivo === 'string');
}
export async function dispatchFelyxTool(api,name,args={},navigate=defaultNavigate) {
  if (!isFelyxTool(name,args)) throw Error('Ferramenta não permitida.');
  if (name === 'abrir_tela') {
    if (!['home','dashboard','ambientes'].includes(args.tela)) throw Error('Tela inválida.');
    navigate(args.tela); return {ok:true,tela:args.tela};
  }
  const data=await api('/barbara/api/ia/ferramenta','POST',{name,args});
  if (!data || typeof data !== 'object') throw Error('Resposta inválida da ferramenta.');
  const result=data.result ?? data;
  if(name==='ambientes' && ['criar','renomear','excluir'].includes(args.operacao) && result?.ok===true && result?.saved===true && Number.isInteger(result.revision) && result.revision>0){
    globalThis.dispatchEvent?.(new CustomEvent('barbara:structure-changed',{detail:{source:'voice',tool:name,operation:args.operacao,revision:result.revision}}));
  }
  return result;
}
function defaultNavigate(tela) {
  const hud=document.getElementById('hud');
  if (tela==='home' && hud) {hud.dataset.tab='home'; return;}
  const hash=tela==='ambientes'?'casa4d':tela==='home'?'barbara':'geral';
  if (document.getElementById('houseControlStatus')) location.hash=hash;
  else location.assign('/app-barbara/#'+hash);
}

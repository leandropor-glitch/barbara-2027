import {parseHouseRequest,describeCommand} from './house-speech.mjs';
/* Isolated module: authenticated organization only; never triggers a house action. */
export async function init({root, request = api, getProfile = async () => api('/barbara/api/ia/perfil')} = {}) {
  if (!root) throw new Error('house_root_required');
  let state, error = '', busy = false, spokenText = '', proposal = null, speechStatus = '';
  let recognition=null;
  const el = (tag, text, attrs = {}) => {const n=document.createElement(tag); if(text)n.textContent=text; Object.assign(n,attrs);return n;};
  const act = (text, fn) => {const b=el('button',text,{type:'button',disabled:busy});b.addEventListener('click',()=>run(fn));return b;};
  async function run(fn){if(busy)return;busy=true;render();try{await fn();error='';}catch(e){error=e.message;}finally{busy=false;render();}}
  const save = async command => {state=await request('/barbara/api/casa/editar',{method:'POST',body:{revision:state.revision,confirmed:true,command}});};
  function nameForm(parent,title,initial,submit){const f=el('form'),l=el('label',title+' '),i=el('input',null,{value:initial,maxLength:100,required:true});l.append(i);f.append(l,el('button','Salvar',{type:'submit',disabled:busy}));f.addEventListener('submit',e=>{e.preventDefault();run(()=>submit(i.value));});parent.append(f);}
  function render(){
    root.replaceChildren(el('h2','Minha Casa'));
    if(error)root.append(el('p',error,{role:'alert'}));
    if(!state){root.append(el('p','Carregando sua casa…'));return;}
    root.append(el('p','Organize pavimentos, ambientes, cenas e dispositivos da sua conta. Esta edição não aciona aparelhos.'));
    root.append(act('Importar cenas e dispositivos',async()=>{state=await request('/barbara/api/casa/importar',{method:'POST',body:{revision:state.revision,confirmed:true}});}));
    const voice=el('section',null,{className:'house-edit-voice'}),title=el('h3','Editar por voz ou texto'),input=el('textarea',null,{value:spokenText,placeholder:'Criar ambiente Cinema no pavimento Cobertura',maxLength:500});
    input.setAttribute('aria-label','Pedido de edição da casa');input.addEventListener('input',()=>{spokenText=input.value;proposal=null;});
    voice.append(title,input,el('p','Exemplos: criar pavimento Cobertura; criar ambiente Cinema no pavimento Cobertura; renomear ambiente Cinema para Sala de filmes; mover ambiente Cinema para pavimento Térreo; mover pavimento Cobertura antes de Térreo.'));
    const Speech=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
    const dictate=el('button',recognition?'Ouvindo…':'Ditar pedido',{type:'button',disabled:busy||!!recognition||!Speech});
    dictate.addEventListener('click',()=>{
      if(!Speech||recognition)return;
      recognition=new Speech();recognition.lang='pt-BR';recognition.continuous=false;recognition.interimResults=false;
      recognition.onresult=e=>{spokenText=e.results[0][0].transcript;proposal=null;speechStatus='Ditado recebido. Revise o texto e toque em Preparar edição.';};
      recognition.onerror=e=>{speechStatus=e.error==='not-allowed'?'Microfone não autorizado. Você pode escrever o pedido.':'Ditado indisponível neste navegador. Escreva o pedido.';};
      recognition.onend=()=>{recognition=null;render();};
      try{recognition.start();speechStatus='Ouvindo. O ditado apenas preenche o pedido.';render();}catch{recognition=null;speechStatus='Não foi possível iniciar o ditado. Escreva o pedido.';render();}
    });
    voice.append(dictate,el('p',speechStatus||(Speech?'Ditado disponível neste navegador; depende da permissão de microfone e do serviço de reconhecimento do navegador.':'Ditado não disponível neste navegador, inclusive versões do Safari sem suporte. Use o texto abaixo.')));
    const preview=el('button','Preparar edição',{type:'button',disabled:busy});preview.addEventListener('click',()=>{try{proposal={command:parseHouseRequest(spokenText,state),revision:state.revision};error='';}catch(e){error=e.message;proposal=null;}render();});voice.append(preview);
    if(proposal){voice.append(el('p',describeCommand(proposal.command,state)));const confirm=el('button','Confirmar edição',{type:'button',disabled:busy});confirm.addEventListener('click',()=>run(async()=>{if(proposal.revision!==state.revision)throw new Error('A casa mudou. Prepare o pedido novamente.');const command=proposal.command;proposal=null;await save(command);spokenText='';}));voice.append(confirm);const cancel=el('button','Cancelar',{type:'button'});cancel.onclick=()=>{proposal=null;render();};voice.append(cancel);}
    root.append(voice);
    nameForm(root,'Novo pavimento','',name=>save({op:'add_floor',name}));
    for(const floor of state.floors){
      const section=el('section',null,{className:'house-floor'});const rooms=state.rooms.filter(r=>r.floorId===floor.id);section.append(el('h3',floor.name),el('span',rooms.length+' ambiente(s)',{className:'house-count'}));const pills=el('div',null,{className:'house-room-pills'});for(const r of rooms){const count=state.assignments.filter(a=>a.roomId===r.id).length;const pill=el('button',r.name+' · '+count,{type:'button'});pill.addEventListener('click',()=>document.getElementById('house-room-'+r.id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'}));pills.append(pill)}section.append(pills);
      nameForm(section,'Nome do pavimento',floor.name,name=>save({op:'rename',id:floor.id,name}));
      nameForm(section,'Novo ambiente','',name=>save({op:'add_room',floorId:floor.id,name}));
      for(const room of state.rooms.filter(r=>r.floorId===floor.id)){
        const area=el('section',null,{className:'house-room',id:'house-room-'+room.id});const assignments=state.assignments.filter(a=>a.roomId===room.id);area.append(el('h4',room.name),el('span',assignments.length+' dispositivo(s) ou cena(s)',{className:'house-count'}));if(!assignments.length)area.append(el('p','Nenhum dispositivo neste ambiente ainda.',{className:'house-empty'}));nameForm(area,'Nome do ambiente',room.name,name=>save({op:'rename',id:room.id,name}));
        for(const a of state.assignments.filter(a=>a.roomId===room.id))nameForm(area,'Nome do dispositivo ou cena',a.name,name=>save({op:'assign',entityId:a.entityId,roomId:room.id,name}));
        section.append(area);
      }
      root.append(section);
    }
    if(!state.catalog.length)root.append(el('p','Nenhum dispositivo importado. Conecte sua casa e importe o catálogo.'));
    for(const entity of state.catalog){
      const f=el('form'),l=el('label',entity.name+' ('+entity.kind+') '),select=el('select',null,{required:true});select.append(el('option','Escolha o ambiente',{value:''}));
      for(const room of state.rooms){const floor=state.floors.find(f=>f.id===room.floorId);select.append(el('option',floor.name+' › '+room.name,{value:room.id}));}
      select.value=state.assignments.find(a=>a.entityId===entity.id)?.roomId||'';l.append(select);f.append(l,el('button','Associar',{type:'submit',disabled:busy||!state.rooms.length}));f.addEventListener('submit',e=>{e.preventDefault();run(()=>save({op:'assign',entityId:entity.id,roomId:select.value,name:state.assignments.find(a=>a.entityId===entity.id)?.name||entity.name}));});root.append(f);
    }
  }
  try{state=await request('/barbara/api/casa/estrutura');}catch(e){error=e.message;}render();
  // Caller supplies recognized structured command; preview + explicit confirmation are mandatory.
  return {async previewVoice(command){
    if(!['add_floor','add_room','rename','assign','move_room','move_floor'].includes(command?.op))throw new Error('unsupported_command');
    const copy=structuredClone(command),revision=state?.revision;
    return {command:copy,async confirm(){if(state.revision!==revision)throw new Error('revision_conflict');await run(()=>save(copy));}};
  }, async mountCasa4D(container){
    container.replaceChildren(el('h2','Casa 4D'));
    try{const p=await getProfile();if(p.plano!=='Full'){container.append(el('p','Casa 4D disponível no plano Top.'));return;}
      const a=el('a','Enviar planta e editar Casa 4D',{href:'/app-barbara/casa4d/'});container.append(a,el('p','Abra o editor para revisar a planta, os ambientes e o posicionamento. As propostas precisam da sua confirmação.'));
    }catch(e){container.append(el('p',e.message,{role:'alert'}));}
  }};
}
async function api(path,{method='GET',body}={}){
  const response=await fetch(path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Não foi possível carregar sua casa.');return result;
}

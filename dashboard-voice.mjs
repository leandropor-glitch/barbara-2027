import './inicio.js?v=entrada20261202';
import {LiveSession} from './voice-runtime/live.mjs?v=recipes20261202';
import {confirmCommand, actionLabel} from './voice-runtime/control.mjs';

const mic = document.getElementById('dashboardMic');
const status = document.getElementById('dashboardVoiceStatus');
const eye = window.barbaraDashboardOrbital;
const labels = {pensando:'Preparando a conversa…', ouvindo:'Ouvindo…', falando:'Respondendo…', erro:'A conversa encontrou um problema.'};
const routes = new Set(['/barbara/api/ia/perfil', '/barbara/api/ia/token', '/barbara/api/ia/ferramenta','/barbara/api/ia/contexto', '/barbara/api/ia/comando']);
let session;
let confirmation;
let startTask;
let lifecycleVersion=0;
let pendingRecipe;

async function api(path, method = 'GET', body, signal) {
  if (!routes.has(path)) throw new Error('Operação indisponível.');
  const response = await fetch(path, {
    method, credentials:'same-origin', cache:'no-store', redirect:'error',
    signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000),
    ...(body === undefined ? {} : {
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    })
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(response.status === 401 ? 'Entre novamente para conversar.' : 'Não foi possível concluir esta operação.');
    error.code = data.error;
    error.status = response.status;
    throw error;
  }
  return data;
}

function stop() {
  lifecycleVersion++;
  pendingRecipe=undefined;
  startTask=undefined;
  const previous = session;
  session = undefined;
  previous?.stop();
  confirmation?.close();
  mic.setAttribute('aria-pressed','false');
  if (eye) { eye.setSpeechLevel(0); }
}

function presentCommand(request, owner) {
  if (session !== owner) return;
  confirmation?.close();
  const dialog = document.createElement('dialog');
  confirmation = dialog;
  const text = document.createElement('p');
  text.textContent = actionLabel(request);
  const yes = document.createElement('button');
  yes.textContent = 'Confirmar ação';
  const no = document.createElement('button');
  no.textContent = 'Cancelar';
  dialog.append(text, yes, no);
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (confirmation === dialog) confirmation = undefined;
  }, {once:true});
  no.onclick = () => dialog.close();
  yes.onclick = async () => {
    yes.disabled = true;
    try {
      const result = await confirmCommand(api, request);
      status.textContent = result.confirmed ? 'Ação confirmada.' : 'O aparelho não confirmou a ação.';
    } catch (error) { status.textContent = error.message; }
    finally { dialog.close(); }
  };
  dialog.showModal();
}

async function startConversation(profile, greeting=true){
 if(session){if(startTask)return startTask;return session;}
  const current = new LiveSession({
        api, profile,
        onState(value) { if (session === current && labels[value]) status.textContent = labels[value]; },
        onText(text) { if (session === current) status.textContent = text; },
        onLevel(input,output) { if (eye && session === current) eye.setSpeechLevel(output || 0); },
        onClose() {
          if (session === current) {
            stop();
            status.textContent = 'Conversa encerrada.';
          }
        },
        onError(text) { if (!session || session === current) status.textContent = text; },
        onCommand(request) { presentCommand(request,current); }
      });

 session=current;
 mic.setAttribute('aria-pressed','true');
 const task=(async()=>{
  await current.start(true);
  if(session!==current||!current.active||current.ws?.readyState!==1)throw Error('Não foi possível iniciar a conversa. Tente novamente.');
  if(greeting)current.text('Cumprimente brevemente em português, apresente-se como Barbara iA e pergunte em que pode ajudar.');
  return current;
 })();
 startTask=task;
 try{return await task;}finally{if(startTask===task)startTask=undefined;}
}

export function stopRecipeExplanation(){stop();}
export async function requestRecipeExplanation(text,{signal}={}){
 const message=String(text||'').trim();
 if(!message||message.length>1500)throw Error('Escolha uma receita para explicar.');
 const version=lifecycleVersion;
 const ensureCurrent=()=>{
  if(document.getElementById('sair')?.textContent==='Saindo…'||signal?.aborted||version!==lifecycleVersion||document.documentElement.dataset.screen!=='receitas')throw new DOMException('Pedido cancelado.','AbortError');
 };
 ensureCurrent();
 if(pendingRecipe)throw Error('Aguarde o pedido anterior.');
 const request={version};pendingRecipe=request;
 const abort=()=>stop();signal?.addEventListener('abort',abort,{once:true});
 try{
  // Revalida a conta no clique; um perfil antigo não autoriza uma nova explicação.
  const profile=await api('/barbara/api/ia/perfil','GET',undefined,signal);
  ensureCurrent();
  if(!profile.authenticated)throw Object.assign(Error('Entre na sua conta para ouvir a explicação.'),{status:401});
  const current=await startConversation(profile,false);
  ensureCurrent();
  if(session!==current||!current.active||current.ws?.readyState!==1)throw Error('A conexão de voz foi interrompida. Tente novamente.');
  current.text(message);
  return {sent:true};
 }catch(error){
  if((error.status===401||error.status===403)&&version===lifecycleVersion)stop();
  throw error;
 }finally{if(pendingRecipe===request)pendingRecipe=undefined;signal?.removeEventListener('abort',abort);}
}

if (mic && status) {
 mic.disabled=true;
 window.palanteerProfile.then(profile=>{
  mic.disabled=false;
  mic.addEventListener('click',async()=>{
   if(session){stop();status.textContent='Conversa encerrada.';return;}
   try{await startConversation(profile);}catch(error){status.textContent=error.message;}
  });
 }).catch(error=>{
  const login=error.status===401;
  status.textContent=login?'Entre na sua conta para conversar.':error.status===403?'Seu acesso está indisponível.':'Não foi possível conectar. Toque para tentar novamente.';
  mic.disabled=false;mic.setAttribute('aria-label',login?'Entrar para conversar com Barbara iA':'Tentar conexão novamente');
  mic.addEventListener('click',()=>login?location.assign('/app-barbara/login/'):location.reload());
 });
 window.addEventListener('hashchange',()=>{
  if(pendingRecipe&&location.hash!=='#receitas')stop();
  else if(session&&!['','#barbara','#geral','#dashboard','#receitas'].includes(location.hash))stop();
 });
 document.getElementById('sair')?.addEventListener('click',()=>stop(),{capture:true});
 window.addEventListener('storage',event=>{
  if(event.key==='barbara.github.session.v1'){
   const token=value=>{try{return JSON.parse(value)?.accessToken||null;}catch{return null;}};
   const before=token(event.oldValue),after=token(event.newValue);
   if(before&&before===after)return; // Expiração renovada da mesma sessão não encerra a voz.
   stop();
  }else if(event.key===null||(event.key==='barbara_sessao'&&event.oldValue!==event.newValue))stop();
 });
 window.addEventListener('pagehide',stop);
}

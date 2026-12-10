/* Optional account extras. Manual task operations never invoke an AI endpoint. */
export async function extrasRequest(path,{method='GET',body}={}){
 const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const data=await response.json();if(!response.ok)throw Error(response.status===401?'Entre na sua conta para usar os extras.':response.status===403?'Ative os extras para usar a lista de tarefas.':'Não foi possível salvar. Tente novamente.');return data;
}
export function createExtrasStore(request=extrasRequest){
 let value=null;
 const reload=async()=>{value=await request('/barbara/api/extras');return value};
 const enabled=()=>{if(value?.enabled!==true)throw Error('Ative os extras antes de editar tarefas.')};
 return{get value(){return value},reload,
  async enable(flag){await request('/barbara/api/extras/preferences',{method:'PATCH',body:{enabled:flag===true}});return reload()},
  async add(title){enabled();const text=String(title).trim();if(text.length>240)throw Error('Use até 240 caracteres.');if(!text)throw Error('Escreva a tarefa.');await request('/barbara/api/extras/tasks',{method:'POST',body:{title:text}});return reload()},
  async readGmail(){enabled();if(value.capabilities?.gmail?.connected!==true||value.capabilities?.gmail?.available!==true)throw Error('Conecte sua conta Gmail antes de ler.');const result=await request('/barbara/api/extras/gmail/messages',{method:'POST',body:{consent:true}});return Array.isArray(result.messages)?result.messages.slice(0,10):[]},
  async update(id,patch){enabled();if(!value.tasks?.some(t=>t.id===id))throw Error('Tarefa não encontrada nesta lista.');await request('/barbara/api/extras/tasks/'+encodeURIComponent(id),{method:'PATCH',body:patch});return reload()}
 };
}
export function gmailConnectURL(capability,origin=location.origin){if(capability?.available!==true)return null;try{const url=new URL(capability.connect_url,origin);return url.origin===origin&&url.pathname.startsWith('/barbara/api/extras/gmail/')?url.pathname+url.search:null}catch{return null}}
export async function mountExtras(root,{request=extrasRequest}={}){
 const store=createExtrasStore(request);let busy=false,error='',draft='',messages=null;
 const el=(tag,text,props={})=>{const n=document.createElement(tag);if(text)n.textContent=text;Object.assign(n,props);return n};
 async function run(fn){if(busy)return;busy=true;error='';render();try{await fn()}catch(e){error=e.message}finally{busy=false;render()}}
 function render(){root.replaceChildren(el('h3','Extras opcionais'),el('p','Ative apenas se quiser usar a lista de tarefas. Criar, editar e concluir tarefas manualmente não usa tokens de IA.'));
 if(error)root.append(el('p',error,{role:'alert',className:'extras-error'}));
 const state=store.value;if(!state){root.append(el('p',busy?'Carregando…':'Os extras não estão disponíveis agora.'));const retry=el('button','Tentar novamente',{type:'button',disabled:busy,className:'btn'});retry.onclick=()=>run(store.reload);root.append(retry);return}
 const label=el('label',null,{className:'extras-toggle'}),toggle=el('input',null,{type:'checkbox',checked:state.enabled===true,disabled:busy});toggle.setAttribute('aria-label','Ativar extras de tarefas');toggle.addEventListener('change',()=>run(()=>store.enable(toggle.checked)));label.append(toggle,el('span','Ativar minha lista de tarefas'));root.append(label);
 if(state.enabled===true){const form=el('form',null,{className:'extras-add'}),input=el('input',null,{value:draft,required:true,maxLength:240,placeholder:'O que você precisa fazer?',disabled:busy});input.setAttribute('aria-label','Nova tarefa');input.addEventListener('input',()=>draft=input.value);const add=el('button','Adicionar',{type:'submit',disabled:busy,className:'btn pri'});form.append(input,add);form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{await store.add(input.value);draft=''})});root.append(form);
 const list=el('ul',null,{className:'extras-tasks'});for(const task of state.tasks||[]){const item=el('li'),check=el('input',null,{type:'checkbox',checked:task.status==='done',disabled:busy}),text=el('input',null,{value:task.title,maxLength:240,required:true,disabled:busy});check.setAttribute('aria-label','Concluir tarefa: '+task.title);text.setAttribute('aria-label','Texto da tarefa');check.addEventListener('change',()=>run(()=>store.update(task.id,{status:check.checked?'done':'pending'})));const save=el('button','Salvar',{type:'button',disabled:busy,className:'btn'});save.onclick=()=>run(()=>store.update(task.id,{title:text.value.trim()}));item.append(check,text,save);list.append(item)}root.append(list);if(!state.tasks?.length)root.append(el('p','Sua lista está vazia. Adicione sua primeira tarefa.'));
 }else root.append(el('p','A lista está desativada. Suas tarefas só aparecem aqui quando você ativar este extra.'));
 const gmail=el('section',null,{className:'extras-gmail'});gmail.append(el('h4','Gmail'));const capability=state.capabilities?.gmail,url=gmailConnectURL(capability);if(capability?.available===true&&capability?.connected===true){gmail.append(el('p','Sua conta está conectada. Os e-mails só são lidos quando você pedir abaixo; não são enviados para IA.'));const read=el('button','Ler meus e-mails',{type:'button',className:'btn',disabled:busy||state.enabled!==true});read.onclick=()=>run(async()=>{messages=await store.readGmail()});gmail.append(read);if(state.enabled!==true)gmail.append(el('p','Ative os extras acima antes de pedir a leitura.'));if(messages){if(!messages.length)gmail.append(el('p','Nenhum e-mail retornado.'));const list=el('ul',null,{className:'extras-emails'});for(const mail of messages.slice(0,10)){const item=el('li');item.append(el('strong',String(mail.subject||'Sem assunto')),el('small',String(mail.from||'Remetente não informado')),el('p',String(mail.snippet||'')));list.append(item)}gmail.append(list)}}else if(url){gmail.append(el('p','Para conectar sua conta, você precisará autorizar o acesso de leitura na tela do Google.'),el('a','Conectar Gmail',{href:url,className:'btn'}))}else gmail.append(el('p','A conexão com o Gmail ainda não está disponível. Nenhum e-mail está sendo acessado.'));root.append(gmail);
 }
 await run(store.reload);return{refresh:()=>run(store.reload)};
}

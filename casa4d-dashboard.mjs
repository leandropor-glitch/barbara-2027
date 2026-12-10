import * as T from './casa4d-view/vendor/three.module.js';
import {OrbitControls} from './casa4d-view/vendor/OrbitControls.js';
import {buildProjectScene} from './casa4d-view/project-scene.mjs';
import {listFloors} from './casa4d-view/geometry-scene.mjs';
import {modelHouse} from './casa4d-view/demo.mjs';
import {prepareCommand,confirmCommand} from './casa4d-view/control.mjs';
import {parseHouseRequest,describeCommand} from './house-speech.mjs';
export async function mountCasa4D({root,profile,request=api}){
 const e=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text)n.textContent=text;Object.assign(n,attrs);return n;};
 root.replaceChildren();root.classList.add('pal-casa4d');
 const css=e('style');css.textContent=`.pal-casa4d{color:#F4F4F7;background:#0A0A0C;padding:18px;border-radius:24px}.pal-casa4d .c4-floors button[aria-selected=true]{border-color:#C8FF00;color:#C8FF00}.pal-casa4d button,.pal-casa4d a{font:inherit;color:inherit;background:rgba(255,255,255,.035);border:1px solid #ffffff1a;border-radius:14px;padding:10px 16px;cursor:pointer}.pal-casa4d button:focus-visible,.pal-casa4d a:focus-visible{outline:2px solid #70eaff}.pal-casa4d button:disabled{opacity:.45;cursor:default}.pal-casa4d .c4-toolbar{display:flex;gap:8px;flex-wrap:wrap}.pal-casa4d .c4-stage{height:480px;min-height:320px;position:relative;overflow:hidden;border:1px solid #ffffff1a;border-radius:24px;margin:16px 0;background:#111318}.pal-casa4d canvas{display:block;width:100%;height:100%;touch-action:none}.pal-casa4d .c4-detail{background:rgba(255,255,255,.035);border:1px solid #ffffff1a;border-radius:24px;padding:18px;backdrop-filter:blur(18px)}.pal-casa4d .c4-status{color:#A4A4AE}.pal-casa4d .c4-tip{position:absolute;top:12px;left:12px;max-width:80%;padding:8px 12px;background:#0a0a0cdd;border-radius:14px;pointer-events:none}.pal-casa4d iframe{width:100%;height:780px;border:0;border-radius:24px}@media(max-width:600px){.pal-casa4d .c4-stage{height:360px}.pal-casa4d{padding:12px}}`;
 root.append(css);const status=e('p','Carregando…',{className:'c4-status'});root.append(status);
 let disposed=false,scene,renderer,controls,observer,frame,group,context=null,project,states={},full=profile?.plano==='Full';
 const cleanup=()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();controls?.dispose();scene?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});renderer?.dispose();root.replaceChildren();};
 const toolbar=e('div',null,{className:'c4-toolbar'});root.append(toolbar);
 function editor(){let wrap=root.querySelector('.c4-editor');if(wrap){wrap.hidden=!wrap.hidden;return;}wrap=e('section',null,{className:'c4-editor'});wrap.append(e('h3','Configurar Casa 4D'),e('p','Anexe sua planta, confira os nomes dos cômodos e veja sua casa em volume.'));const iframe=e('iframe',null,{src:'/app-barbara/casa4d/?configurar=1',title:'Editor autenticado Casa 4D',loading:'lazy'});wrap.append(iframe);root.append(wrap);}
 try{
  if(!profile)profile=await request('/barbara/api/ia/perfil');full=profile?.plano==='Full';
  // Planned rooms belong to this account even when the physical catalog is unavailable.
  if(profile?.test_mode || profile?.capabilities?.catalog===false || profile?.capabilities?.projectedStructure===true){
   const structure=await request('/barbara/api/casa/estrutura');
   if(disposed)return {destroy:cleanup};
   if(structure?.projected===true || profile?.capabilities?.projectedStructure===true){
    const projected=mountProjectedStructure({root,status,toolbar,e,profile,request,structure,isDisposed:()=>disposed});
    return {destroy:cleanup,refresh:projected.refresh};
   }else status.textContent='Nenhuma planta ou casa conectada nesta conta de teste.';
   return {destroy:cleanup};
  }
  if(full){context=await request('/barbara/api/casa4d/context');const result=await request('/barbara/api/casa4d/project');project=result.project;if(!project){status.textContent='Sua Casa 4D está pronta para configurar.';toolbar.append(e('a','Configurar no onboarding',{href:'/app-barbara/onboarding/?retomar=casa4d'}));return {destroy:cleanup};}project={...project,catalog:context.catalog};try{states=(await request('/barbara/api/casa4d/devices/states')).states||{};}catch{states={};}}
  else project=modelHouse();
 }catch(err){status.textContent='Não foi possível abrir sua Casa 4D: '+err.message;return {destroy:cleanup};}
 status.textContent=full?'Sua planta cadastrada · estados somente quando confirmados pela casa':'Casa modelo fictícia · prévia do plano Top · nenhum dispositivo real';
 if(!full)toolbar.append(e('a','Liberar no plano Top',{href:'/app-barbara/onboarding/'}));
 if(full){const edit=e('button','Enviar ou editar planta',{type:'button'});edit.onclick=editor;toolbar.append(edit);}
 const stage=e('div',null,{className:'c4-stage'}),tip=e('div','Arraste para girar. Toque num aparelho para ver ações.',{className:'c4-tip'});stage.append(tip);root.append(stage);
 const detail=e('section',null,{className:'c4-detail'});detail.setAttribute('aria-live','polite');root.append(detail);
 async function action(device,action,value){
  const adapter=(path,method,body)=>request(path,{method,body});
  try{const prepared=await prepareCommand(adapter,{deviceId:device.id,action,value});detail.replaceChildren(e('h3',device.name),e('p','Confirme esta ação na sua casa.'));const yes=e('button','Confirmar ação',{type:'button'}),no=e('button','Cancelar',{type:'button'});yes.onclick=async()=>{yes.disabled=true;try{const result=await confirmCommand(adapter,prepared);if(!result.confirmed)throw new Error('Estado final não confirmado.');states[device.id]=result.state;show(device.id);}catch(err){detail.append(e('p',err.message));}};no.onclick=()=>show(device.id);detail.append(yes,no);}catch(err){detail.append(e('p',err.message));}
 }
 function show(id){const device=project.catalog.find(d=>d.id===id);if(!device)return;const state=states[id];detail.replaceChildren(e('h3',device.name),e('p',!full?'Exemplo da casa modelo.':state?.available?'Estado observado: '+state.status:'Estado desconhecido; não há confirmação do aparelho.'));
  const actions=device.kind==='climate'?[['Ligar','on'],['Desligar','off'],['Ajustar para 23 °C','temperature',23]]:device.kind==='scene'?[['Ativar cena','activate']]:[['Ligar','on'],['Desligar','off']];
  for(const [label,command,value] of actions){const button=e('button',label,{type:'button',disabled:!full||context?.controlsAvailable!==true});button.onclick=()=>action(device,command,value);detail.append(button);}detail.append(e('p',full?'Uma ação exige confirmação antes do envio.':'Prévia: as ações não são executadas.'));
 }
 const deviceList=e('div',null,{className:'c4-toolbar'});for(const d of project.catalog){const b=e('button',d.name,{type:'button'});b.onclick=()=>show(d.id);deviceList.append(b);}root.append(deviceList);
 try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.outputColorSpace=T.SRGBColorSpace;stage.prepend(renderer.domElement);
  scene=new T.Scene();scene.background=new T.Color('#111318');scene.add(new T.HemisphereLight(0xf3eddf,0x484f46,2.1));const sun=new T.DirectionalLight(0xfff2d8,3);sun.position.set(8,12,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  const floors=listFloors(project);let floor=floors[0]||null;
  const disposeGroup=g=>g?.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});
  const built=buildProjectScene(T,project,{floor});group=built.group;scene.add(group);const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());let span=Math.max(size.x,size.z,5);
  const camera=new T.PerspectiveCamera(42,1,.1,200);camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(center);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*.48;controls.minDistance=span*.4;controls.maxDistance=span*3;
  const top=e('button','Vista de cima',{type:'button'}),angled=e('button','Perspectiva',{type:'button'});top.onclick=()=>camera.position.set(center.x,.01+span*1.5,center.z+.01);angled.onclick=()=>camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);toolbar.append(top,angled);
  if(floors.length>1){
   // Uma aba por pavimento lido na planta; a cena é refeita só com aquele andar.
   const tabs=e('div',null,{className:'c4-toolbar c4-floors'});tabs.setAttribute('role','tablist');
   const select=name=>{floor=name;scene.remove(group);disposeGroup(group);group=buildProjectScene(T,project,{floor}).group;scene.add(group);const b=new T.Box3().setFromObject(group);b.getCenter(center);b.getSize(size);span=Math.max(size.x,size.z,5);controls.target.copy(center);camera.position.set(center.x+span*.8,span*1.05,center.z+span*.9);controls.minDistance=span*.4;controls.maxDistance=span*3;for(const t of tabs.children)t.setAttribute('aria-selected',String(t.dataset.floor===name));};
   for(const name of floors){const t=e('button',name,{type:'button'});t.dataset.floor=name;t.setAttribute('role','tab');t.setAttribute('aria-selected',String(name===floor));t.onclick=()=>select(name);tabs.append(t);}
   root.insertBefore(tabs,stage);
  }
  const ray=new T.Raycaster(),pointer=new T.Vector2();function pointAt(ev){const rect=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const f=ray.intersectObject(group,true).find(x=>x.object.userData.automationPoint);return f?.object.userData||null;}
  function hit(ev){const rect=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-rect.left)/rect.width*2-1,-(ev.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);for(const found of ray.intersectObject(group,true)){let object=found.object;while(object){if(object.userData.catalogId)return object.userData.catalogId;object=object.parent;}}return null;}
  renderer.domElement.addEventListener('pointermove',ev=>{const id=hit(ev),d=project.catalog.find(d=>d.id===id);const ap=d?null:pointAt(ev);tip.textContent=d?d.name+' · toque para ações':ap?`${ap.descricao}${ap.comodo?' · '+ap.comodo:''} · ${ap.origem==='planta'?'desenhado na planta':'sugestão da IA'}`:'Arraste para girar. Toque num aparelho para ver ações.';});renderer.domElement.addEventListener('click',ev=>{const id=hit(ev);if(id)show(id);});
  observer=new ResizeObserver(()=>{const width=stage.clientWidth,height=stage.clientHeight;if(width&&height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}});observer.observe(stage);
  function draw(){if(disposed)return;frame=requestAnimationFrame(draw);if(root.getClientRects().length){controls.update();renderer.render(scene,camera);}}draw();
  detail.append(e('p','Selecione um aparelho na planta ou na lista.'));
 }catch(err){stage.replaceChildren(e('p','Visualização 3D indisponível: '+err.message));if(full)editor();}
 return {destroy:cleanup};
}
// Account-local organization only. This branch never initializes a demo, 3D, catalog or house command.
function mountProjectedStructure({root,status,toolbar,e,profile,request,structure,isDisposed}){
 let state=structure,editing=false,busy=false,error='',proposal=null,fresh=true,reviewNode=null,refreshPending=false;
 const body=e('section',null,{className:'c4-projected'}),feedback=e('p',null,{role:'status'});
 const rules=e('style');rules.textContent=`.c4-projected{overflow-wrap:anywhere}.c4-projected section{margin:16px 0;padding:14px;border:1px solid #ffffff1a;border-radius:16px}.c4-projected ul{padding-left:22px}.c4-projected form{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:14px 0}.c4-projected label{display:grid;gap:6px;flex:1 1 180px;min-width:0}.c4-projected input,.c4-projected textarea,.c4-projected select{box-sizing:border-box;max-width:100%;width:100%;font:inherit;font-size:16px;color:inherit;background:#111d36;border:1px solid #536383;border-radius:10px;padding:10px}.c4-projected textarea{min-height:90px;resize:vertical}.c4-projected :focus-visible{outline:2px solid #70eaff;outline-offset:2px}.c4-projected .c4-confirm{border-color:#70eaff}.c4-projected button{max-width:100%;white-space:normal}`;
 root.append(rules,feedback,body);
 const permitted=s=>s?.projected===true || profile?.capabilities?.projectedStructure===true;
 function valid(s){return s&&Array.isArray(s.floors)&&Array.isArray(s.rooms)&&s.floors.every(f=>typeof f.id==='string'&&typeof f.name==='string')&&s.rooms.every(r=>typeof r.id==='string'&&typeof r.name==='string'&&typeof r.floorId==='string');}
 function editable(){return permitted(state)&&valid(state)&&fresh&&profile?.capabilities?.layoutEditing===true&&Number.isInteger(state.revision)&&state.revision>=0;}
 const onGoogle=()=>{if(isDisposed())globalThis.removeEventListener('barbara:google',onGoogle);else if(!editing)render();};globalThis.addEventListener('barbara:google',onGoogle);
 function button(label,fn){const b=e('button',label,{type:'button',disabled:busy});b.addEventListener('click',()=>{if(!busy&&!isDisposed())fn();});return b;}
 function prepare(command){if(!editable()||busy||isDisposed())return;proposal={command,revision:state.revision};error='';render();const review=reviewNode;if(review){review.tabIndex=-1;review.focus?.({preventScroll:true});review.scrollIntoView?.({block:'nearest'});}}
 function nameForm(parent,label,initial,command){const form=e('form'),field=e('label',label),input=e('input',null,{value:initial,maxLength:100,required:true,disabled:busy});field.append(input);form.append(field,e('button','Preparar edição',{type:'submit',disabled:busy}));form.addEventListener('submit',ev=>{ev.preventDefault();const name=input.value.trim();if(name)prepare(command(name));});parent.append(form);}
 function moveForm(parent,label,items,value,command){const form=e('form'),field=e('label',label),select=e('select',null,{required:true,disabled:busy});for(const item of items)select.append(e('option',item.name,{value:item.id}));select.value=value;field.append(select);form.append(field,e('button','Preparar mudança',{type:'submit',disabled:busy}));form.addEventListener('submit',ev=>{ev.preventDefault();if(select.value)prepare(command(select.value));});parent.append(form);}
 function message(err){return err?.message==='revision_conflict'?'Os ambientes mudaram. Atualize e prepare a edição novamente.':'Não foi possível salvar a edição. Atualize os ambientes para tentar novamente.';}
 async function refresh({automatic=false}={}){
  if(isDisposed())return;
  // Automatic invalidation must not discard the user's draft or confirmation.
  if(busy || (automatic&&editing)){refreshPending=true;return;}
  refreshPending=false;busy=true;proposal=null;error='';render();
  try{const next=await request('/barbara/api/casa/estrutura');if(!valid(next))throw Error('invalid_structure');state=next;fresh=true;}
  catch{fresh=false;editing=false;error='Não foi possível atualizar os ambientes. A última leitura está preservada; tente atualizar novamente.';}
  finally{busy=false;if(!isDisposed()){render();if(refreshPending&&!editing)return refresh({automatic:true});}}
 }
 async function confirm(){
  if(busy||isDisposed()||!proposal||!editable())return;
  const pending=proposal;if(pending.revision!==state.revision){proposal=null;error='Os ambientes mudaram. Prepare a edição novamente.';render();return;}
  busy=true;error='';render();
  try{const next=await request('/barbara/api/casa/editar',{method:'POST',body:{revision:pending.revision,confirmed:true,command:pending.command}});if(!valid(next)||!Number.isInteger(next.revision)||next.revision<=pending.revision)throw Error('invalid_structure');state=next;fresh=true;proposal=null;globalThis.dispatchEvent?.(new CustomEvent('barbara:structure-changed',{detail:{source:'projected-editor',revision:state.revision}}));}
  catch(err){fresh=false;editing=false;proposal=null;error=message(err);}
  finally{busy=false;if(!isDisposed()){render();if(refreshPending&&!editing)return refresh({automatic:true});}}
 }
 function render(){
  if(isDisposed())return;reviewNode=null;body.replaceChildren();toolbar.replaceChildren();feedback.textContent=error;feedback.setAttribute('role',error?'alert':'status');
  // 03/12/2026 (Leandro): mesmo bloco Google do Felyx. Vinculado: conta, Atualizar, Editar e Desvincular Google.
  // Desvinculado: só Vincular Google, nada mais.
  const g=globalThis.barbaraGoogle?.()||{},click=id=>globalThis.document?.getElementById(id)?.click();
  status.textContent=g.vinculado?g.linha:'';
  if(!g.vinculado){if(g.disponivel)toolbar.append(button(g.busy?'Vinculando…':'Vincular Google',()=>click('googleLink')));return;}
  toolbar.append(button(busy||g.busy?'Atualizando…':'Atualizar',()=>{click('googleRefresh');refresh();}));
  if(!permitted(state)){toolbar.append(button('Desvincular Google',()=>click('googleUnlink')));return;}
  if(!valid(state)){feedback.textContent='Não foi possível ler a estrutura dos ambientes. Atualize para tentar novamente.';feedback.setAttribute('role','alert');return;}
  const canEdit=false;if(canEdit){const toggle=button(editing?'Concluir edição':'Editar',()=>{editing=!editing;proposal=null;if(!editing&&refreshPending)refresh();else render();});toggle.setAttribute('aria-pressed',String(editing));toolbar.append(toggle);}
  toolbar.append(button('Desvincular Google',()=>click('googleUnlink')));
  // 04/12/2026 (Leandro): pavimentos e pedidos de edição não acionam nada; função que não funciona não tem botão. Fica só o bloco Google.
  if(true)return;
  body.append(e('h2','Pavimentos e ambientes'),e('p','Esta organização representa seu projeto e não aciona aparelhos.'));
  if(!state.floors.length&&!state.rooms.length)body.append(e('p','Nenhum pavimento ou ambiente projetado ainda.'));
  if(editing&&canEdit){
   const form=e('form'),label=e('label','Pedido de edição'),input=e('textarea',null,{placeholder:'Criar ambiente Cinema no pavimento Térreo',maxLength:500,required:true,disabled:busy});label.append(input);form.append(label,e('button','Preparar pedido',{type:'submit',disabled:busy}));form.addEventListener('submit',ev=>{ev.preventDefault();try{prepare(parseHouseRequest(input.value,state));}catch(err){error=err.message;render();}});body.append(form);
   body.append(e('p','Você também pode pedir para renomear um ambiente, mover um ambiente para outro pavimento ou mover um pavimento antes de outro. Revise antes de confirmar.'));
   nameForm(body,'Novo pavimento','',name=>({op:'add_floor',name}));
  }
  for(const floor of state.floors){
   const section=e('section'),rooms=state.rooms.filter(r=>r.floorId===floor.id);section.append(e('h3',floor.name),e('p',rooms.length+(rooms.length===1?' ambiente':' ambientes')));
   if(editing&&canEdit){nameForm(section,'Nome do pavimento',floor.name,name=>({op:'rename',id:floor.id,name}));nameForm(section,'Novo ambiente','',name=>({op:'add_room',floorId:floor.id,name}));const others=state.floors.filter(f=>f.id!==floor.id);if(others.length)moveForm(section,'Mover pavimento antes de',others,others[0].id,beforeId=>({op:'move_floor',id:floor.id,beforeId}));}
   if(rooms.length){const list=e('ul');for(const room of rooms){const item=e('li',room.name);if(editing&&canEdit){nameForm(item,'Nome do ambiente',room.name,name=>({op:'rename',id:room.id,name}));if(state.floors.length>1)moveForm(item,'Pavimento do ambiente',state.floors,room.floorId,floorId=>({op:'move_room',id:room.id,floorId}));}list.append(item);}section.append(list);}else section.append(e('p','Nenhum ambiente neste pavimento.'));
   body.append(section);
  }
  const unassigned=state.rooms.filter(room=>!state.floors.some(f=>f.id===room.floorId));if(unassigned.length){const section=e('section'),list=e('ul');section.append(e('h3','Ambientes sem pavimento'));for(const room of unassigned)list.append(e('li',room.name));section.append(list);body.append(section);}
  if(proposal&&canEdit){const review=e('section',null,{className:'c4-confirm'});review.setAttribute('aria-live','polite');review.append(e('h3','Revisar edição'),e('p',describeCommand(proposal.command,state)),e('p','A mudança será salva apenas na organização da sua conta.'),button('Confirmar edição',confirm),button('Cancelar',()=>{proposal=null;render();}));body.append(review);reviewNode=review;}
 }
 render();
 return {refresh};
}

async function api(path,{method='GET',body}={}){const r=await fetch(path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const j=await r.json();if(!r.ok)throw Error(j.error||'Falha de carregamento');return j;}

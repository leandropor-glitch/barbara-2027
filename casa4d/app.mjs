import {mountFixtureReview} from './fixture-review.mjs';
import {mountReview} from './casa4d-review.mjs';
import {FURNITURE,renderFurniture} from './furniture.mjs';
import {prepareCommand,confirmCommand} from './control.mjs';
import {createProject,validateProject,validatePolygon,area,contains,calibrate,bindDevice,projectPoint,uid,exportProject,importProject,DemoAdapter} from './model.mjs?v=projeto-automatico';
const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const LOCAL=['127.0.0.1','localhost'].includes(location.hostname);
let hubConfigured=false,hubAvailable=false,controlsAvailable=false,commandBusy=false;
let authorized=false,API_PREFIX='/barbara/api/casa4d',suggestedRooms=null,suggestionPlan=null,editingRoom=null;
let editingObject=null,suggestedFixtures=[],suggestedGeometry=null,suggestedScale=null,planPaperMm=null;
const fixtureReview=document.createElement('section');$('bindingList').after(fixtureReview);
let project={...createProject(),mode:"account",accountId:"",catalog:[]},selectedRoom='',selectedDevice='',draft=[],tool='',measure=[],angle=-.7,tilt=.7,zoom=1,backend=false,states={},adapter=null,simulator=false;
const status=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error)};
const attempt=fn=>async(...args)=>{try{await fn(...args)}catch(e){status(e.message,true)}};
const svg=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;return n};
async function api(path,method='GET',body){const r=await fetch(path.startsWith('/barbara/api/')?path:API_PREFIX+path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});let j;try{j=await r.json()}catch{throw Error('Servidor local não retornou JSON.')}if(!r.ok){const messages={invalid_or_protected_pdf:'Não foi possível abrir este PDF. Envie um arquivo válido e sem senha.',invalid_image:'Não foi possível abrir esta imagem. Envie uma imagem válida.',image_too_large:'O arquivo é grande demais. Escolha uma planta de até 5 MB.',plan_analysis_unavailable:'A análise de plantas está indisponível. Você pode marcar os cômodos manualmente.'};const err=Error(messages[j.error]||j.message||'Não foi possível concluir. Tente novamente.');err.code=j.error;err.status=r.status;throw err;}return j}
function saveLocal(){if(project.mode!=='demo')return;try{localStorage.setItem('barbara-casa4d-v1',exportProject(project))}catch{status('Memória local cheia. Exporte o projeto JSON para guardar.',true)}}
function changed(){project.updatedAt=new Date().toISOString();saveLocal();render()}
function selection(){if(!project.rooms.some(r=>r.id===selectedRoom))selectedRoom=project.rooms[0]?.id||'';if(!project.catalog.some(d=>d.id===selectedDevice))selectedDevice=project.catalog[0]?.id||''}
function render(){$('projectRendering').hidden=!project.rooms.length||!project.metersPerUnit;selection();$('projectName').value=project.name;$('sample').hidden=project.mode!=='demo'||!LOCAL;$('mode').hidden=!authorized;$('mode').textContent=simulator?'DEMO · ESTADOS SIMULADOS · NENHUMA CASA REAL':project.mode==='account'?'SUA CASA 4D':backend?'DEMONSTRAÇÃO LOCAL':'PRÉVIA LOCAL · SEM CASA CONECTADA';$('scale').textContent=project.metersPerUnit?`Escala definida · largura de referência ${(project.width*project.metersPerUnit).toFixed(2)} m`:'Escala ainda não definida. A maquete só aparece após medir.';
 $('rooms').replaceChildren(...project.rooms.map(r=>{const o=new Option(r.name,r.id);o.selected=r.id===selectedRoom;return o}));$('devices').replaceChildren(...project.catalog.map(d=>{const o=new Option(d.name,d.id);o.selected=d.id===selectedDevice;return o}));
 $('bindingList').replaceChildren(...project.devices.map(d=>{const c=project.catalog.find(x=>x.id===d.catalogId),r=project.rooms.find(x=>x.id===d.roomId),row=document.createElement('div');row.className='binding';const b=document.createElement('button');b.textContent=`${c.name} → ${r.name}`;b.onclick=()=>{selectedRoom=r.id;selectedDevice=c.id;render()};const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','Desvincular '+c.name);x.onclick=()=>{project.devices=project.devices.filter(x=>x.id!==d.id);changed()};row.append(b,x);return row}));
 renderObjects();renderEditor();renderModel();renderState();}
function renderObjects(){
 $('objectList').replaceChildren(...(project.objects||[]).map(o=>{const row=document.createElement('div');row.className='binding';const label=document.createElement('button');label.textContent=`${FURNITURE[o.type].name} · ${o.width} × ${o.depth} m · editar`;label.onclick=()=>{editingObject=o.id;selectedRoom=o.roomId;$('furnitureType').value=o.type;$('tableWidth').value=o.width;$('tableDepth').value=o.depth;$('tableRotation').value=o.rotation;status('Ajuste as medidas e clique em Posicionar móvel para escolher a nova posição.');};const remove=document.createElement('button');remove.textContent='×';remove.setAttribute('aria-label','Remover '+FURNITURE[o.type].name);remove.onclick=()=>{project.objects=project.objects.filter(x=>x.id!==o.id);changed()};row.append(label,remove);return row}));
 const cat=project.catalog.find(d=>d.id===selectedDevice);if(!$('visual').querySelector('option[value=tv]'))$('visual').append(new Option('TV / mídia','tv'));for(const option of $('visual').options)option.disabled=cat?.kind==='media_player'?option.value!=='tv':option.value==='tv'||(cat?.kind==='climate'?option.value!=='ac':cat?.kind==='scene'?!['scene','ceiling-light','ambient-light'].includes(option.value):['ac','scene'].includes(option.value));if($('visual').selectedOptions[0]?.disabled)$('visual').value=cat?.kind==='media_player'?'tv':cat?.kind==='climate'?'ac':cat?.kind==='scene'?'scene':'ceiling-light';
}
function renderEditor(){const el=$('editor');el.setAttribute('viewBox',`0 0 ${project.width} ${project.height}`);el.replaceChildren();if(project.plan)el.append(svg('image',{href:project.plan,width:project.width,height:project.height,opacity:.65}));
 for(const r of project.rooms){el.append(svg('polygon',{points:r.points.map(p=>p.join(',')).join(' '),fill:r.id===selectedRoom?'#DA6F3B33':'#267BA822',stroke:r.id===selectedRoom?'#DA6F3B':'#4c78a0','stroke-width':3}));const c=center(r.points);el.append(svg('text',{x:c[0],y:c[1],fill:'#e9f6fb','font-size':18,'text-anchor':'middle'},r.name));}
 for(const o of project.objects||[]){const w=o.width/project.metersPerUnit,d=o.depth/project.metersPerUnit;el.append(svg('rect',{x:o.position[0]-w/2,y:o.position[1]-d/2,width:w,height:d,transform:`rotate(${o.rotation} ${o.position.join(' ')})`,fill:FURNITURE[o.type].color,stroke:'#f0d9bb','stroke-width':2}));}
 for(const d of project.devices){const c=project.catalog.find(x=>x.id===d.catalogId);el.append(svg('circle',{cx:d.position[0],cy:d.position[1],r:12,fill:d.catalogId===selectedDevice?'#ffcf8a':'#DA6F3B',stroke:'#051019','stroke-width':3}));el.append(svg('text',{x:d.position[0]+18,y:d.position[1]+5,fill:'#fff','font-size':14},c.kind==='media_player'?'TV':c.kind==='climate'?'AC':'LUZ'));}
 if(draft.length)el.append(svg('polyline',{points:draft.map(p=>p.join(',')).join(' '),fill:'#DA6F3B1a',stroke:'#DA6F3B','stroke-width':3,'stroke-dasharray':'8 6'}));for(const p of [...draft,...measure])el.append(svg('circle',{cx:p[0],cy:p[1],r:6,fill:'#ffcf8a'}));if(measure.length===2)el.append(svg('line',{x1:measure[0][0],y1:measure[0][1],x2:measure[1][0],y2:measure[1][1],stroke:'#ffcf8a','stroke-width':3}));}
const center=p=>[p.reduce((s,a)=>s+a[0],0)/p.length,p.reduce((s,a)=>s+a[1],0)/p.length];
function renderModel(){const el=$('model');el.replaceChildren();if(!project.rooms.length||!project.metersPerUnit){el.append(svg('text',{x:500,y:300,'text-anchor':'middle',fill:'#8aa6b3','font-size':20},!project.rooms.length?'Marque os cômodos na planta.':'Meça uma distância para gerar a maquete.'));return}
 const scale=project.metersPerUnit,origin=[project.width/2,project.height/2],toRaw=(p,h=0)=>projectPoint((p[0]-origin[0])*scale,(p[1]-origin[1])*scale,h,angle,tilt),all=project.rooms.flatMap(r=>r.points.flatMap(p=>[toRaw(p),toRaw(p,r.height)])),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys),k=Math.min(830/Math.max(1,xmax-xmin),470/Math.max(1,ymax-ymin))*zoom,projected=(p,h=0)=>{const q=toRaw(p,h);return [500+(q[0]-(xmin+xmax)/2)*k,315+(q[1]-(ymin+ymax)/2)*k]},pointString=(points,h=0)=>points.map(p=>projected(p,h).join(',')).join(' ');
 const ordered=[...project.rooms].sort((a,b)=>toRaw(center(a.points))[1]-toRaw(center(b.points))[1]);
 for(const r of ordered){const g=svg('g',{'data-room':r.id,class:'roomPath'});g.onclick=()=>{selectedRoom=r.id;render()};g.append(svg('polygon',{points:pointString(r.points),fill:r.id===selectedRoom?'#155568':'#162b40',stroke:'#DA6F3B','stroke-width':1.5}));
 const walls=r.points.map((p,i)=>{const next=r.points[(i+1)%r.points.length];return {p,next,depth:(toRaw(p)[1]+toRaw(next)[1])/2}}).sort((a,b)=>a.depth-b.depth);
 for(const w of walls){const points=[projected(w.p),projected(w.next),projected(w.next,r.height),projected(w.p,r.height)].map(p=>p.join(',')).join(' ');g.append(svg('polygon',{points,fill:w.depth>0?'#66a4ba22':'#8caec155',stroke:'#70b6ce','stroke-width':1,opacity:.85}));}const c=projected(center(r.points),.05);g.append(svg('text',{x:c[0],y:c[1],'text-anchor':'middle',fill:'#e9f6fb','font-size':16},r.name));g.append(svg('text',{x:c[0],y:c[1]+20,'text-anchor':'middle',fill:'#8aa6b3','font-size':11},`${(area(r.points)*scale*scale).toFixed(1)} m² · ${r.height.toFixed(1)} m`));el.append(g);}
 function rect(center,w,d,h,rotation=0){const rr=rotation*Math.PI/180;return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,y])=>projected([center[0]+(x*Math.cos(rr)-y*Math.sin(rr))/scale,center[1]+(x*Math.sin(rr)+y*Math.cos(rr))/scale],h))}
 const polygon=(g,points,fill,stroke='#a4b6bd')=>g.append(svg('polygon',{points:points.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':1}));
 for(const o of project.objects||[])el.append(renderFurniture(o,{project:projected,scale,svg}));
 for(const d of project.devices){
 const c=project.catalog.find(x=>x.id===d.catalogId),r=project.rooms.find(x=>x.id===d.roomId),st=states[d.catalogId],on=st?.on===true,known=typeof st?.on==='boolean',g=svg('g',{style:'cursor:pointer','data-device':d.catalogId}),visual=d.visual||(c.kind==='media_player'?'tv':c.kind==='climate'?'ac':c.kind==='scene'?'scene':'ceiling-light');g.setAttribute('tabindex','0');g.append(svg('title',{},c.name+' — selecionar para ver estado e ações. Posição cadastrada, não medida.'));g.onclick=()=>{selectedRoom=d.roomId;selectedDevice=d.catalogId;render()};g.onkeydown=e=>{if(e.key==='Enter'){selectedRoom=d.roomId;selectedDevice=d.catalogId;render()}};const color=on?'#ffe0a0':known?'#72838c':'#334a59';
 let labelPt=projected(d.position,.2);
 if(visual==='ac'){const z=r.height*.72,front=rect(d.position,1,.22,z),back=rect(d.position,1,.22,z+.3);polygon(g,back,'#d9e6e9');for(let i=0;i<4;i++)polygon(g,[front[i],front[(i+1)%4],back[(i+1)%4],back[i]],i%2?'#7292a2':'#c1d5df');const pt=projected(d.position,z+.1);g.append(svg('rect',{x:pt[0]-20,y:pt[1]-3,width:40,height:5,rx:2,fill:on?'#DA6F3B':'#365061'}));labelPt=projected(d.position,z+.55);}
 else if(visual==='tv'){const pt=projected(d.position,1.2);g.append(svg('rect',{x:pt[0]-28,y:pt[1]-18,width:56,height:32,rx:2,fill:'#121c27',stroke:'#8aa6b3'}));labelPt=[pt[0],pt[1]-24];}
 else if(visual==='table-lamp'){const bottom=projected(d.position,.78),top=projected(d.position,1.3);g.append(svg('ellipse',{cx:bottom[0],cy:bottom[1],rx:10,ry:4,fill:'#b9cbd2'}));g.append(svg('line',{x1:bottom[0],y1:bottom[1],x2:top[0],y2:top[1],stroke:'#b9cbd2','stroke-width':3}));polygon(g,[[top[0]-7,top[1]-10],[top[0]+7,top[1]-10],[top[0]+16,top[1]+8],[top[0]-16,top[1]+8]],color);if(on)g.append(svg('ellipse',{cx:bottom[0],cy:bottom[1]+7,rx:28,ry:12,fill:'#ffdc7d33',stroke:'none'}));labelPt=[top[0],top[1]-20];}
 else if(visual==='ambient-light'){const pt=projected(d.position,.15);polygon(g,rect(d.position,.8,.12,.15),color,on?'#ffdf84':'#4c626f');if(on)g.append(svg('ellipse',{cx:pt[0],cy:pt[1],rx:40,ry:12,fill:'#ffe3a022'}));labelPt=[pt[0],pt[1]-18];}
 else if(visual==='scene'){const pt=projected(d.position,.3);polygon(g,[[pt[0],pt[1]-15],[pt[0]+15,pt[1]],[pt[0],pt[1]+15],[pt[0]-15,pt[1]]],'#267BA8','#DA6F3B');labelPt=[pt[0],pt[1]-22];}
 else{const pt=projected(d.position,r.height-.25);g.append(svg('ellipse',{cx:pt[0],cy:pt[1],rx:17,ry:8,fill:color,stroke:'#b2cbd2'}));if(on)g.append(svg('ellipse',{cx:pt[0],cy:pt[1]+15,rx:36,ry:19,fill:'#ffdd8822'}));labelPt=[pt[0],pt[1]-18];}
 g.append(svg('text',{x:labelPt[0],y:labelPt[1],fill:d.catalogId===selectedDevice?'#fff':'#b7d5e0','font-size':11,'text-anchor':'middle'},c.name));el.append(g);
 }}
function renderState(){for(const [id,label]of [['on','Ligar'],['off','Desligar'],['setTemp','Ajustar']])$(id).textContent=label+(project.mode==='demo'?' · DEMO':'');const d=project.catalog.find(x=>x.id===selectedDevice),s=states[selectedDevice],bound=project.devices.some(x=>x.catalogId===selectedDevice);$('controlTitle').textContent=d?d.name:'Selecione um aparelho';$('state').textContent=s&&typeof s.on==='boolean'?`${s.on?'Ligado':'Desligado'}${s.temperature!==null&&s.temperature!==undefined?' · '+s.temperature+' °C':''} · ${['simulator','demo-simulator'].includes(s.source)?'SIMULADOR':'confirmado pela casa'} · ${new Date(typeof s.observedAt==='number'&&s.observedAt<1e12?s.observedAt*1000:s.observedAt).toLocaleTimeString('pt-BR')}`:hubAvailable?'Não foi possível confirmar o estado deste aparelho.':hubConfigured?'Sua casa está temporariamente indisponível.':'Conecte sua casa para acompanhar os aparelhos.';for(const id of ['on','off','setTemp'])$(id).disabled=!d||!bound||!authorized||commandBusy||(project.mode!=='demo'&&!controlsAvailable);$('setTemp').disabled=$('setTemp').disabled||d?.kind!=='climate';$('temperature').disabled=d?.kind!=='climate';}
function resetTools(){tool='';draft=[];measure=[];$('instruction').textContent='Selecione um cômodo ou inicie uma marcação.'}
$('editor').addEventListener('click',attempt(e=>{const point=$('editor').createSVGPoint();point.x=e.clientX;point.y=e.clientY;const q=point.matrixTransform($('editor').getScreenCTM().inverse()),p=[Math.round(q.x*10)/10,Math.round(q.y*10)/10];if(p[0]<0||p[1]<0||p[0]>project.width||p[1]>project.height)return;
 if(tool==='room'){draft.push(p);renderEditor();$('instruction').textContent=`${draft.length} pontos · conclua quando contornar todo o cômodo.`}
 else if(tool==='measure'){measure.push(p);if(measure.length===2){project.metersPerUnit=calibrate(...measure,Number($('meters').value));resetTools();changed();status('Escala definida pela distância informada.')}}
 else if(tool==='device'){project=bindDevice(project,selectedRoom,selectedDevice,p,$('visual').value);resetTools();changed();status('Aparelho da sua conta posicionado no cômodo.');}
 else if(tool==='object'){if(!project.metersPerUnit)throw Error('Defina a escala antes de inserir mobília.');project=validateProject({...project,objects:[...(project.objects||[]).filter(o=>o.id!==editingObject),{id:editingObject||uid(),type:$('furnitureType').value,roomId:selectedRoom,position:p,width:Number($('tableWidth').value),depth:Number($('tableDepth').value),rotation:Number($('tableRotation').value)}]});editingObject=null;resetTools();changed();status('Móvel posicionado. Decoração, sem conexão com aparelhos.');}
 else{selectedRoom=[...project.rooms].reverse().find(r=>contains(p,r.points))?.id||selectedRoom;render()}renderEditor();}));
$('placeTable').onclick=attempt(()=>{if(!selectedRoom||!project.metersPerUnit)throw Error('Crie um cômodo e defina a escala primeiro.');resetTools();tool='object';$('instruction').textContent='Clique dentro do cômodo para posicionar o móvel.';});
$('draw').onclick=()=>{editingRoom=null;resetTools();tool='room';$('instruction').textContent='Clique nos cantos do novo cômodo.'};$('calibrate').onclick=()=>{resetTools();tool='measure';$('instruction').textContent='Clique nas duas extremidades da distância conhecida.'};$('place').onclick=attempt(()=>{if(!selectedRoom||!selectedDevice)throw Error('Crie um cômodo e selecione um aparelho.');resetTools();tool='device';$('instruction').textContent='Clique dentro do cômodo escolhido para posicionar.'});
$('finish').onclick=attempt(()=>{if(tool!=='room')throw Error('Escolha Marcar cômodo primeiro.');const name=$('roomName').value.trim();if(!name)throw Error('Dê um nome ao cômodo.');validatePolygon(draft,project.width,project.height);const room={id:editingRoom||uid(),name,height:Number($('height').value),points:draft.map(p=>[...p])};project=validateProject({...project,rooms:[...project.rooms.filter(r=>r.id!==editingRoom),room],devices:project.devices.filter(d=>d.roomId!==editingRoom),objects:(project.objects||[]).filter(o=>o.roomId!==editingRoom)});editingRoom=null;selectedRoom=room.id;resetTools();changed();status('Cômodo criado a partir dos pontos marcados.');});$('undo').onclick=()=>{draft.pop();measure.pop();renderEditor()};$('cancel').onclick=()=>{resetTools();renderEditor()};$('rooms').onchange=e=>{selectedRoom=e.target.value;render()};$('devices').onchange=e=>{selectedDevice=e.target.value;render()};$('projectName').onchange=attempt(e=>{project=validateProject({...project,name:e.target.value.trim()});changed()});
$('editRoom').onclick=attempt(()=>{const r=project.rooms.find(r=>r.id===selectedRoom);if(!r)throw Error('Selecione um cômodo.');resetTools();editingRoom=r.id;tool='room';$('roomName').value=r.name;$('height').value=r.height;$('instruction').textContent='Marque os cantos corrigidos e conclua. Os vínculos deste cômodo serão removidos ao concluir.';});
$('deleteRoom').onclick=attempt(()=>{if(!selectedRoom)throw Error('Selecione um cômodo.');if(!confirm('Excluir este cômodo e seus vínculos?'))return;project=validateProject({...project,rooms:project.rooms.filter(r=>r.id!==selectedRoom),devices:project.devices.filter(d=>d.roomId!==selectedRoom),objects:(project.objects||[]).filter(o=>o.roomId!==selectedRoom)});changed();});
$('analyze').onclick=attempt(async()=>{
 if(!backend||project.mode!=='account'||!project.plan)throw Error('Envie sua planta na sua conta antes de pedir uma sugestão.');
 $('analyze').hidden=true;$('analyze').disabled=true;$('plan').disabled=true;status('Analisando a planta para sugerir os cômodos…');
 try{const snapshot=project.plan;const result=await api('/plan/analyze','POST',{plan:snapshot,width:project.width,height:project.height,...(planPaperMm?{paperWidthMm:planPaperMm}:{})});
 if(project.plan!==snapshot)throw Error('A planta mudou durante a análise. Solicite novamente.');
 if(!Array.isArray(result.rooms)||!result.rooms.length||result.rooms.length>100)throw Error('A análise não retornou cômodos válidos. Você pode marcar os contornos manualmente.');
 const rooms=result.rooms.map((room,index)=>({
  id:uid(),name:String(room.name||'').trim()||'Cômodo '+(index+1),
  height:room.height??2.7,points:room.points,...(room.floor?{floorName:String(room.floor).slice(0,100)}:{})
 }));
 validateProject({...project,rooms,devices:[],objects:[]});
 suggestedRooms=rooms;suggestionPlan=snapshot;suggestedFixtures=result.fixturesPositions||[];
 suggestedGeometry=result.geometry||null;suggestedScale=Number.isFinite(result.metersPerUnit)?result.metersPerUnit:null;
 $('suggestionText').textContent=geometrySummary(rooms,suggestedGeometry);
 $('roomRenames').replaceChildren(...rooms.map(room=>{
  const label=document.createElement('label');
  label.textContent=room.floorName&&floorsOf(rooms).length>1?room.floorName+' · '+room.name:room.name;
  const input=document.createElement('input');
  input.value=room.name;input.maxLength=100;
  input.oninput=()=>{room.editedName=input.value.trim();renderDeviceMatches()};
  label.append(input);return label;
 }));
 renderDeviceMatches();
 $('suggestion').hidden=false;
 status('Confira os nomes sugeridos e abra seu projeto.');
 }catch(e){
  suggestedRooms=null;$('suggestion').hidden=true;$('analyze').hidden=false;
  throw Error(e.status===503||e.status===404?'A análise está indisponível. Tente de novo ou use Adicionar detalhes.':e.message);
 }finally{$('analyze').disabled=false;$('plan').disabled=false}
});
function floorsOf(rooms){return [...new Set(rooms.map(r=>r.floorName).filter(Boolean))]}
function geometrySummary(rooms,geo){
 const floors=floorsOf(rooms),p=geo?.projeto;
 let text=rooms.length+' cômodo(s)'+(floors.length>1?' em '+floors.length+' pavimentos ('+floors.join(', ')+')':'')+'.';
 if(p){
  const doors=p.aberturas.filter(a=>a.tipo!=='janela').length,windows=p.aberturas.length-doors,drawn=p.pontos_automacao.filter(q=>q.origem==='planta').length;
  text+=` ${p.paredes.length} paredes, ${doors} portas e ${windows} janelas, ${p.pontos_automacao.length} pontos de automação (${drawn} desenhados na planta).`;
  const s=p.metadados;text+=s.fonte_escala==='escala_impressa'?` Escala ${s.escala} lida na prancha.`:s.fonte_escala==='cota'?' Escala tirada de uma cota.':' Escala aproximada pela largura das portas; confira medindo uma distância.';
 }
 return text+' Altere os nomes que quiser.';
}
async function syncHouseStructure(rooms){
 // Junta os pavimentos e ambientes lidos na planta aos que a conta já tem (mesmo nome = mesmo item).
 const floors=floorsOf(rooms);if(!floors.length)return rooms;
 const key=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const current=await api('/barbara/api/casa/estrutura');
 const structure={floors:[...(current.floors||[])],rooms:[...(current.rooms||[])],assignments:[...(current.assignments||[])]};
 const newId=()=>uid().replace(/-/g,'');
 const floorId=new Map();
 for(const name of floors){let f=structure.floors.find(x=>key(x.name)===key(name));if(!f){f={id:newId(),name};structure.floors.push(f);}floorId.set(name,f.id);}
 const linked=rooms.map(room=>{
  const fid=floorId.get(room.floorName);if(!fid)return room;
  let r=structure.rooms.find(x=>x.floorId===fid&&key(x.name)===key(room.name));
  if(!r){r={id:newId(),name:room.name,floorId:fid};structure.rooms.push(r);}
  return {...room,floorId:fid,houseRoomId:r.id};
 });
 await api('/barbara/api/casa/estrutura','PUT',{revision:current.revision,confirmed:true,structure});
 return linked;
}
const roomWords = value => String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/[a-z0-9]+/g)||[];
function hasRoomName(device,room) {
 const words=roomWords(device), name=roomWords(room);
 return name.length>0 && words.some((_,index)=>name.every((word,i)=>words[index+i]===word));
}
function roomCenter(room) {
 return room.points.reduce(([x,y],[xx,yy])=>[x+xx/room.points.length,y+yy/room.points.length],[0,0]);
}
let suggestedDevices=[];
function renderDeviceMatches() {
 const root=$('autoDeviceMatches');
 root.replaceChildren();
 suggestedDevices=[];
 for(const device of project.catalog) {
  const matches=suggestedRooms.filter(room=>hasRoomName(device.name,room.name)||(room.editedName&&hasRoomName(device.name,room.editedName)));
  if(matches.length!==1)continue;
  const room=matches[0], position=roomCenter(room);
  if(!contains(position,room.points))continue;
  suggestedDevices.push({id:uid(),catalogId:device.id,roomId:room.id,position,
   visual:{light:'ceiling-light',climate:'ac',media_player:'tv',scene:'scene'}[device.kind]});
 }
 if(!suggestedDevices.length)return;
 const label=document.createElement('label'), checkbox=document.createElement('input');
 checkbox.id='acceptAutoDevices';checkbox.type='checkbox';checkbox.checked=true;
 label.append(checkbox,document.createTextNode(' Vincular '+suggestedDevices.length+' item(ns) por nome do cômodo'));
 const list=document.createElement('ul');
 for (const match of suggestedDevices) {
  const item=document.createElement('li'),room=suggestedRooms.find(r=>r.id===match.roomId);
  item.textContent=project.catalog.find(d=>d.id===match.catalogId).name+' → '+(room.editedName||room.name);
  list.append(item);
 }
 const details=document.createElement('details'), summary=document.createElement('summary');
 summary.textContent='Ver correspondências sugeridas';details.append(summary,list);
 root.append(label,details);
}
function approximateFurnishing(value) {
 // Estimates are for the preview. The customer can calibrate in Add details.
 const scale=value.metersPerUnit || 12/Math.max(value.width,value.height);
 let next=validateProject({...value,metersPerUnit:scale});
 for (const room of next.rooms) {
  const name=room.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const type=/quarto|suite/.test(name)?'bed':/jantar|cozinha/.test(name)?'table':/sala/.test(name)?'sofa':null;
  if (!type) continue;
  const position=room.points.reduce(([x,y],[xx,yy])=>[x+xx/room.points.length,y+yy/room.points.length],[0,0]);
  const furniture=FURNITURE[type];
  const object={id:uid(),roomId:room.id,type,position,width:furniture.width,depth:furniture.depth,rotation:0};
  try { next=validateProject({...next,objects:[...next.objects,object]}); }
  catch { /* Do not put furniture through a wall. */ }
 }
 return next;
}
$('applySuggestion').onclick=attempt(async()=>{
 if(!suggestedRooms||suggestionPlan!==project.plan)throw Error('Solicite uma nova análise desta planta.');
 if(project.rooms.length&&!confirm('Substituir os cômodos e vínculos atuais pela sugestão?'))return;
 let rooms=suggestedRooms.map(({editedName,...room})=>({...room,name:editedName||room.name}));
 const devices=$('acceptAutoDevices')?.checked?suggestedDevices:[];
 if(backend&&project.mode==='account'&&floorsOf(rooms).length){
  try{rooms=await syncHouseStructure(rooms);}catch(e){status('Cômodos lidos, mas não foi possível juntar aos pavimentos da conta agora: '+e.message,true);}
 }
 const geometry=suggestedGeometry?{...suggestedGeometry}:undefined;
 project=approximateFurnishing({...project,rooms,devices,objects:[],...(geometry?{geometry}:{}),metersPerUnit:project.metersPerUnit||suggestedScale||null});suggestedGeometry=null;
 suggestedRooms=null;$('suggestion').hidden=true;resetTools();changed();
 mountFixtureReview({root:fixtureReview,fixtures:suggestedFixtures,getProject:()=>project,onApply:devices=>{
  project=validateProject({...project,devices:[...project.devices,...devices]});
  changed();status('Vínculos revisados. Salve para persistir. Nenhum aparelho acionado.');
 }});
 status('Maquete ilustrativa pronta. As medidas são aproximadas.');
 if(backend){await api('/project','PUT',project);location.href='modelo/index.html?projeto=minha';}
 else $('model').scrollIntoView({block:'center'});
});
$('discardSuggestion').onclick=()=>{suggestedFixtures=[];suggestedRooms=null;suggestedGeometry=null;$('suggestion').hidden=true;renderEditor();$('analyze').hidden=false;status('Sugestão descartada. Sua planta foi preservada.');};
function showAttachment(data,name) {
 const receipt=$('uploadReceipt');
 receipt.textContent=name?'Anexado: '+name:'Planta anexada';
 receipt.hidden=false;
 $('planPreview').src=data;$('planPreview').hidden=false;
}
async function usePlan(data,name){
 const img=new Image;
 await new Promise((resolve,reject)=>{
  img.onload=resolve;img.onerror=()=>reject(Error('Imagem não reconhecida.'));img.src=data;
 });
 project=validateProject({...project,plan:data,width:1000,height:Math.round(1000*img.height/img.width),metersPerUnit:null,planFilename:(name||'').slice(0,255),rooms:[],devices:[],objects:[],geometry:undefined});
 fixtureReview.replaceChildren();suggestedFixtures=[];suggestedRooms=null;$('suggestion').hidden=true;
 resetTools();changed();showAttachment(data,name);
 if(backend&&project.mode==='account'){await api('/project','PUT',project);await $('analyze').onclick();}
}
$('plan').onchange=attempt(async event=>{
 const input=event.target;
 const file=input.files[0];
 if(!file)return;
 input.value='';
 $('uploadError').hidden=true;
 if(file.size>5*1024*1024){
  const receipt=$('uploadError');
  receipt.textContent='Arquivo recusado: '+file.name+' · '+(file.size/(1024*1024)).toLocaleString('pt-BR',{maximumFractionDigits:1})+' MB. Limite: 5 MB.';
  receipt.hidden=false;return;
 }
 if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type))throw Error('Escolha PNG, JPEG, WebP ou PDF.');
 if(project.rooms.length&&!confirm('Trocar a planta remove os cômodos e vínculos deste projeto ao salvar.'))return;
 let data=await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
 });
 if(backend&&project.mode==='account'){
  const response=await api('/plan','POST',{mime:file.type,data_base64:data.split(',')[1]});
  data=response.plan;planPaperMm=response.paperWidthMm||null;
 }else if(file.type==='application/pdf')throw Error('Entre na sua conta para importar PDF.');
 await usePlan(data,file.name);
});
$('sample').onclick=attempt(async()=>{if(project.rooms.length&&!confirm('Substituir o projeto atual pelo exemplo DEMO? Exporte o JSON para guardá-lo antes.'))return;project=createProject();project.name='Casa modelo fictícia';const fixture=await fetch('fixtures/planta-demo.png').then(r=>{if(!r.ok)throw Error('Planta demo indisponível.');return r.blob()});project.plan=await new Promise((res,rej)=>{const reader=new FileReader;reader.onload=()=>res(reader.result);reader.onerror=rej;reader.readAsDataURL(fixture)});project.width=640;project.height=480;project.metersPerUnit=.01;project.rooms=[{id:'sala',name:'Sala modelo',height:2.7,points:[[35,65],[605,65],[605,440],[35,440]]}];project=bindDevice(project,'sala','demo-light-sala',[270,280]);project=bindDevice(project,'sala','demo-ac-quarto',[493,106]);simulator=true;if(backend){await api('/project','PUT',project);states=(await api('/devices/states')).states||{};simulator=project.mode==='demo'&&Object.values(states).some(s=>['simulator','demo-simulator'].includes(s?.source));adapter=null;}else{adapter=new DemoAdapter(project);states=Object.fromEntries(project.catalog.map(d=>[d.id,adapter.read(d.id)]));}resetTools();changed();status('Exemplo DEMO aberto. Planta, aparelhos e estados são fictícios; nenhum hub é acessado.');});
$('save').onclick=attempt(async()=>{project=validateProject(project);saveLocal();if(backend){await api('/project','PUT',project);status('Sua planta foi salva na sua conta.');}else status('Projeto salvo somente neste navegador. Servidor local indisponível; exporte o JSON como cópia.');});
$('export').onclick=attempt(()=>{const blob=new Blob([exportProject(project)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='barbara-casa4d.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('JSON exportado com planta, escala, cômodos e vínculos. Não contém credenciais.');});
$('import').onchange=attempt(async e=>{const f=e.target.files[0];if(!f)return;if(f.size>9e6)throw Error('JSON excede 9 MB.');const next=importProject(await f.text());if(backend&&(next.accountId!==project.accountId||next.mode!==project.mode))throw Error('O projeto pertence a outra conta/modo. Importação recusada.');project=backend?validateProject({...next,catalog:project.catalog}):next;states={};adapter=null;simulator=false;resetTools();changed();status('Projeto importado e validado. Estados antigos não são reutilizados.');e.target.value=''});
async function command(patch){if(commandBusy)return;const d=project.devices.find(d=>d.catalogId===selectedDevice);if(!d)throw Error('Vincule e posicione o aparelho primeiro.');if(project.mode==='account'){if(!controlsAvailable)throw Error('O controle da sua casa ainda está indisponível.');commandBusy=true;renderState();status('Enviando seu pedido e conferindo o estado…');try{const action=patch.temperature!==undefined?'temperature':patch.on?'on':'off';const prepared=await prepareCommand(api,{deviceId:selectedDevice,action,value:patch.temperature});const result=await confirmCommand(api,prepared);states=(await api('/devices/states')).states||{};render();status(result.confirmed?'Estado confirmado pela sua casa.':'Não foi possível confirmar o estado. A ação não será repetida automaticamente.',!result.confirmed);}catch(e){states[selectedDevice]={available:false,on:null};render();throw e}finally{commandBusy=false;renderState()}return;}status('Enviando comando DEMO…');try{let s;if(simulator&&adapter)s=await adapter.command(selectedDevice,patch);else if(backend){const j=await api('/devices/'+encodeURIComponent(selectedDevice)+'/command','POST',patch);s=j.state||j;}else throw Error('Hub desconectado. Abra o exemplo para simular explicitamente.');if(!s||typeof s.on!=='boolean'||!s.observedAt)throw Error('Não houve confirmação de estado.');states[selectedDevice]=s;render();status(simulator?'SIMULAÇÃO confirmada. Nenhum aparelho real foi acionado.':'Resposta observada do adaptador local recebida.');}catch(e){states[selectedDevice]={on:null};render();throw e}}
$('on').onclick=attempt(()=>command({on:true}));$('off').onclick=attempt(()=>command({on:false}));$('setTemp').onclick=attempt(()=>command({temperature:Number($('temperature').value)}));
$('rotateLeft').onclick=()=>{angle-=.25;renderModel()};$('rotateRight').onclick=()=>{angle+=.25;renderModel()};$('zoomIn').onclick=()=>{zoom=Math.min(2.5,zoom*1.15);renderModel()};$('zoomOut').onclick=()=>{zoom=Math.max(.35,zoom/1.15);renderModel()};$('resetView').onclick=()=>{angle=-.7;tilt=.7;zoom=1;renderModel()};let drag=null;$('model').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,a:angle,t:tilt};$('model').setPointerCapture(e.pointerId)};$('model').onpointermove=e=>{if(!drag)return;angle=drag.a+(e.clientX-drag.x)*.008;tilt=Math.max(.3,Math.min(1.3,drag.t+(e.clientY-drag.y)*.005));renderModel()};$('model').onpointerup=()=>drag=null;$('model').onpointercancel=()=>drag=null;
function lock(error){
 document.querySelectorAll("[inert]").forEach(el=>el.inert=false);
 authorized=false;backend=false;project=createProject();project.mode='account';project.catalog=[];states={};render();
 for(const input of document.querySelectorAll('main input,main select,main button,header button,header input'))input.disabled=true;
 $('mode').hidden=false;$('mode').textContent='ACESSO À CASA 4D';
 const box=$('status');box.replaceChildren();box.classList.add('error');
 const message=document.createElement('p');message.textContent=error.status===403?'Casa 4D está disponível no plano Full.':error.status===401?'Entre na sua conta para abrir a planta e os ambientes.':'Não foi possível carregar sua conta. Nenhuma casa ou demonstração foi carregada.';
 const link=document.createElement('a');link.className='button';link.href=error.status===401?'/app-barbara/login/?next=%2Fcasa4d%2F':'/app-barbara/';link.textContent=error.status===401?'Entrar':'Voltar ao app';box.append(message,link);
}
async function init(){
 try{
  let c;try{c=await api('/context')}catch(e){if(!LOCAL||e.status!==404)throw e;API_PREFIX='/barbara/api';c=await api('/context')}
  if(!c.accountId||!Array.isArray(c.catalog)||!['demo','account'].includes(c.mode)||c.mode==='demo'&&!LOCAL)throw Error('Contexto autenticado inválido.');
  backend=true;authorized=true;hubConfigured=typeof c.hub==='string'&&!!c.hub;hubAvailable=c.hubAvailable===true;controlsAvailable=c.controlsAvailable===true;project={...project,accountId:c.accountId,mode:c.mode,catalog:c.catalog};
  const j=await api('/project');if(j.project)project=importProject(JSON.stringify({...j.project,catalog:c.catalog}));
  else if(c.mode==='demo'){try{const cached=localStorage.getItem('barbara-casa4d-v1');if(cached){const p=importProject(cached);if(p.accountId===c.accountId&&p.mode===c.mode)project=p}}catch{}}
  try{states=(await api('/devices/states')).states||{};simulator=project.mode==='demo'&&Object.values(states).some(s=>['simulator','demo-simulator'].includes(s?.source))}catch{states={}}
  try{const intake=await api('/barbara/api/casa/plantas-recebidas');if(intake.files?.length){
   const box=document.createElement('div'),label=document.createElement('label'),select=document.createElement('select'),button=document.createElement('button');
   label.textContent='Planta enviada no cadastro ';for(const f of intake.files){const option=document.createElement('option');option.value=f.index;option.textContent=`Arquivo ${f.index+1} · ${f.type.split('/')[1].toUpperCase()}`;select.append(option);}label.append(select);button.textContent='Usar planta enviada';button.type='button';
   button.onclick=attempt(async()=>{if(project.plan&&!confirm('Substituir a planta atual? Os cômodos e vínculos deste projeto serão removidos somente quando você salvar.'))return;button.disabled=true;try{const imported=await api('/barbara/api/casa/planta/importar','POST',{index:Number(select.value)});await usePlan(imported.plan,'');}catch(e){if(e.message.includes('planta_heic'))throw Error('Sua imagem HEIC está guardada. Para editar agora, envie uma cópia em JPG, PNG ou PDF.');throw e;}finally{button.disabled=false;}});
   box.append(label,button);$('analyze').before(box);
   if(!project.plan&&new URLSearchParams(location.search).get('configurar')==='1') await button.onclick();
  }}catch{} // Upload remains available when intake has no files.
  if(project.mode==='account'){const proposalRoot=document.createElement('section');$('bindingList').after(proposalRoot);await mountReview({root:proposalRoot,request:(path,opt={})=>api(path,opt.method||'GET',opt.body),onSaved:p=>{project=importProject(JSON.stringify(p));changed();}});}
  document.querySelectorAll('[inert]').forEach(el=>el.inert=false);$('instruction').textContent=project.plan?'Selecione um cômodo ou ajuste os contornos.':'Envie a imagem ou o PDF da sua planta para começar.';
  if(project.plan){showAttachment(project.plan,project.planFilename);if(!project.rooms.length&&!suggestionPlan)await $('analyze').onclick();}
  status(c.mode==='demo'?'Demonstração local identificada pelo servidor. Nenhuma casa real conectada.':c.hubAvailable?'Sua planta e os aparelhos da sua casa estão disponíveis.':hubConfigured?'Sua planta está disponível. Sua casa está temporariamente indisponível.':'Envie sua planta e monte os cômodos. Conecte sua casa para acompanhar os aparelhos.');render();
 }catch(e){lock(e)}
}
init();

$('furnitureType').onchange=()=>{editingObject=null;const f=FURNITURE[$('furnitureType').value];$('tableWidth').value=f.width;$('tableDepth').value=f.depth;$('tableRotation').value=0;};

$('openArchitecture').onclick=attempt(async()=>{
 if(!project.plan)throw Error('Anexe a planta para abrir seu projeto em 3D.');
 if($('analyze').disabled)return;
 if(!project.rooms.length){
  if(!suggestedRooms)await $('analyze').onclick();
  if(suggestedRooms)$('suggestion').scrollIntoView({block:'start'});
  return;
 }
 project=project.metersPerUnit?validateProject(project):approximateFurnishing(project);
 await api('/project','PUT',project);
 location.href='modelo/index.html?projeto=minha';
});

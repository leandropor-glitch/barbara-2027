import * as THREE from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {buildArchitecture} from './architecture.mjs';
import {buildProjectScene} from './project-scene.mjs';
import {EffectComposer} from './vendor/addons/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/addons/postprocessing/RenderPass.js';
import {SSAOPass} from './vendor/addons/postprocessing/SSAOPass.js';
import {OutputPass} from './vendor/addons/postprocessing/OutputPass.js';
const $=s=>document.querySelector(s);
try {
const renderer=new THREE.WebGLRenderer({canvas:$('#scene'),antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#eeece6');
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.45;
let savedProject=null;const ownProject=new URLSearchParams(location.search).get('projeto')==='minha';
if(ownProject){const response=await fetch('/barbara/api/casa4d/project',{credentials:'same-origin',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error(response.status===401?'Entre na sua conta para abrir sua planta.':'Não foi possível abrir sua planta salva.');savedProject=(await response.json()).project;if(!savedProject)throw Error('Salve e calibre sua planta no editor antes de abrir a visualização.');}
const architecture=savedProject?buildProjectScene(THREE,savedProject):buildArchitecture(THREE);scene.add(architecture.group);
if(savedProject){$('#lights').hidden=true;$('.caption h1').textContent=savedProject.name||'Minha casa';$('.caption p').textContent=savedProject.rooms.length+' ambientes · projeto salvo';$('.caption span').textContent='SUA PLANTA / VISUALIZAÇÃO 3D';$('.disclosure').firstChild.textContent='Geometria do projeto salvo · Visualização sem envio de comandos ';}

const sun=new THREE.DirectionalLight(0xfff1dc,3.2);sun.position.set(-6,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:30});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;sun.shadow.radius=4;scene.add(sun);
const hemi=new THREE.HemisphereLight(0xeaf3ff,0xa9977b,1.3);scene.add(hemi);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0xe5e1d8,roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.22;floor.receiveShadow=true;scene.add(floor);
const camera=new THREE.PerspectiveCamera(42,1,.03,200);camera.position.set(9,8,12);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.target.set(0,.6,0);controls.minDistance=.3;controls.maxDistance=28;controls.maxPolarAngle=Math.PI*.495;
const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});
const composer=new EffectComposer(renderer,target);composer.addPass(new RenderPass(scene,camera));
const ao=new SSAOPass(scene,camera,1,1);ao.kernelRadius=.14;ao.minDistance=.001;ao.maxDistance=.12;composer.addPass(ao);composer.addPass(new OutputPass());
const views={perspective:{p:[9,8,12],t:[0,.5,0],name:'Perspectiva'},plan:{p:[0,17,.001],t:[0,0,0],name:'Planta humanizada'},living:{p:[-3.6,1.55,2.9],t:[0,1.2,-2],name:'Estar'},dining:{p:[-1.7,1.55,3.3],t:[1.5,.85,2.1],name:'Jantar'},kitchen:{p:[1.3,1.6,2.7],t:[3.3,1.1,-1.7],name:'Cozinha'}};
if(savedProject){const size=architecture.bounds.size,extent=Math.max(size[0],size[1],3);views.perspective.p=[extent*.8,extent*.75,extent*.95];views.plan.p=[0,extent*1.8,.001];
for(const key of ['living','dining','kitchen'])delete views[key];
const nav=document.querySelector('nav');nav.querySelectorAll('[data-view]').forEach(b=>{if(!['plan','perspective'].includes(b.dataset.view))b.remove();});
architecture.bounds.rooms.forEach((room,i)=>{const key='room-'+i,[x,z]=room.center;views[key]={p:room.cameraPosition||[x,1.6,z],t:room.cameraTarget||[x,1.3,z-.1],name:room.name};const button=document.createElement('button');button.dataset.view=key;button.append(String(i+3).padStart(2,'0')+' ');const label=document.createElement('span');label.textContent=room.name;button.append(label);nav.append(button);});
controls.maxDistance=Math.max(28,extent*5);camera.far=Math.max(200,extent*8);camera.updateProjectionMatrix();}

let transition=null,touring=false,tourStart=0,night=false,lights=true,view='perspective';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function go(name){$('#scene').dataset.transition='moving';view=name;const v=views[name];const endpoint=new THREE.Vector3(...v.p);if(['perspective','plan'].includes(name)&&camera.aspect<1)endpoint.multiplyScalar(.95/camera.aspect);transition={start:performance.now(),duration:reduced?1:1800,p:camera.position.clone(),t:controls.target.clone(),endP:endpoint,endT:new THREE.Vector3(...v.t)};$('#viewLabel').textContent=v.name;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(architecture.ceiling)architecture.ceiling.visible=false;if(architecture.cutaway){architecture.cutaway.visible=!!savedProject||!['perspective','plan'].includes(name);architecture.cutaway.scale.y=savedProject&&['perspective','plan'].includes(name)?.22:1;}document.querySelector('.caption').hidden=!['perspective','plan'].includes(name);}
function stopTour(){touring=false;$('#tour').setAttribute('aria-pressed','false');$('#tour').textContent='▷ Passeio';}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{stopTour();go(b.dataset.view)}));
controls.addEventListener('start',()=>{transition=null;$('#scene').dataset.transition='idle';stopTour();if(architecture.ceiling)architecture.ceiling.visible=!['perspective','plan'].includes(view)});
$('#tour').onclick=()=>{touring=!touring;$('#tour').setAttribute('aria-pressed',String(touring));$('#tour').textContent=touring?'Ⅱ Pausar':'▷ Passeio';if(touring){tourStart=performance.now();lastTourIndex=0;go('perspective')}};
function illumination(){sun.intensity=night?.12:3.2;hemi.intensity=night?.22:1.3;scene.environmentIntensity=night?.14:.45;scene.background.set(night?'#242725':'#eeece6');architecture.lights.forEach(l=>{l.visible=lights});if(architecture.materials?.emit)architecture.materials.emit.emissiveIntensity=lights?2:0;$('#lights').textContent=lights?'Luzes acesas':'Luzes apagadas';$('#lights').setAttribute('aria-pressed',String(lights));$('#day').textContent=night?'Cena noturna':'Luz do dia';$('#day').setAttribute('aria-pressed',String(night));}
function garageCar(){
 const garage=architecture.bounds?.rooms?.find(room=>/\bgaragem\b/i.test(room.name));
 if(!garage)return null;
 const [x,z]=garage.center;
 const car=new THREE.Group();
 const steel=new THREE.MeshStandardMaterial({color:0x909ba3,metalness:.68,roughness:.38});
 const black=new THREE.MeshStandardMaterial({color:0x242d34,roughness:.6});
 function box(width,height,depth,material,px,py,pz){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
  mesh.position.set(px,py,pz);mesh.castShadow=true;car.add(mesh);return mesh;
 }
 box(1.52,.42,3.9,steel,0,.48,0);
 box(1.36,.45,1.75,black,0,.85,-.21).rotation.x=-.12;
 for(const dx of [-.74,.74])for(const dz of [-1.24,1.24]) {
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.19,12),black);
  wheel.rotation.z=Math.PI/2;wheel.position.set(dx,.27,dz);car.add(wheel);
 }
 car.scale.setScalar(.78);
 car.position.set(x,0,z);
 scene.add(car);
 return {car,x,z};
}
const vehicle=savedProject?garageCar():null;
function previewHour(hour){
 night=hour<6||hour>=19;
 lights=night||hour>=17;
 if(vehicle){
  const distance=hour<7?0:hour===7?1.6:hour===8?3.2:4.8;
  vehicle.car.position.set(vehicle.x,0,vehicle.z+distance);
  vehicle.car.visible=hour<=9||hour>=18;
  if(hour>=18)vehicle.car.position.set(vehicle.x,0,vehicle.z);
 }
 illumination();
 $('#previewHour').textContent=String(hour).padStart(2,'0')+'h · '+(vehicle&&hour>=7&&hour<=9?'Carro saindo · simulação':night?'Luz baixa':lights?'Luz alta':'Luz do dia');
}
$('#dayTimeline').oninput=event=>previewHour(Number(event.target.value));
$('#day').onclick=()=>{night=!night;illumination()};$('#lights').onclick=()=>{lights=!lights;illumination()};
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){$('#viewLabel').textContent='Tela cheia indisponível'}};
const resize=()=>{const r=$('#viewport').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();composer.setSize(r.width,r.height)};new ResizeObserver(resize).observe($('#viewport'));resize();
let lastTourIndex=0;const tour=Object.keys(views);
let frameCount=0,frameStart=performance.now();
function frame(now){frameCount++;if(now-frameStart>2000){$('#scene').dataset.fps=String(Math.round(frameCount*1000/(now-frameStart)));frameCount=0;frameStart=now;}if(touring){const hour=Math.floor((now-tourStart)/1300+6)%24;if(Number($('#dayTimeline').value)!==hour){$('#dayTimeline').value=hour;previewHour(hour);}const index=Math.floor((now-tourStart)/6500)%tour.length;if(index!==lastTourIndex){lastTourIndex=index;go(tour[index])}}
if(transition){let t=Math.min(1,(now-transition.start)/transition.duration);t=t*t*(3-2*t);camera.position.lerpVectors(transition.p,transition.endP,t);controls.target.lerpVectors(transition.t,transition.endT,t);if(t>=1){transition=null;$('#scene').dataset.transition='idle';if(architecture.ceiling)architecture.ceiling.visible=!['perspective','plan'].includes(view);}}controls.update();composer.render();requestAnimationFrame(frame)}
if(architecture.cutaway)architecture.cutaway.visible=!!savedProject;go('perspective');previewHour(Number($('#dayTimeline').value));renderer.render(scene,camera);$('#loading').hidden=true;$('#scene').dataset.ready='true';$('#scene').dataset.meshes=String(architecture.stats?.meshes??architecture.group.children.length);requestAnimationFrame(frame);
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();$('#error').hidden=false;$('#error').textContent='A visualização 3D foi interrompida. Recarregue para recuperar o ambiente.'});
} catch(error){$('#loading').hidden=true;$('#error').hidden=false;$('#error').textContent='Não foi possível iniciar a visualização 3D neste navegador. '+error.message;console.error(error)}

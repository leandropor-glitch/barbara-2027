import * as T from './vendor/three.module.js';
import {buildProjectScene} from './project-scene.mjs';
import {modelHouse} from './demo.mjs';
// Supply the authenticated project for a real account; omitted means explicitly fictional preview.
export function drawCasa4DThumbnail(canvas,project=null){
 const scene=new T.Scene(),p=project||modelHouse(),built=buildProjectScene(T,p);scene.background=new T.Color('#111318');scene.add(built.group);
 scene.add(new T.HemisphereLight(0xfff4e4,0x444b41,2.2));const sun=new T.DirectionalLight(0xffefd0,3);sun.position.set(8,15,5);scene.add(sun);
 const box=new T.Box3().setFromObject(built.group),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),span=Math.max(size.x,size.z,5);
 const camera=new T.PerspectiveCamera(40,1,.1,200);camera.position.set(center.x+span*.8,span*1.2,center.z+span);camera.lookAt(center);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const render=()=>{const w=canvas.clientWidth||400,h=canvas.clientHeight||220;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);};
 const observer=new ResizeObserver(render);observer.observe(canvas);render();canvas.setAttribute('role','img');canvas.setAttribute('aria-label',project?'Miniatura da planta cadastrada':'Miniatura da casa modelo fictícia');
 return ()=>{observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])m.dispose();});renderer.dispose();};
}

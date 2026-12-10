import {mountBarbara} from './barbara-orbital.mjs?v=final20261201';
// The renderer itself pauses/resumes bfcache and disposes a real page exit.
const mounted=new Map();
function mountAll(){
 const hero=document.getElementById('eyeHero');
 if(hero&&!hero.querySelector('canvas[data-barbara-orbital]')){
  const canvas=document.createElement('canvas');canvas.className='barbara-hero';canvas.setAttribute('data-barbara-orbital','');canvas.setAttribute('aria-hidden','true');hero.replaceChildren(canvas);
 }
 for(const canvas of document.querySelectorAll('canvas[data-barbara-orbital]')){
  const previous=mounted.get(canvas);
  if(previous&&!previous.destroyed)continue;
  const instance=mountBarbara(canvas,{animate:true});canvas.dataset.barbaraMounted='true';mounted.set(canvas,instance);
 }
}
mountAll();
addEventListener('pageshow',mountAll);
addEventListener('pagehide',event=>{if(!event.persisted){for(const instance of mounted.values())instance.destroy();mounted.clear();}});

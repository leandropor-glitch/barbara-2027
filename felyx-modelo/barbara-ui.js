/* Elementos da Barbara dentro da disposição do Felyx: planeta, abas com ícone e Receitas. */
(function(){
 'use strict';
 function abas(){
  var nav=document.querySelector('.appTabs');if(!nav||nav.dataset.barbara)return;nav.dataset.barbara='1';
  var rot={home:['◉','Barbara iA'],dashboard:['▦','Dashboard'],rooms:['⌂','Ambientes']};
  nav.querySelectorAll('[data-tab-target]').forEach(function(b){var r=rot[b.dataset.tabTarget];if(r){b.innerHTML='<b aria-hidden="true">'+r[0]+'</b><span>'+r[1]+'</span>';b.setAttribute('aria-label',r[1]);}});
  var rooms=nav.querySelector('[data-tab-target="rooms"]');
  var rec=document.createElement('button');rec.type='button';rec.setAttribute('role','tab');rec.dataset.tabTarget='receitas';rec.setAttribute('aria-selected','false');rec.setAttribute('aria-label','Receitas');
  rec.innerHTML='<b aria-hidden="true">♨</b><span>Receitas</span>';
  rec.addEventListener('click',function(){var hud=document.getElementById('hud');hud.dataset.tab='receitas';nav.querySelectorAll('[data-tab-target]').forEach(function(x){x.setAttribute('aria-selected',x===rec?'true':'false');});montarReceitas();});
  nav.insertBefore(rec,rooms);
 }
 function montarReceitas(){
  var box=document.getElementById('barbaraReceitas');
  if(!box){box=document.createElement('section');box.id='barbaraReceitas';box.setAttribute('aria-label','Receitas');document.getElementById('hud').appendChild(box);}
  if(box.dataset.montado)return;box.dataset.montado='1';
  var sec=document.createElement('section');sec.dataset.view='receitas';sec.className='view';box.appendChild(sec);
  if(!document.getElementById('barbaraReceitasCss')){var l=document.createElement('link');l.id='barbaraReceitasCss';l.rel='stylesheet';l.href='/app-barbara/receitas.css?v=recipes20261202';document.head.appendChild(l);}
  Promise.all([import('/app-barbara/receitas.mjs?v=recipes20261202'),window.BarbaraVoz?Promise.resolve(window.BarbaraVoz):Promise.resolve(null)]).then(function(r){
   var voz=r[1]||{};r[0].mountRecipes({local:!voz.requestRecipeExplanation,requestExplanation:voz.requestRecipeExplanation,stopExplanation:voz.stopRecipeExplanation||function(){}});
  }).catch(function(){});
 }
 function planeta(){
  var face=document.querySelector('.face');if(!face||document.getElementById('barbaraPlaneta'))return;
  var h=document.createElement('i');h.id='barbaraHalo';h.setAttribute('aria-hidden','true');face.appendChild(h);
  var c=document.createElement('canvas');c.id='barbaraPlaneta';c.setAttribute('aria-hidden','true');face.appendChild(c);
  /* 05/12/2026 (Leandro): "Conserta a proporção do Saturno". O desenho é quadrado: o quadro também fica quadrado,
     no menor lado da área do rosto, centrado e sem passar da largura da tela (iPad, Duo e telefone). */
  function medir(){var r=face.getBoundingClientRect();if(!r.width||!r.height)return;var lado=Math.min(r.width*1.36,r.height*1.36,(window.innerWidth||r.width)*.96);
   c.style.width=c.style.height=Math.round(lado)+'px';c.style.left=Math.round((r.width-lado)/2)+'px';c.style.top=Math.round((r.height-lado)/2)+'px';
   var hr=Math.round(lado*.57);h.style.width=hr+'px';try{window.dispatchEvent(new Event('resize'));}catch(e){}}
  medir();if(window.ResizeObserver)new ResizeObserver(medir).observe(face);window.addEventListener('orientationchange',function(){setTimeout(medir,300);});
  import('/app-barbara/assets/barbara-orbital.mjs').then(function(m){try{window.barbaraPlaneta=m.mountBarbara(c,{});vozNoPlaneta();}catch(e){}}).catch(function(){});
 }
 /* 05/12/2026 (Leandro): o ícone da Barbara anima quando ela fala. O planeta segue o volume da voz dela
    (mesmo medidor que move o anel do Felyx); ouvindo, pulsa de leve; pensando, respira; parada, fica quieto. */
 function vozNoPlaneta(){
  var p=window.barbaraPlaneta;if(!p||!p.setSpeechLevel||p._voz)return;p._voz=1;
  var nivel=0,t0=performance.now(),face=document.querySelector('.face');
  function lerEstado(){try{return typeof state!=='undefined'?state:(document.getElementById('hud')||{}).dataset.state;}catch(e){return 'idle';}}
  function lerVolume(){try{return (typeof conv!=='undefined'&&conv&&conv.getOutputVolume)?Number(conv.getOutputVolume())||0:0;}catch(e){return 0;}}
  function passo(now){
   if(p.destroyed)return;
   var st=lerEstado(),t=(now-t0)/1000,alvo=0;
   if(st==='speaking')alvo=Math.min(1,.38+lerVolume()*2.6+.08*Math.sin(t*9));
   else if(st==='listening')alvo=.12+.05*Math.sin(t*3);
   else if(st==='thinking')alvo=.22+.12*Math.sin(t*6);
   nivel+=(alvo-nivel)*(alvo>nivel?.35:.12);
   p.setSpeechLevel(nivel<.01?0:nivel);
   if(face)face.style.setProperty('--fala',(nivel<.01?0:nivel).toFixed(3));
   requestAnimationFrame(passo);
  }
  requestAnimationFrame(passo);
 }
 function pronto(){abas();planeta();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pronto);else pronto();
})();

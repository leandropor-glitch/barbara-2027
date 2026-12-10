/* VINCI: postura progressiva, sem recarga nem alteração da sessão de voz. */
(() => {
  'use strict';
  if (window.VinciDobra) return;
  const root = document.documentElement;
  const horizontal = matchMedia('(horizontal-viewport-segments: 2)');
  const vertical = matchMedia('(vertical-viewport-segments: 2)');
  let native = null, seenFold = false, last = '', pending = false;
  const rect = r => r && ['left','top','width','height'].every(k => Number.isFinite(r[k])) && r.width > 0 && r.height > 0
    ? {left:r.left,top:r.top,width:r.width,height:r.height} : null;
  function refresh() {
    pending = false;
    const w = innerWidth, h = innerHeight;
    let segments = Array.from(window.viewport?.segments || window.visualViewport?.segments || []).map(rect).filter(Boolean);
    const folded = navigator.devicePosture?.type === 'folded';
    if (folded || segments.length > 1 || horizontal.matches || vertical.matches) seenFold = true;
    if (segments.length < 2 && (horizontal.matches || vertical.matches)) {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none';
      document.documentElement.appendChild(probe);
      const envRect = (x,y) => {
        for (const k of ['left','top','width','height']) probe.style[k] = `env(viewport-segment-${k} ${x} ${y}, -1px)`;
        const style = getComputedStyle(probe);
        return rect(Object.fromEntries(['left','top','width','height'].map(k => [k,parseFloat(style[k])])));
      };
      segments = [envRect(0,0),envRect(horizontal.matches ? 1 : 0,vertical.matches ? 1 : 0)].filter(Boolean);
      probe.remove();
    }
    let posture = 'normal', axis = null, source = 'web';
    if (native) {
      source = 'native';
      if (native.status === 'closed') posture = 'fechado';
      else if (native.status === 'fullyOpen') posture = w > h ? 'aberto-deitado' : 'aberto';
      else if (native.status === 'partiallyOpen') {
        axis = native.dobra;
        posture = axis === 'horizontal' ? 'notebook' : 'livro';
      }
      if (native.segmentos?.length === 2) segments = native.segmentos;
    } else if (seenFold) {
      if (segments.length > 1 || horizontal.matches || vertical.matches || folded) {
        axis = vertical.matches ? 'horizontal' : horizontal.matches ? 'vertical' :
          segments.length > 1 ? (segments[1].top !== segments[0].top ? 'horizontal' : 'vertical') : null;
        // Sem geometria, não inventar a posição da dobradiça.
        posture = axis ? (axis === 'horizontal' ? 'notebook' : 'livro') : 'normal';
      } else posture = w <= 330 ? 'fechado' : w > h ? 'aberto-deitado' : 'aberto';
    }
    // Sem geometria real, não inventar a posição nem a largura da dobra.
    if (axis && segments.length < 2) { posture = 'normal'; axis = null; }
    const active = posture !== 'normal';
    if (!segments.length || segments.length === 1) {
      segments = [{left:0,top:0,width:w,height:h}];
    }
    segments.sort((a,b) => a.top-b.top || a.left-b.left);
    let a = segments[0], b = segments[1];
    if (!b) {
      if (posture === 'aberto' || posture === 'aberto-deitado') {
        a = {left:0,top:0,width:w/2,height:h}; b = {left:w/2,top:0,width:w/2,height:h};
        if (posture === 'aberto-deitado') [a,b] = [b,a];
      } else b = a;
    }
    [a,b].forEach((r,i) => Object.entries(r).forEach(([k,v]) => root.style.setProperty(`--duo-${i}-${k}`, `${v}px`)));
    root.dataset.postura = posture;
    root.toggleAttribute('data-duo', active);
    root.toggleAttribute('data-duo-hud', !!document.querySelector('#hud .stage .center'));
    const detail = {postura:posture, origem:source, segmentos:segments, angulo:native?.angulo ?? null};
    const signature = JSON.stringify(detail);
    if (signature !== last) { last = signature; window.dispatchEvent(new CustomEvent('vinci:postura',{detail})); }
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(refresh); } }
  function receiveNative(d) {
    if (!d || !['normal','closed','fullyOpen','partiallyOpen'].includes(d.status)) return;
    if (d.status === 'partiallyOpen' && !['horizontal','vertical'].includes(d.dobra)) return;
    if (d.angulo != null && (!Number.isFinite(d.angulo) || d.angulo < 0 || d.angulo > 180)) return;
    if (d.status === 'normal') { native = null; refresh(); return; }
    native = {status:d.status, dobra:d.dobra, angulo:d.angulo, segmentos:Array.isArray(d.segmentos) ? d.segmentos.map(rect).filter(Boolean) : null};
    refresh();
  }
  window.addEventListener('vinci:postura-nativa', e => receiveNative(e.detail));
  if (window.__vinciPosturaNativa) receiveNative(window.__vinciPosturaNativa);
  window.addEventListener('resize',schedule);
  window.addEventListener('orientationchange',schedule);
  window.visualViewport?.addEventListener('resize',schedule);
  window.viewport?.addEventListener?.('resize',schedule);
  navigator.devicePosture?.addEventListener('change',schedule);
  horizontal.addEventListener('change',schedule); vertical.addEventListener('change',schedule);
  window.VinciDobra = Object.freeze({refresh:schedule, get postura(){return root.dataset.postura;}});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',refresh,{once:true});
  refresh();
})();

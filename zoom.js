// Mobile viewport shared by connected app, local preview and account pages.
(() => {
  'use strict';
  const root = document.documentElement;
  root.setAttribute('data-barbara-touch', '');
  const editable = element => element?.closest?.('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable]:not([contenteditable="false"])');
  const cancel = event => { if (event.cancelable) event.preventDefault(); };
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(name, cancel, {passive: false});
  }
  document.addEventListener('touchmove', event => {
    if (event.touches?.length > 1) cancel(event);
  }, {passive: false});
  document.addEventListener('dblclick', event => {
    if (!editable(event.target)) cancel(event);
  }, {passive: false});
  // Do not cancel touchstart/end or synthesize clicks: taps, selection and scroll
  // keep their native behavior. CSS declares the viewport gesture policy upfront.
  const viewport = window.visualViewport;
  let restingHeight = window.innerHeight;
  let restingWidth = window.innerWidth;
  let frame = 0;
  function fit() {
    frame = 0;
    if (Math.abs((viewport?.scale || 1) - 1) > 0.01) return;
    const height = Math.max(1, viewport?.height || window.innerHeight);
    const width = window.innerWidth;
    const active = editable(document.activeElement);
    if (!active || Math.abs(width - restingWidth) > 80) {
      restingHeight = Math.max(window.innerHeight, height);
      restingWidth = width;
    }
    const hidden = Math.max(window.innerHeight - height, restingHeight - height);
    const keyboard = Boolean(active && hidden > Math.max(120, restingHeight * 0.18));
    const top = Math.max(0, viewport?.offsetTop || 0);
    root.style.setProperty('--barbara-viewport-height', height + 'px');
    root.style.setProperty('--barbara-viewport-top', top + 'px');
    root.toggleAttribute('data-keyboard-open', keyboard);
    if (keyboard && active) {
      const bounds = active.getBoundingClientRect();
      if (bounds.top < top + 12 || bounds.bottom > top + height - 64) {
        active.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'instant'});
      }
    }
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(fit); }
  viewport?.addEventListener('resize', schedule);
  viewport?.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  document.addEventListener('DOMContentLoaded', schedule, {once: true});
  fit();
})();

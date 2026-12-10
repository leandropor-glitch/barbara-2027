
// Deslizar o dedo para o lado troca de aba (pedido do Leandro, 11/11/2026): da direita para a esquerda vai
// para a próxima aba da barra; da esquerda para a direita volta. Não atrapalha rolagens, campos e a edição dos botões.
(function(){
  let x0 = null, y0 = 0, t0 = 0;
  const ignora = (el)=> !!(el && el.closest && el.closest('input,textarea,select,.roombar,.editor,.matrix[data-edit="1"],#materia[data-on="1"],[data-noswipe]'));
  addEventListener('touchstart', (e)=>{
    if(e.touches.length !== 1 || ignora(e.target)){ x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive:true });
  addEventListener('touchend', (e)=>{
    if(x0 === null) return;
    const p = e.changedTouches[0], dx = p.clientX - x0, dy = p.clientY - y0; x0 = null;
    if(Date.now() - t0 > 800 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const hud = document.getElementById('hud'); if(!hud) return;
    const abas = [...document.querySelectorAll('[data-tab-target]')].filter((b)=> b.offsetParent !== null);
    const i = abas.findIndex((b)=> b.dataset.tabTarget === hud.dataset.tab), j = i + (dx < 0 ? 1 : -1);
    if(i < 0 || j < 0 || j >= abas.length) return;
    abas[j].click();
  }, { passive:true });
})();


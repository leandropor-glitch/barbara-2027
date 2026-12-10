/* Minha casa no dashboard: botão Editar escolhe quais cenas aparecem (favoritas). 22/11/2026, Leandro.
 * Fora do modo Editar, tocar na cena aciona (fluxo do painel.js). Em Editar, tocar só mostra/esconde. */
(()=>{const KEY='barbara.cenasOcultas';
const box=document.getElementById('minhaCasa'),grid=document.getElementById('overviewScenes'),btn=document.getElementById('casaEditar');
if(!box||!grid||!btn)return;
const ler=()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch(e){return new Set()}};
const gravar=s=>{try{localStorage.setItem(KEY,JSON.stringify([...s]))}catch(e){}};
const nome=el=>(el.textContent||'').replace('◇','').trim();
const aplicar=()=>{const ocultas=ler();grid.querySelectorAll(':scope>button,:scope>span').forEach(el=>el.classList.toggle('fora',ocultas.has(nome(el))))};
new MutationObserver(aplicar).observe(grid,{childList:true});aplicar();
btn.addEventListener('click',()=>{const on=!box.classList.contains('editando');box.classList.toggle('editando',on);btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Concluir':'Editar'});
grid.addEventListener('click',e=>{if(!box.classList.contains('editando'))return;let el=e.target;while(el&&el.parentElement!==grid)el=el.parentElement;if(!el||!/^(BUTTON|SPAN)$/.test(el.tagName))return;
 e.stopPropagation();e.preventDefault();const ocultas=ler(),n=nome(el);ocultas.has(n)?ocultas.delete(n):ocultas.add(n);gravar(ocultas);aplicar()},true);
})();

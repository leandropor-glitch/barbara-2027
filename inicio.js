import {mountBarbara} from '/app-barbara/assets/barbara-orbital.mjs?v=final20261201';
(()=>{
const $=s=>document.querySelector(s);
const olho=mountBarbara($('#olho'));
window.barbaraDashboardOrbital=olho;
// The renderer owns pagehide/pageshow so bfcache restores animation.
window.palanteerProfile=fetch('/barbara/api/ia/perfil',{credentials:'same-origin',cache:'no-store'}).then(async r=>{if(!r.ok)throw Object.assign(Error('perfil_indisponivel'),{status:r.status});const p=await r.json();if(!p.authenticated)throw Object.assign(Error('nao_autenticado'),{status:401});$('#plano').textContent=p.plano||'Plano não confirmado';if(p.nome_cliente){$('#ola').textContent='Olá, '+p.nome_cliente.split(' ')[0]+'!';$('#avatar').textContent=p.nome_cliente[0].toUpperCase()}document.querySelectorAll('.nomeIA').forEach(el=>el.textContent='Barbara iA');return p});
window.palanteerProfile.catch(e=>{if(e&&e.status===401&&!/\/login\//.test(location.pathname))location.replace('/app-barbara/login/');}); // 03/12 Claude: sem conta abre a tela Entrar (padrão Felyx/Leda/Leo), com link de Primeiro acesso
window.palanteerProfile.catch(error=>{const login=error.status===401;$('#plano').textContent=login?'Entrar':error.status===403?'Acesso indisponível':'Conexão indisponível';$('#olaSub').textContent=login?'Entre na sua conta para carregar seus dados.':error.status===403?'Não foi possível acessar esta conta.':'Não foi possível conectar agora. Sua sessão foi mantida; tente novamente.'});
/* Identidade Barbara iA fixa; apenas o nome do cliente vem da conta. */
const ler=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
try{const u=new URL(location.href);if(u.searchParams.has('s')){u.searchParams.delete('s');history.replaceState(null,'',u.pathname+u.search+u.hash)}}catch(e){}
const IA='Barbara iA', CLI=ler('barbara_nome_cliente');
document.querySelectorAll('.nomeIA').forEach(el=>el.textContent=IA);
if(CLI){$('#ola').textContent='Olá, '+CLI.split(' ')[0]+'!';$('#avatar').textContent=CLI[0].toUpperCase()}
const h=new Date().getHours();$('#olaSub').textContent=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+'. A '+IA+' está pronta para ouvir.';
/* menu no celular */
const B=$('#burger'),abrir=v=>{document.body.classList.toggle('menu',v);B.setAttribute('aria-expanded',v?'true':'false');B.setAttribute('aria-label',v?'Fechar menu':'Abrir menu')};
B.addEventListener('click',()=>abrir(!document.body.classList.contains('menu')));
$('#veil').addEventListener('click',()=>abrir(false));
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')abrir(false)});
document.querySelectorAll('#side .sl').forEach(a=>a.addEventListener('click',()=>abrir(false)));
addEventListener('resize',()=>{if(innerWidth>760)abrir(false)});
$('#sair').onclick=async(ev)=>{ev.preventDefault();const b=ev.currentTarget;b.textContent='Saindo…';try{const r=await fetch('/barbara/api/conta/sair',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error();try{for(const k of ['barbara_sessao','barbara_nome_cliente','barbara_nome_ia','barbara_plano'])localStorage.removeItem(k)}catch{}location.replace('/app-barbara/login/')}catch{b.textContent='Sair — tente novamente';b.setAttribute('aria-label','Falha ao encerrar a sessão. Tentar novamente')}};
})();

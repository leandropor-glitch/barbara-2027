/* 03/12/2026 Claude: quem já está logado não vê a tela de entrar de novo.
   Se a sessão salva neste aparelho for aceita pelo servidor, volta direto para o app. */
(()=>{try{
 if(/[?&]conta=excluida/.test(location.search))return;
 const a=JSON.parse(localStorage.getItem('barbara.github.session.v1')||'null');
 if(!a||!a.accessToken||!(a.expiresAt>Date.now()/1000))return;
 fetch('/barbara/api/conta',{cache:'no-store'}).then(r=>{if(r.ok)location.replace('/app-barbara/'+(/conectar=google/.test(location.search)?'#geral':''));}).catch(()=>{});
}catch{}})();

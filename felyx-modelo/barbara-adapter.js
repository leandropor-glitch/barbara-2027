/* Barbara iA sobre a página do Felyx (04/12/2026). Roda antes dos scripts do Felyx.
 * Sessão: a da Barbara (barbara.github.session.v1, servidor da Barbara). O Felyx enxerga o mesmo token como SESSAO.
 * Sem sessão: volta para o login da Barbara. Nada do Felyx (conta, senha, dados) é usado. */
(function(){
 'use strict';
 var KEY='barbara.github.session.v1',HOME='/app-barbara/app.html';
 function sessao(){try{var a=JSON.parse(localStorage.getItem(KEY)||'null');return a&&a.tokenType==='Bearer'&&a.accessToken&&a.expiresAt>Date.now()/1000?a:null;}catch(e){return null;}}
 var publicado=location.origin==='https://leandropor-glitch.github.io';
 var a=sessao();
 try{if(a){localStorage.setItem('felyx_sessao',a.accessToken);}else{localStorage.removeItem('felyx_sessao');localStorage.removeItem('felyx.sessao');}}catch(e){}
 window.barbaraLogin=function(){location.replace('/app-barbara/login/?next='+encodeURIComponent(HOME+location.search));};
 if(!a&&publicado)window.barbaraLogin();
 window.BarbaraFelyx={sessao:sessao,publicado:publicado};
})();

// Atalho na tela inicial (iPhone e Android). Ordem do Leandro, 19/11/2026.
// Atalho sem token ou sessão na URL. Acesso continua autenticado pelo cookie.
(function(){
  'use strict';
  function standalone(){
    try{ if(window.matchMedia && matchMedia('(display-mode: standalone)').matches) return true; }catch(e){}
    return navigator.standalone === true;
  }
  function ler(k){ try{ return localStorage.getItem(k) || ''; }catch(e){ return ''; } }
  function gravar(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }

  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua);
  var iosSafari = ios && /Safari\//.test(ua) && /Version\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|GmailApp|Line\//.test(ua);

  // Cookie de sessão fica no navegador. Atalhos nunca carregam credenciais na URL.
  function linkAtalho(){return location.origin + '/app-barbara/';}
  if(standalone()) return;

  var FECHADO = 'barbara_instalar_fechado';
  var adiado = null;
  addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); adiado = e; montar(); });
  addEventListener('appinstalled', function(){ gravar(FECHADO, '1'); esconder(); });

  var card = document.createElement('section');
  card.className = 'instalar'; card.id = 'instalarCard'; card.hidden = true;
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-labelledby', 'instalarTitulo');
  var lugar = document.getElementById('instalarLugar');
  if(lugar){ card.classList.add('noFluxo'); lugar.appendChild(card); } else document.body.appendChild(card);

  function el(tag, attrs, filhos){
    var n = document.createElement(tag);
    for(var k in (attrs || {})) n.setAttribute(k, attrs[k]);
    (filhos || []).forEach(function(f){ n.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return n;
  }
  function passos(lista){ return el('ol', {}, lista.map(function(p){ return el('li', {}, [p]); })); }

  function montar(){
    var corpo = [];
    if(ios && iosSafari){
      corpo.push(passos([
        ['Toque em ', el('b', {}, ['Compartilhar']), ' (o ícone de compartilhamento).'],
        ['Role e toque em ', el('b', {}, ['“Adicionar à Tela de Início”']), '.'],
        ['Toque em ', el('b', {}, ['“Adicionar”']), '.']
      ].map(function(x){ return el('span', {}, x); })));
    }else if(ios){
      corpo.push(el('p', {}, ['Abra este link no Safari para instalar. Toque nos três pontinhos e escolha ', el('b', {}, ['“Abrir no Safari”']), '.']));
      var copiar = el('button', { type:'button', 'class':'acao sec' }, ['Copiar link']);
      copiar.addEventListener('click', function(){
        var url = linkAtalho();
        var ok = function(){ copiar.textContent = 'Link copiado'; };
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function(){ copiaAntiga(url) && ok(); });
        else if(copiaAntiga(url)) ok();
      });
      corpo.push(copiar);
    }else if(adiado){
      var inst = el('button', { type:'button', 'class':'acao' }, ['Instalar app']);
      inst.addEventListener('click', function(){
        var ev = adiado; adiado = null;
        try{ ev.prompt(); ev.userChoice.then(function(r){ if(r && r.outcome === 'accepted'){ gravar(FECHADO, '1'); esconder(); } else montar(); }); }catch(e){ montar(); }
      });
      corpo.push(inst);
    }else if(android){
      corpo.push(passos([
        ['Toque nos três pontinhos (⋮) no canto de cima.'],
        ['Toque em ', el('b', {}, ['“Instalar app”']), ' ou ', el('b', {}, ['“Adicionar à tela inicial”']), '.'],
        ['Confirme.']
      ].map(function(x){ return el('span', {}, x); })));
    }
    if(!ios && !android && !adiado){corpo.push(el('p',{},['No menu do navegador, procure a opção de criar atalho ou instalar esta página, quando disponível. Você também pode salvar este endereço nos favoritos.']));}
    corpo.push(el('a',{href:linkAtalho()},['Abrir endereço do atalho']));
    corpo.push(el('p',{},['O atalho abre a Barbara iA. Se a sessão expirar, entre novamente na sua conta.']));
    var fechar = el('button', { type:'button', 'class':'fechar', 'aria-label':'Fechar' }, ['×']);
    fechar.addEventListener('click', function(){ gravar(FECHADO, '1'); esconder(); });
    card.replaceChildren.apply(card, [fechar, el('h2', { id:'instalarTitulo' }, ['Leve a Barbara iA para a tela inicial'])].concat(corpo));
  }
  function copiaAntiga(t){
    try{ var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); var r = document.execCommand('copy'); a.remove(); return r; }catch(e){ return false; }
  }
  function mostrar(){ montar(); card.hidden = false; }
  function esconder(){ card.hidden = true; }
  addEventListener('hashchange', esconder);
  document.addEventListener('visibilitychange', function(){ if(document.hidden) esconder(); });

  var menu = document.getElementById('instalarMenu');
  if(menu){ menu.hidden = false; menu.addEventListener('click', mostrar); }
})();

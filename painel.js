import './inicio.js?v=entrada20261202';
import {mountPhoneEditor} from './account-phone.mjs?v=final20261201';
import {mountAccountDeletion} from './account-deletion.mjs?v=account-delete-20261203';
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:''}catch{return ''}};
const VIEWS=['barbara','geral','casa','casa4d','noticias','cotacoes','config','upgrade','receitas'];
const PLANS=['Starter','Pro','Full'];
let profile=null,NEWS=[],newsFilter='tudo';
let houseView=null,houseViewReady=Promise.resolve(),houseRefreshTask=null,houseRefreshPending=false,projectedRefreshPending=false;
// One reader loop per document: a mutation during an active read queues a fresh pass.
function refreshHouseViews(event){
 if(!profile)return Promise.resolve();
 houseRefreshPending=true;
 if(event?.detail?.source!=='projected-editor')projectedRefreshPending=true;
 if(houseRefreshTask)return houseRefreshTask;
 houseRefreshTask=(async()=>{
  do{
   houseRefreshPending=false;const refreshProjected=projectedRefreshPending;projectedRefreshPending=false;
   await Promise.allSettled([loadHouse(),houseViewReady.then(()=>refreshProjected?houseView?.refresh?.({automatic:true}):undefined)]);
  }while(houseRefreshPending);
 })().finally(()=>{houseRefreshTask=null;});
 return houseRefreshTask;
}
addEventListener('barbara:structure-changed',refreshHouseViews);
addEventListener('pageshow',event=>{if(event.persisted)refreshHouseViews();});
function ir(){
 const hash=location.hash.slice(1);
 let target=hash==='planos'?'upgrade':VIEWS.includes(hash)?hash:'barbara';
 if(target==='upgrade') $('#upgradeTitle').textContent='Consumo dos testes';
 if(target==='casa4d' && profile && profile.plano!=='Full' && profile.capabilities?.projectedStructure!==true){
  if(PLANS.includes(profile.plano)) {
   $('#upgradeTitle').textContent='Seu plano não inclui Casa 4D';
   target='upgrade';
  } else target='geral';
 }
 document.documentElement.dataset.screen=target;
 $$('.view').forEach(e=>e.hidden=e.dataset.view!==target);
 $$('#side .sl[data-v],.mobile-nav [data-v]').forEach(e=>e.classList.toggle('on',e.dataset.v===target));
 scrollTo(0,0);
}
function planGates(){
 const eligible=profile.plano==='Full'||profile.capabilities?.projectedStructure===true;
 const next=PLANS.includes(profile.plano)?PLANS[PLANS.indexOf(profile.plano)+1]:null;
 $('#casa4dEntitlement').textContent=eligible?'Abra seu projeto em 4D':'Seu plano não inclui Casa 4D';
 $('#usageOffer').textContent='Consumo dos testes ↗';
 ir();
}
addEventListener('hashchange',()=>{ir();if(['geral','casa','casa4d'].includes(document.documentElement.dataset.screen))refreshHouseViews();});ir();
function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short'
  }) : '';
}
function formatChange(value) {
  return Number.isFinite(value)
    ? value.toLocaleString('pt-BR', {signDisplay:'exceptZero', maximumFractionDigits:2}) + '% no dia'
    : 'Variação do dia indisponível';
}
function newsImage(n){const image=safe(n.image||n.imageUrl||n.thumbnail);return image?`<span class="news-image"><img class="ni" src="${esc(image)}" alt="${esc(n.imageLabel||'Imagem publicada pela fonte')}" ${n.imageKind==='source_logo'?'style="object-fit:contain;padding:18px"':''} loading="lazy" referrerpolicy="no-referrer">${n.imageKind==='source_logo'?`<small>${esc(n.imageLabel||'Logo da fonte')}</small>`:''}</span>`:`<span class="ni vazio" aria-label="Fonte sem imagem">${esc(n.source||'NOTÍCIAS')}</span>`}
// 03/12/2026 (Leandro): cotações no padrão Leda/Felyx (ícone redondo, nome, valor e variação), na paleta da Barbara.
function mkGlyph(x){const t=(x.title+' '+(x.symbol||'')).toUpperCase();return t.includes('BTC')||t.includes('BITCOIN')?'₿':t.includes('EUR')?'€':t.includes('USD')||t.includes('DÓLAR')||t.includes('DOLAR')?'$':t.includes('IBOV')?'B3':t.includes('S&P')||t.includes('INX')?'S&P':t.includes('NASDAQ')?'NQ':esc(String(x.title||'?')[0])}
function mkPair(x){return (x.symbol||'').replace(':INDEXBVMF','').replace('-','/')||x.unit||''}
function mkValue(x){const n=Number(x.value),cur=x.unit==='R$'||x.unit==='US$';const v=n.toLocaleString('pt-BR',{maximumFractionDigits:n>=1000?0:2,minimumFractionDigits:n>=1000?0:2});return cur?`<b>${esc(x.unit)}</b>${v}`:`${v}<b> ${esc(x.unit||'')}</b>`}
function mkRows(items){return items.map(x=>{const c=Number(x.change),cls=c>0.05?'up':c<-0.05?'dn':'';return `<a class="mk-row" href="${esc(financeURL(x))}" target="_blank" rel="noopener noreferrer"><span class="mk-av" aria-hidden="true">${mkGlyph(x)}</span><span class="mk-nm"><b>${esc(x.title)}</b><small>${esc(mkPair(x))}</small></span><span class="mk-vals"><span class="mk-val">${mkValue(x)}</span><span class="mk-chg ${cls}">${Number.isFinite(c)?esc(c.toLocaleString('pt-BR',{signDisplay:'exceptZero',maximumFractionDigits:2}))+'% hoje':'—'}</span></span></a>`}).join('')}
function newsRender(){
 const list=newsFilter==='tudo'?NEWS:NEWS.filter(x=>x.category===newsFilter);
 $('#newsAll').innerHTML=list.map(n=>`<a class="nw" href="${esc(safe(n.url)||'https://www.google.com/search?q='+encodeURIComponent(n.title))}" target="_blank" rel="noopener noreferrer">${newsImage(n)}<span class="nb"><span class="nt">${esc(n.source)} · ${esc(formatDate(n.date))}</span><b>${esc(n.title)}</b></span></a>`).join('')||'<p>Nenhuma notícia disponível nesta categoria.</p>';
 $('#newsHighlight').textContent=NEWS[0]?.title||'Nenhuma notícia carregada.';
 const dn=$('#dashNews');if(dn)dn.innerHTML=NEWS.slice(0,3).map(n=>`<a class="dn-item" href="${esc(safe(n.url)||'https://www.google.com/search?q='+encodeURIComponent(n.title))}" target="_blank" rel="noopener noreferrer">${newsImage(n)}<span class="nb"><span class="nt">${esc(n.source)}</span><b>${esc(n.title)}</b></span></a>`).join('')||'<p class="vx-empty">Notícias indisponíveis agora.</p>';
}
$('#newsF').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;newsFilter=b.dataset.c;$$('#newsF button').forEach(x=>x.classList.toggle('on',x===b));newsRender()});
function financeURL(item){const symbols={'USD-BRL':'USD-BRL','EUR-BRL':'EUR-BRL','BTC-USD':'BTC-USD','BTC-BRL':'BTC-BRL','IBOV:INDEXBVMF':'IBOV:INDEXBVMF','.INX:INDEXSP':'.INX:INDEXSP','.IXIC:INDEXNASDAQ':'.IXIC:INDEXNASDAQ'};if(symbols[item.symbol])return 'https://www.google.com/finance/quote/'+symbols[item.symbol];const t=item.title.toUpperCase();const pair=t.includes('IBOV')?'IBOV:INDEXBVMF':t.includes('S&P')?'.INX:INDEXSP':t.includes('NASDAQ')?'.IXIC:INDEXNASDAQ':t.includes('BTC')||t.includes('BITCOIN')?(t.includes('BRL')?'BTC-BRL':'BTC-USD'):t.includes('EUR')||t.includes('EURO')?'EUR-BRL':t.includes('USD')||t.includes('DÓLAR')?'USD-BRL':null;return pair?'https://www.google.com/finance/quote/'+pair:'https://www.google.com/finance/?q='+encodeURIComponent(item.title)}
async function panels(){if(document.hidden||!profile)return;try{const r=await fetch('/barbara/api/ia/paineis',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error();const j=await r.json(),p=j.panels||[];const news=p.find(x=>x.kind==='noticias'),market=p.find(x=>x.kind==='mercado');NEWS=news?.items||[];newsRender();$('#newsAt').textContent=news?(j.shared?'Fonte compartilhada · ':'Leitura salva em ')+new Date(news.observedAt).toLocaleString('pt-BR'):'Ainda não há leitura de notícias salva.';const rows=mkRows(market?.items||[]),html=rows?`<div class="vx-panel"><div class="vx-ph"><span class="vx-k"><i></i>mercado</span><span class="vx-pr">${market?new Date(market.observedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}</span></div><div class="mk-rows">${rows}</div></div>`:'<p>Nenhuma cotação carregada ainda.</p>';const dm=$('#dashMarket');if(dm)dm.innerHTML=rows||'<p class="vx-empty">Cotações indisponíveis agora.</p>';const dma=$('#dashMarketAt');if(dma)dma.textContent=market?new Date(market.observedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';const quote=market?.items?.[0];$('#quoteHighlight').textContent=quote?`${quote.title} · ${Number(quote.value).toLocaleString('pt-BR')} ${quote.unit} · ${formatChange(quote.change)}`:'Nenhuma cotação carregada.';$('#cotAll').innerHTML=html;$('#cotAt').textContent=market?(j.shared?'Fonte compartilhada · ':'Leitura salva em ')+new Date(market.observedAt).toLocaleString('pt-BR'):'Ainda não há leitura de mercado salva.'}catch{if(!NEWS.length)$('#newsHighlight').textContent='Notícias indisponíveis. Tentaremos novamente.';if(!$('#cotAll').querySelector('.cot'))$('#quoteHighlight').textContent='Cotações indisponíveis. Tentaremos novamente.';for(const id of ['newsAll','cotAll'])if(!$('#'+id).textContent.trim()||$('#'+id).querySelector('.sk'))$('#'+id).textContent='Não foi possível carregar. Tentaremos novamente.'}}
let houseEntities=[],pendingCommands=[],commandBusy=false,houseReadVersion=0;
async function apiHouse(body){const r=await fetch('/barbara/api/ia/comando',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error||'comando_indisponivel');return j}
async function prepareCommands(entities,action){if(commandBusy)return;commandBusy=true;pendingCommands=[];$('#houseExecute').disabled=true;$('#houseCommandResult').textContent='Preparando os comandos, sem acionar aparelhos…';$('#houseConfirmText').textContent=(action==='off'?'Desligar':action==='on'?'Ligar':'Ativar')+' '+entities.map(x=>x.name||x.entity_id).join(', ')+'?';$('#houseConfirm').showModal();try{for(const e of entities){const j=await apiHouse({phase:'prepare',deviceId:e.entity_id,action,value:null,idempotencyKey:crypto.randomUUID()});if(j.status!=='confirmation_required')throw Error('confirmacao_nao_disponivel');pendingCommands.push(j)}$('#houseCommandResult').textContent='Revise os aparelhos. Nada foi acionado.';$('#houseExecute').disabled=false}catch{$('#houseCommandResult').textContent='Não foi possível preparar este comando. Nenhum aparelho foi acionado.';pendingCommands=[]}finally{commandBusy=false}}
$('#houseCancel').addEventListener('click',()=>{if(commandBusy)return;pendingCommands=[];$('#houseConfirm').close()});
$('#houseExecute').addEventListener('click',async()=>{if(commandBusy||!pendingCommands.length)return;commandBusy=true;$('#houseExecute').disabled=true;let confirmed=0,total=pendingCommands.length;try{for(const p of pendingCommands){const r=await apiHouse({phase:'confirm',confirmation:p.confirmation,idempotencyKey:p.idempotencyKey,consent:true});if(r.confirmed===true)confirmed++;else break}$('#houseCommandResult').textContent=confirmed===total?`${confirmed} comando(s) confirmado(s) pelo hub.`:`${confirmed} de ${total} confirmado(s). O restante não foi confirmado; não repetimos automaticamente.`}catch{$('#houseCommandResult').textContent=`${confirmed} de ${total} confirmado(s). Houve falha; confira os estados antes de tentar novamente.`}finally{pendingCommands=[];commandBusy=false;loadHouse()}});
$('#housePower').addEventListener('click',()=>{const devices=houseEntities.filter(x=>['light','switch','fan'].includes(x.domain)&&!['unavailable','unknown'].includes(x.state));if(!devices.length||$('#housePower').disabled)return;const action=devices.some(x=>x.state==='on')?'off':'on';prepareCommands(devices,action)});
function canSwitch(item) {
 return ['light','switch','fan','media_player'].includes(item.domain) && !['unknown','unavailable'].includes(item.state);
}
async function loadHouse(){
 const readVersion=++houseReadVersion;
 const [live, saved]=await Promise.all([
  fetch('/barbara/api/casa/catalogo',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),
  fetch('/barbara/api/casa/estrutura',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
 ]);
 if(readVersion!==houseReadVersion)return;
 houseEntities=Array.isArray(live?.entities)?live.entities:[];
 const houseConnected=live?.connected===true||(live?.connected!==false&&profile?.capabilities?.catalog!==false&&houseEntities.length>0);
 if(!houseConnected)houseEntities=[];
 const readonly=live?.read_only===true||profile?.capabilities?.commands!==true;
 const houseName=live?.home_name;
 $('#houseName').textContent=houseName||'Minha casa';
 const lights=houseEntities.filter(x=>x.domain==='light');
 const known=lights.filter(x=>!['unknown','unavailable'].includes(x.state));
 const on=known.filter(x=>x.state==='on');
 $('#houseState').textContent=!houseConnected?'Nenhuma casa conectada nesta conta de teste.':lights.length?`${on.length} de ${lights.length} luzes acesas${known.length<lights.length?' · alguns estados indisponíveis':''}`:`${houseEntities.filter(x=>x.domain!=='scene').length} aparelhos na sua conta`;
 if(!googleBusy)$('#houseControlStatus').textContent=googleErro||googleLinha();
 const domains=[['light','Luzes'],['switch','Interruptores'],['climate','Climatização']];
 if(!houseConnected) $('#houseSummary').textContent='Nenhum aparelho conectado.';
 else if(readonly) $('#houseSummary').textContent=`${houseEntities.filter(x=>x.domain!=='scene').length} aparelhos conectados`;
 else $('#houseSummary').innerHTML=domains.map(([domain,name])=>{
  const devices=houseEntities.filter(x=>x.domain===domain);
  const active=devices.filter(x=>!['off','unknown','unavailable'].includes(x.state)).length;
  return `<span>${name} <b>${active}/${devices.length}</b></span>`;
 }).join('');
 const power=houseEntities.filter(x=>canSwitch(x)&&x.domain!=='media_player');
 $('#housePower').disabled=readonly||!power.length;
 $('#housePower').setAttribute('aria-label',power.some(x=>x.state==='on')?'Preparar desligamento de luzes, tomadas e ventiladores':'Preparar acionamento de luzes, tomadas e ventiladores');
 const scenes=houseEntities.filter(x=>x.domain==='scene');
 $('#overviewScenes').innerHTML=scenes.length?scenes.map((x,i)=>readonly?`<span>${esc(x.name||x.entity_id)}</span>`:`<button data-scene="${i}"><b>◇</b>${esc(x.name||x.entity_id)}</button>`).join(''):'<p>Nenhuma cena disponível.</p>';
 $('#overviewScenes').onclick=e=>{
  const button=e.target.closest('[data-scene]');
  const scene=button && scenes[Number(button.dataset.scene)];
  if(scene && !readonly)prepareCommands([scene],'activate');
 };
 renderHouseRooms(saved, readonly);
 $('#casaEditar').disabled=!houseConnected||!scenes.length;
 googleUI();
}
function renderHouseRooms(saved, readonly){
 const region=$('#houseRooms');
 const actual=new Map(houseEntities.map((item,index)=>[item.entity_id,{...item,index}]));
 const catalog=new Map((saved?.catalog||[]).map(item=>[item.id,item]));
 const rooms=saved?.rooms||[];
 const assignments=saved?.assignments||[];
 const used=new Set();
 const drawItem=(id, label)=>{
  const item=actual.get(id);
  const savedDevice=catalog.get(id);
  const type=(item?.domain||savedDevice?.kind)==='scene'?'Cena':'Aparelho';
  const title=esc(label||savedDevice?.name||item?.name||id);
  return `<li><span>${title}<small>${type}</small></span>${item&&!readonly&&canSwitch(item)?`<button class="btn" type="button" data-device="${item.index}">${item.state==='on'?'Desligar':'Ligar'}</button>`:''}</li>`;
 };
 const blocks=(saved?.floors||[]).map(floor=>{
  const groups=rooms.filter(room=>room.floorId===floor.id).map(room=>{
   const entries=assignments.filter(item=>item.roomId===room.id).map(item=>{used.add(item.entityId);return drawItem(item.entityId,item.name)});
   return `<section><h4>${esc(room.name)}</h4>${entries.length?`<ul>${entries.join('')}</ul>`:'<p>Nenhum dispositivo vinculado.</p>'}</section>`;
  });
  return `<section class="card house-floor"><h3>${esc(floor.name)}</h3>${groups.join('')||'<p>Nenhum ambiente vinculado.</p>'}</section>`;
 });
 const other=[...new Set([...catalog.keys(),...actual.keys()])].filter(id=>!used.has(id));
 if(other.length)blocks.push(`<section class="card house-floor"><h3>Sem ambiente vinculado</h3><ul>${other.map(id=>drawItem(id)).join('')}</ul></section>`);
 region.innerHTML=blocks.join('')||'<p>Nenhum aparelho ou ambiente importado.</p>';
 region.onclick=event=>{
  const button=event.target.closest('[data-device]');
  const item=button&&houseEntities[Number(button.dataset.device)];
  if(item&&!readonly&&canSwitch(item)) prepareCommands([item],item.state==='on'?'off':'on');
 };
}
async function usageDetails(){
 try{
  const response=await fetch('/barbara/api/ia/consumo',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('consumo');
  const data=await response.json(), known=data.known||{};
  if(data.unlimited){const u=data.test_usage||{};$('#usageProgress').value=0;$('#usagePercent').textContent='Ilimitado';$('#usageCaption').textContent=`${Number(u.text)||0} mensagens · ${Number(u.voice)||0} conversas por voz hoje`;$('#usageDetails').textContent='Conta administrativa VINCI: créditos internos ilimitados.';$('#creditStatus').textContent='Conta administrativa VINCI. Sem limite diário e sem cobrança.';for(const id of ['usageIncluded','usageReceipts','usageTokens'])$('#'+id).textContent='—';return;}
  if(data.test_mode){
   const used=data.test_usage||{},limits=data.test_limits||{},text=Number(used.text)||0,voice=Number(used.voice)||0,textLimit=Number(limits.text)||0,voiceLimit=Number(limits.voice)||0;
   $('#usageProgress').value=Math.min(100,Math.max(textLimit?text/textLimit*100:0,voiceLimit?voice/voiceLimit*100:0));
   $('#usagePercent').textContent='Limites diários';
   $('#usageCaption').textContent=`${text} de ${textLimit} mensagens · ${voice} de ${voiceLimit} conversas por voz`;
   $('#usageDetails').textContent=$('#usageCaption').textContent+'. Cada conversa por voz dura até 8 minutos e encerra após 20 segundos de silêncio.';
   $('#creditStatus').textContent='Acesso de teste. Não há compra de créditos nem cobrança nesta prévia.';
   for(const id of ['usageIncluded','usageReceipts','usageTokens'])$('#'+id).textContent='—';
   return;
  }
  const number=value=>Number.isFinite(value)?value.toLocaleString('pt-BR'):'Medição indisponível';
  for(const [id,value] of [['usageIncluded',data.credits_included],['usageReceipts',known.receipts],['usageTokens',known.total_tokens]]) $('#'+id).textContent=number(value);
  const covered=data.server_quota;
  const included=data.credits_included;
  if(covered?.scope==='covered_server_actions_only' && Number.isFinite(covered.credits_budgeted)
     && covered.credits_budgeted>0 && Number.isFinite(covered.credits_completed)){
   const percent=Math.max(0,Math.min(100,100*covered.credits_completed/covered.credits_budgeted));
   $('#usageProgress').value=percent;
   $('#usagePercent').textContent=percent.toLocaleString('pt-BR',{maximumFractionDigits:1})+'% da franquia medida';
   const warning=covered.low_balance?'Saldo baixo · ':'';
   const tokens=known.receipts>0?number(known.total_tokens)+' tokens medidos · ':'Sem tokens registrados · ';
   $('#usageCaption').textContent=warning+tokens+number(covered.credits_completed)+' / '+number(covered.credits_budgeted)+' créditos usados (planta e perguntas Top)';
  }else{
   $('#usageProgress').value=0;
   $('#usagePercent').textContent='Medição indisponível';
   $('#usageCaption').textContent=known.receipts>0?number(known.total_tokens)+' tokens medidos':'Sem consumo medido nesta conta.';
  }
  $('#creditStatus').textContent=Number.isFinite(included)?`${number(included)} créditos incluídos por período.`:'Créditos incluídos indisponíveis.';
  $('#usageDetails').textContent=$('#usageCaption').textContent+' · '+$('#usagePercent').textContent;
 }catch{
  for(const id of ['usageIncluded','usageReceipts','usageTokens','creditStatus']) $('#'+id).textContent='Medição indisponível';
  $('#usageProgress').value=0;
  $('#usagePercent').textContent='Medição indisponível';
  $('#usageCaption').textContent='Consumo indisponível.';
  $('#usageDetails').textContent='Consumo indisponível.';
 }
}
async function accountDetails(){
 const next=PLANS.includes(profile.plano)?PLANS[PLANS.indexOf(profile.plano)+1]:null;
 $('#planStatus').textContent=profile.test_mode?'Acesso de teste da Barbara iA · sem cobrança.':(profile.plano?`Seu plano atual é ${profile.plano}.`:'Plano indisponível.');
 try{
  const response=await fetch('/barbara/api/conta',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('conta');
  const account=await response.json(),c=account.conta;
  if(!c)throw Error('conta');
  $('#accountDetails').innerHTML=`<dl class="account-data"><dt>Nome</dt><dd>${esc(c.nome)}</dd><dt>Assistente</dt><dd>${'Barbara iA'}</dd><dt>E-mail</dt><dd>${esc(c.email)}</dd><dt>Telefone</dt><dd id="accountPhoneValue">${esc(c.telefone||'Não informado')}</dd><dt>Google</dt><dd id="accountGoogle">${esc(googleState?.vinculado?['Vinculado',googleState.email].filter(Boolean).join(' · '):'Não vinculado')}</dd></dl>`;
  if(account.personal_access===true){
   const change=document.createElement('a');change.className='btn';change.href='/app-barbara/login/senha.html';change.textContent='Alterar senha';$('#accountDetails').append(change);
  } else mountPhoneEditor($('#accountDetails'),c,{onSaved:updated=>{ $('#accountPhoneValue').textContent=updated.conta.telefone; }});
  mountAccountDeletion({root:$('#accountDetails')});
 } catch {$('#accountDetails').textContent='Não foi possível consultar a conta.';}
 if(profile.test_mode){$('#planCatalog').textContent='Os limites deste acesso são para validar a experiência da Barbara iA. Não há contratação ou alteração de plano nesta prévia.';return;}
 try{
  if(!next){
   $('#planCatalog').textContent=profile.plano==='Full'?'Consulte o consumo disponível para sua conta.':'As opções de upgrade estão indisponíveis.';
   return;
  }
  const response=await fetch('/barbara/api/catalog',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('planos');
  const data=await response.json(),offer=data.plans?.find(plan=>plan.id===next);
  if(!offer || !Number.isFinite(offer.amount_cents))throw Error('oferta');
  const price=new Intl.NumberFormat('pt-BR',{style:'currency',currency:offer.currency||'BRL'}).format(offer.amount_cents/100);
  // The regular checkout starts a new subscription. It cannot replace an active plan safely.
  $('#planCatalog').innerHTML=`<h2>${esc(next)}</h2><p>${esc(price)} por mês</p><p>O upgrade da assinatura atual ainda não está disponível.</p>`;
 }catch{$('#planCatalog').textContent='Não foi possível consultar a oferta de upgrade.';}
}
window.palanteerProfile.then(async p=>{
 profile=p;
 googleUI();
 planGates();
 accountDetails();
 usageDetails();
 loadHouse();
 panels();
 if(p.plano!=='Full'&&p.capabilities?.projectedStructure!==true)return;
 houseViewReady=(async()=>{
  try{
   const module=await import('./casa4d-dashboard.mjs?v=google20261203');
   houseView=await module.mountCasa4D({root:$('#casa4dMount'),profile:p});
  }catch{$('#casa4dMount').textContent='Não foi possível carregar a planta. Atualize para tentar novamente.';}
 })();
 await houseViewReady;
}).catch(error=>{
 const message=error.status===401?'Entre na sua conta para carregar estes dados.':error.status===403?'Seu acesso está indisponível.':'Não foi possível conectar. Atualize a página para tentar novamente.';
 for(const id of ['houseState','houseRooms','casa4dMount','newsAll','cotAll']) $('#'+id).textContent=message;
});
const timer=setInterval(panels,60000);addEventListener('visibilitychange',()=>{if(!document.hidden)panels()});addEventListener('pagehide',()=>clearInterval(timer),{once:true});
// 02/12/2026 (Claude, ordem do Leandro): só Vincular/Desvincular Google. Vinculado: Atualizar e Desvincular. Desvinculado: só Vincular e casa vazia.
let googleState=null,googleBusy=false,googleErro='';
// 03/12/2026 (Leandro): um só texto do Google em Dashboard, Ambientes e Conta, igual ao Felyx.
function googleLinha(){const s=googleState||{};return s.vinculado?['Google vinculado',s.email,s.casa].filter(Boolean).join(' · '):'';}
globalThis.barbaraGoogle=()=>({...(googleState||{}),busy:googleBusy,linha:googleLinha()});
async function googleCall(op){const r=await fetch('/barbara/api/google/'+op,{method:op==='estado'?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:op==='estado'?undefined:'{}'});const j=await r.json().catch(()=>({}));if(!r.ok||j.ok===false)throw Error(j.erro==='google_nao_vinculado'?'Vincule sua conta Google.':'O Google não respondeu agora. Tente de novo.');return j;}
function googleDraw(){const s=googleState||{},on=!!s.disponivel;const L=$('#googleLink'),R=$('#googleRefresh'),U=$('#googleUnlink');if(!L)return;L.hidden=!on||!!s.vinculado;R.hidden=!on||!s.vinculado;U.hidden=!on||!s.vinculado;[L,R,U].forEach(b=>b.disabled=googleBusy);const e=$('#casaEditar');if(e&&!s.vinculado)e.hidden=true;else if(e)e.hidden=false;const mc=$('#minhaCasa');if(mc)mc.classList.toggle('sem-google',!!googleState&&!s.vinculado);if(!googleBusy){const st=$('#houseControlStatus');if(st)st.textContent=googleErro||googleLinha();}globalThis.dispatchEvent(new CustomEvent('barbara:google'));}
async function googleUI(){if(!profile||profile.capabilities?.googleHome!==true){googleState={disponivel:false};googleDraw();return;}if(googleState){googleDraw();return;}try{googleState=await googleCall('estado');}catch{googleState={disponivel:false};}googleDraw();}
function googleConfirmar(texto){return new Promise(ok=>{const d=document.createElement('div');d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:16px';const c=document.createElement('div');c.style.cssText='max-width:360px;width:100%;background:#1b1b1f;color:#fff;border-radius:16px;padding:20px;font:16px/1.4 system-ui';const t=document.createElement('p');t.textContent=texto;t.style.margin='0 0 16px';const s=document.createElement('button');s.type='button';s.textContent='Desvincular';s.style.cssText='margin-right:8px;padding:10px 16px;border-radius:10px;border:0;background:#c0392b;color:#fff';const n=document.createElement('button');n.type='button';n.textContent='Cancelar';n.style.cssText='padding:10px 16px;border-radius:10px;border:1px solid #666;background:transparent;color:#fff';const fim=v=>{d.remove();ok(v);};s.onclick=()=>fim(true);n.onclick=()=>fim(false);c.append(t,s,n);d.append(c);document.body.append(d);});}
async function googleAct(op){if(googleBusy)return;if(op==='desvincular'&&!await googleConfirmar('Desvincular sua conta Google? A casa e as cenas somem desta conta.'))return;googleBusy=true;googleDraw();$('#houseControlStatus').textContent=op==='vincular'?'Vinculando sua conta Google…':op==='atualizar'?'Atualizando…':'Desvinculando…';googleErro='';try{const j=await googleCall(op);const on=op!=='desvincular'&&!!j.vinculado;googleState={disponivel:true,vinculado:on,email:on?j.email:'',casa:on?j.casa:''};}catch(e){googleErro=e.message;}finally{googleBusy=false;googleDraw();try{await loadHouse();}catch{}}}
async function googleOAuth(){if(googleBusy)return;googleBusy=true;googleDraw();$('#houseControlStatus').textContent='Abrindo o login seguro do Google…';try{const r=await fetch('/barbara/api/casa/google/iniciar?format=json',{credentials:'same-origin',cache:'no-store'}),j=await r.json().catch(()=>({}));if(!r.ok||!j.authorization_url)throw Error(r.status===401?'Entre na Barbara antes de vincular sua casa Google.':'Não foi possível abrir o login do Google agora.');window.location.assign(j.authorization_url);}catch(e){googleBusy=false;$('#houseControlStatus').textContent=e.message;googleDraw();}}
document.addEventListener('click',e=>{const b=e.target.closest('#googleLink,#googleRefresh,#googleUnlink');if(!b)return;e.preventDefault();googleAct(b.id==='googleLink'?'vincular':b.id==='googleRefresh'?'atualizar':'desvincular');});
})();
// 03/12/2026: Conta acompanha o mesmo estado do Google.
addEventListener('barbara:google',()=>{const d=document.getElementById('accountGoogle'),g=globalThis.barbaraGoogle?.();if(d&&g)d.textContent=g.vinculado?['Vinculado',g.email].filter(Boolean).join(' · '):'Não vinculado';});

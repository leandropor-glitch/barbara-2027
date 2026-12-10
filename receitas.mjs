export const RECIPES = [
  { tipo:'doce', nome:'Brigadeiro de panela', resumo:'Leite condensado, 1 colher de manteiga e 3 de chocolate em pó. Mexe sem parar até desgrudar do fundo.', pedido:'me ensina a fazer brigadeiro, passo a passo' },
  { tipo:'doce', nome:'Bolo de caneca', resumo:'Um ovo, uma colher de açúcar, farinha, leite e chocolate. Três minutinhos no micro-ondas.', pedido:'me ensina um bolo de caneca com um ovo e uma colher de açúcar' },
  { tipo:'doce', nome:'Bolo de cenoura com cobertura', resumo:'Liquidificador faz quase tudo; o segredo é a cobertura brilhante.', pedido:'me ensina o bolo de cenoura com cobertura de chocolate' },
  { tipo:'doce', nome:'Pudim de leite', resumo:'Calda no ponto de caramelo e banho-maria sem pressa.', pedido:'me ensina a fazer pudim de leite condensado' },
  { tipo:'salgado', nome:'Arroz soltinho', resumo:'Refoga o arroz no alho antes da água fervendo, e não mexe mais.', pedido:'me ensina a fazer arroz soltinho' },
  { tipo:'salgado', nome:'Feijão temperado', resumo:'Panela de pressão, louro e um refogado caprichado no final.', pedido:'me ensina a fazer um feijão bem temperado' },
  { tipo:'salgado', nome:'Escondidinho de carne seca', resumo:'Purê de aipim cremoso e queijo gratinado por cima.', pedido:'me ensina escondidinho de carne seca' },
  { tipo:'salgado', nome:'Omelete de geladeira', resumo:'Dois ovos e o que tiver na geladeira; frigideira bem quente.', pedido:'me ensina uma omelete com o que eu tenho na geladeira' },
  { tipo:'salgado', nome:'Sopa de legumes', resumo:'Para dia frio ou corpo cansado: tudo picadinho e paciência.', pedido:'me ensina uma sopa de legumes caseira' },
  { tipo:'salgado', nome:'Pão de queijo', resumo:'Polvilho, queijo, ovo e leite; a massa não pode grudar na mão.', pedido:'me ensina a fazer pão de queijo mineiro' },
  { tipo:'lar', nome:'Mancha de gordura na roupa', resumo:'Detergente de louça na hora, sem esfregar com água quente.', pedido:'como eu tiro mancha de gordura da roupa?' },
  { tipo:'lar', nome:'Geladeira sem cheiro', resumo:'Um potinho de bicarbonato ou de pó de café no fundo.', pedido:'como eu tiro o cheiro ruim da geladeira?' },
  { tipo:'lar', nome:'Conta de luz mais leve', resumo:'Ar a 23 graus, porta fechada e nada ligado em cômodo vazio.', pedido:'me dá dicas para economizar na conta de luz aqui em casa' },
  { tipo:'lar', nome:'Plantas felizes', resumo:'Água pela manhã, dedo na terra antes de regar de novo.', pedido:'como eu cuido das minhas plantas de casa?' },
  { tipo:'lar', nome:'Casa em ordem em 15 minutos', resumo:'Um cômodo por vez, do alto para baixo, e uma música animada.', pedido:'me ensina a arrumar a casa em 15 minutos' },
  { tipo:'lar', nome:'Antes de viajar', resumo:'Gás fechado, tomadas desligadas, lixo fora e a Barbara iA de olho na casa.', pedido:'o que eu preciso conferir em casa antes de viajar?' },
  { tipo:'força', nome:'Mulher que voa', resumo:'Mulheres pilotam aviões, comandam países e fazem ciência. E fazem bolo também, se quiserem.', pedido:'me conta a história de uma mulher pioneira que inspire a gente' },
  { tipo:'força', nome:'Um conselho para hoje', resumo:'Um conselho de vó para começar o dia com coragem.', pedido:'me dá um conselho de vó para hoje' }
];
export const FILTERS = [['todas','Tudo'],['doce','Doces'],['salgado','Salgados'],['lar','Boas práticas do lar'],['força','Força e conselhos']];
export function recipePrompt(recipe){return 'Barbara iA, '+recipe.pedido+'. Explique em português, com clareza e passos curtos. Para receitas, apresente ingredientes e modo de preparo.';}
export function mountRecipes({local=false, requestExplanation, stopExplanation=()=>{}}={}){
 const section=document.querySelector('[data-view="receitas"]');if(!section||section.dataset.mounted)return;
 section.dataset.mounted='true';
 const heading=document.createElement('h1');heading.textContent='Receitas';
 const intro=document.createElement('p');intro.className='recipes-intro';intro.textContent='Receitas e boas práticas do lar. Escolha uma ideia e peça à Barbara iA para explicar em voz alta.';
 const filters=document.createElement('div');filters.className='recipes-filters';filters.setAttribute('aria-label','Filtrar receitas');
 const status=document.createElement('p');status.className='recipes-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const stop=document.createElement('button');stop.type='button';stop.className='btn recipes-stop';stop.textContent='Parar conversa';stop.hidden=true;
 const list=document.createElement('div');list.className='recipes-grid';
 section.replaceChildren(heading,intro,filters,status,stop,list);
 let filter='todas',pending=null,serial=0,ownsVoice=false;
 const filterButtons=FILTERS.map(([key,label])=>{const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.filter=key;button.setAttribute('aria-pressed',String(key===filter));button.onclick=()=>{filter=key;render();};filters.append(button);return button;});
 function cancel(){serial++;const active=Boolean(pending)||ownsVoice;pending?.abort();pending=null;ownsVoice=false;if(active)stopExplanation();stop.hidden=true;render();}
 stop.onclick=()=>{cancel();status.textContent='Conversa encerrada.';};
 function render(){
  filterButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===filter)));
  list.replaceChildren();
  RECIPES.filter(recipe=>filter==='todas'||recipe.tipo===filter).forEach(recipe=>{
   const article=document.createElement('article');article.className='recipe-card';
   const category=document.createElement('small');category.textContent=FILTERS.find(([key])=>key===recipe.tipo)?.[1]||'Receita';
   const title=document.createElement('h2');title.textContent=recipe.nome;
   const summary=document.createElement('p');summary.textContent=recipe.resumo;
   const button=document.createElement('button');button.type='button';button.className='btn';button.textContent='Ensina, Barbara';button.disabled=Boolean(pending);
   button.onclick=()=>ask(recipe);article.append(category,title,summary,button);list.append(article);
  });
 }
 async function ask(recipe){
  if(pending)return;
  if(local){status.replaceChildren(document.createTextNode('Entre na sua conta para ouvir a explicação. '));const link=document.createElement('a');link.href='/app-barbara/login/';link.textContent='Entrar';status.append(link);return;}
  const controller=new AbortController(),request=++serial;pending=controller;render();stop.hidden=false;status.textContent='Preparando a explicação…';
  try{
   const result=await requestExplanation(recipePrompt(recipe),{signal:controller.signal});
   if(controller.signal.aborted||request!==serial)return;
   if(result?.sent!==true)throw Error('Não foi possível enviar o pedido. Tente novamente.');
   ownsVoice=true;status.textContent='Pedido enviado. Ouça a explicação da Barbara iA.';
  }catch(error){
   if(!controller.signal.aborted&&request===serial){status.textContent=error.message||'Não foi possível iniciar a explicação. Tente novamente.';stopExplanation();ownsVoice=false;stop.hidden=true;}
  }finally{if(request===serial){pending=null;render();}}
 }
 const leaving=()=>{if(document.documentElement.dataset.screen!=='receitas'){cancel();status.textContent='';}};
 window.addEventListener('hashchange',leaving);window.addEventListener('barbara:local-tab',leaving);window.addEventListener('pagehide',cancel);
 document.getElementById('sair')?.addEventListener('click',cancel,{capture:true});
 if(local)status.textContent='Entre na sua conta para pedir uma explicação por voz.';
 render();
}

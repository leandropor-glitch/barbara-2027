/* GitHub Pages transport: persistent opaque Bárbara session, no third-party cookies. */
(()=>{
 'use strict';
 if(location.origin!=='https://leandropor-glitch.github.io'||!location.pathname.startsWith('/app-barbara/'))return;
 const send=window.fetch.bind(window),key='barbara.github.session.v1',origin='https://www.vinciautomacao.com';
 const issuers=new Set(['/barbara/api/conta/entrar','/barbara/api/conta/criar','/barbara/api/conta/entrada','/barbara/api/conta/pessoal']);
 const invalidSession=new Set(['sessao_necessaria','sessao_invalida','sessao_expirada','sem_conta','session_required','invalid_session','session_expired']);
 const valid=a=>a&&a.tokenType==='Bearer'&&/^[A-Za-z0-9_-]{32,256}$/.test(a.accessToken)&&Number.isFinite(a.expiresAt)&&a.expiresAt>Date.now()/1000;
 function read(store){try{return JSON.parse(store.getItem(key)||'null')}catch{return null}}
 // The storage key is independent of build/cache versions. It contains a revocable
 // opaque session, never the password. Keep the origin and this key across updates.
 function clear(expected){for(const store of [localStorage,sessionStorage])try{if(!expected||read(store)?.accessToken===expected)store.removeItem(key)}catch{}}
 function save(auth){
  const stored=JSON.stringify({tokenType:'Bearer',accessToken:auth.accessToken,expiresAt:auth.expiresAt});
  try{localStorage.setItem(key,stored);if(localStorage.getItem(key)!==stored)throw Error()}catch{throw Error('Não foi possível manter sua sessão neste aparelho. Libere o armazenamento do navegador e tente novamente.')}
  try{sessionStorage.removeItem(key)}catch{}
 }
 function session(){
  const current=read(localStorage);
  if(valid(current))return current;
  if(current){clear(current.accessToken);return null;}
  const legacy=read(sessionStorage);
  if(valid(legacy)){try{save(legacy)}catch{/* Preserve the running legacy session if storage is temporarily unavailable. */}return legacy;}
  if(legacy)clear(legacy.accessToken);
  return null;
 }
 window.fetch=async(input,init={})=>{
  const url=new URL(input instanceof Request?input.url:String(input),location.href);
  if(url.origin!==location.origin||!url.pathname.startsWith('/barbara/api/'))return send(input,init);
  const request=new Request(input instanceof Request?input:url.href,init),headers=new Headers(request.headers),a=session();
  headers.delete('Authorization');if(a)headers.set('Authorization','Bearer '+a.accessToken);
  const issuing=request.method==='POST'&&issuers.has(url.pathname);if(issuing)headers.set('X-Barbara-Session-Mode','bearer');
  const options={method:request.method,headers,credentials:'omit',cache:'no-store',redirect:'error',signal:request.signal};
  if(!['GET','HEAD'].includes(request.method))options.body=await request.arrayBuffer();
  const response=await send(origin+url.pathname+url.search,options);
  // Network errors, access restrictions and provider failures are not logout.
  // A late response for an old session must not erase a newer login.
  if(response.status===401&&!issuing&&a){
   const data=await response.clone().json().catch(()=>null);
   if(invalidSession.has(data?.error))clear(a.accessToken);
  }
  if(request.method==='POST'&&url.pathname==='/barbara/api/conta/sair'&&response.ok&&a)clear(a.accessToken);
  if(issuing&&response.ok){const data=await response.clone().json(),auth=data.auth;if(!valid(auth))throw Error('Não foi possível abrir sua sessão. Tente novamente.');save(auth);}
  if(request.method==='GET'&&url.pathname==='/barbara/api/conta'&&response.ok&&a){
   const data=await response.clone().json().catch(()=>null),auth=data?.auth;
   if(valid(auth)&&auth.accessToken===a.accessToken&&session()?.accessToken===a.accessToken){try{save(auth)}catch{/* Keep the previous valid session when persistence is temporarily unavailable. */}}
  }
  return response;
 };
})();

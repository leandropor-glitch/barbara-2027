/* Hosted subscriptions. Never infer paid access from a redirect. */
(function(root){
 'use strict';
 const PLANS=new Set(['Starter','Pro','Full']);
 function safeCheckoutUrl(value,provider){
  const url=new URL(value);
  const hosts=provider==='mercadopago-preapproval-production'?['www.mercadopago.com.br']:['www.mercadopago.com.br','sandbox.mercadopago.com.br'];
  if(url.protocol!=='https:'||!hosts.includes(url.hostname)||url.username||url.password||url.port)throw Error('unsafe_checkout_url');
  return url.href;
 }
 class Client{
  constructor(transport){this.transport=transport;this.order=null;this.selection=null;this.busy=false;}
  async request(path,data){
   let response;
   try{response=await this.transport(path,{credentials:'same-origin',headers:{'Content-Type':'application/json'},...(data===undefined?{}:{method:'POST',body:JSON.stringify(data)})});}
   catch(_){throw Error('network_unavailable');}
   let body;try{body=await response.json();}catch(_){throw Error('invalid_response');}
   if(!response.ok)throw Error(body.error||'checkout_unavailable');
   return body;
  }
  async begin(plan,email,period='month'){
   if(this.busy)throw Error('checkout_in_progress');
   if(!['month','year'].includes(period)||!PLANS.has(plan)||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw Error('invalid_selection');
   this.busy=true;
   try{
    const catalog=await this.request('/barbara/api/catalog');
    if(!['mercadopago-preapproval-production','mercadopago-preapproval-sandbox'].includes(catalog.provider))throw Error('checkout_not_ready');
    const plans=period==='year'?catalog.annual_plans:catalog.plans;
    if(!plans?.some(p=>p.id===plan&&p.currency==='BRL'))throw Error('checkout_not_ready');
    await this.request('/barbara/api/identity',{});
    const key=JSON.stringify([plan,email,catalog.provider,period]);
    if(!this.order||this.selection!==key){
     const result=await this.request('/barbara/api/checkout',{plan,asset:'BRL',payer_email:email,...(period==='year'?{billing_period:period}:{})});
     if(!result.order||typeof result.order.id!=='string')throw Error('invalid_response');
     this.order=result.order;this.selection=key;
    }
    const payment=await this.request('/barbara/api/payments/mercadopago/checkout',{order_id:this.order.id});
    return safeCheckoutUrl(payment.checkout&&payment.checkout.checkout_url,catalog.provider);
   }finally{this.busy=false;}
  }
 }
 class DirectCheckout {
  constructor(transport){
   this.client = new Client(transport);
  }
  config(){
   return this.client.request('/barbara/api/payments/direct/config');
  }
  quote(selection){
   return this.client.request('/barbara/api/payments/direct/quote', selection);
  }
  submit(request){
   return this.client.request('/barbara/api/payments/direct', request);
  }
 }
 function message(error){
  if(error.message==='checkout_not_ready')return 'As assinaturas estão sendo preparadas. Nenhuma cobrança foi feita. Tente novamente mais tarde.';
  if(error.message==='invalid_selection'||error.message==='invalid_payer_email')return 'Confira o plano e informe um e-mail válido.';
  if(error.message==='network_unavailable')return 'Não foi possível conectar. Confira sua internet e tente novamente.';
  return 'Não foi possível abrir o pagamento. Tente novamente. Seu acesso só será ativado após a confirmação do pagamento.';
 }
 const api={Client,DirectCheckout,safeCheckoutUrl,message};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BárbaraCheckout=api;
})(typeof window!=='undefined'?window:globalThis);

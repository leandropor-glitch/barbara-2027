import {loginPayload} from './identity.mjs';
import {api, safeNext} from '/app-barbara/assets/api.mjs?v=password1';
const form=document.getElementById('loginForm'),status=document.getElementById('status'),button=form.querySelector('button');
let entering=false;
let entryToken=new URLSearchParams(location.hash.slice(1)).get('entrada')||'';
// One-use credentials remain in the URL fragment only until this synchronous step.
// Remove the fragment before creating any request; never persist or display the token.
if(entryToken)history.replaceState(null,'',location.pathname+location.search);
async function redeemEntry(){entering=true;button.disabled=true;status.textContent='Abrindo seu acesso…';try{const request=api('/barbara/api/conta/entrada','POST',{token:entryToken});entryToken='';await request;location.replace('/app-barbara/')}catch(error){status.textContent=error.message;status.className='error'}finally{entryToken='';entering=false;button.disabled=false}}
form.onsubmit=async event=>{event.preventDefault();if(entering)return;const password=form.elements.senha.value;if(!password.length){status.textContent='Preencha a senha.';return;}if(password.length>128){status.textContent='A senha pode ter no máximo 128 caracteres.';return;}entering=true;button.disabled=true;status.textContent='Entrando…';try{await api('/barbara/api/conta/entrar','POST',loginPayload(form.elements.identificador.value,password));form.elements.senha.value='';location.assign(safeNext(new URLSearchParams(location.search).get('next')||'/app-barbara/'))}catch(error){status.textContent=error.message;status.className='error'}finally{entering=false;button.disabled=false}};
if(entryToken)redeemEntry();

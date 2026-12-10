import './inicio.js?v=entrada20261202';
import {api} from '/app-barbara/assets/api.mjs';
const form=document.getElementById('barbaraChat'),input=document.getElementById('barbaraQuestion'),answer=document.getElementById('barbaraAnswer'),button=form.querySelector('button');
button.disabled=true;
window.palanteerProfile.then(()=>{button.disabled=false}).catch(error=>{answer.textContent=error.status===401?'Entre na sua conta para conversar.':error.status===403?'Seu acesso está indisponível.':'Não foi possível conectar. Atualize a página para tentar novamente.'});
form.addEventListener('submit',async event=>{event.preventDefault();const question=input.value.trim();if(!question)return;button.disabled=true;answer.textContent='Barbara iA está pensando…';try{const result=await api('/barbara/api/ia/pergunta','POST',{question,consent:true});if(!String(result.text||'').trim())throw Error('A resposta não chegou. Tente novamente.');answer.textContent=result.text;input.value='';window.dispatchEvent(new CustomEvent('barbara:structure-changed',{detail:{source:'text'}}))}catch(error){answer.textContent=error.message}finally{button.disabled=false}});

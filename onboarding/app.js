import {api} from '/app-barbara/assets/api.mjs?v=password1';
const form=document.getElementById('signupForm'),status=document.getElementById('status');
form.addEventListener('submit',async event=>{
 event.preventDefault();const button=form.querySelector('button'),password=form.elements.senha.value;
 if(!password.length){status.textContent='Preencha a senha.';return;}
 if(password.length>128){status.textContent='A senha pode ter no máximo 128 caracteres.';return;}
 button.disabled=true;status.textContent='Criando seu acesso…';
 try{
  await api('/barbara/api/conta/criar','POST',{nome:form.elements.nome.value.trim(),email:form.elements.email.value.trim(),senha:password,codigo:form.elements.codigo.value,nome_ia:'Barbara iA'});
  form.elements.senha.value='';form.elements.codigo.value='';location.assign('/app-barbara/');
 }catch(error){status.textContent=error.message;}
 finally{button.disabled=false;}
});

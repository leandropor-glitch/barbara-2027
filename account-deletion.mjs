const SESSION_KEY='barbara.github.session.v1';
export const ACCOUNT_STORAGE_KEYS=Object.freeze([SESSION_KEY,'barbara_sessao','barbara_nome_cliente','barbara_nome_ia','barbara_plano','barbara.cenasOcultas','barbara.local.workspace.v1','barbara-casa4d-v1']);
export function sessionSnapshot(stores){
 try{
  const identities=stores.map(store=>{const value=store.getItem(SESSION_KEY);if(!value)return null;return JSON.parse(value)?.accessToken||value;});
  return {known:true,token:identities.find(Boolean)||null,legacy:stores.map(store=>store.getItem('barbara_sessao')).find(Boolean)||null};
 }catch{return {known:false};}
}
export function sameSession(expected,stores){const current=sessionSnapshot(stores);return expected.known&&current.known&&expected.token===current.token&&expected.legacy===current.legacy;}
export function clearDeletedAccount(expected,stores){
 if(!sameSession(expected,stores))return false;
 // GitHub hosts the other VINCI products too. Never clear the whole origin.
 for(const store of stores)for(const key of ACCOUNT_STORAGE_KEYS)try{store.removeItem(key);}catch{}
 return true;
}
export function deletionOutcome(response,data){
 if(response.status===202&&response.ok){
  const days=Number(data?.prazo_dias);
  return {pending:true,message:'Solicitação recebida. A exclusão está em processamento.'+(Number.isInteger(days)&&days>0&&days<=365?' Prazo informado: até '+days+' dias.':'')};
 }
 if(response.ok&&data?.deleted===true&&data?.status==='concluido')return {deleted:true};
 const messages={senha_invalida:'Senha incorreta. Sua conta foi mantida.',senha_obrigatoria:'Digite sua senha para confirmar a exclusão.',exclusao_tente_mais_tarde:'Muitas tentativas. Aguarde 15 minutos e tente de novo.',exclusao_externa_indisponivel:'Não foi possível desvincular sua conta Google agora. Nada foi apagado. Tente novamente em alguns minutos.',confirmacao_exclusao_obrigatoria:'Confirme a exclusão da conta para continuar.',exclusao_integracao_pendente:'Não foi possível concluir a exclusão dos dados vinculados. Sua conta foi mantida. Tente novamente após a conclusão da integração.',confirmacao_necessaria:'Confirme a exclusão da conta para continuar.',sessao_necessaria:'Entre novamente na sua conta antes de excluí-la.',sessao_invalida:'Entre novamente na sua conta antes de excluí-la.',sessao_expirada:'Entre novamente na sua conta antes de excluí-la.'};
 return {error:true,message:messages[data?.error]||'Não foi possível confirmar a exclusão. Sua sessão foi mantida. Tente novamente.'};
}
export function mountAccountDeletion({root,send=window.fetch.bind(window),stores=[localStorage,sessionStorage],navigate=url=>location.replace(url)}){
 if(!root||root.dataset.mounted)return;
 root.dataset.mounted='true';root.hidden=false;
 const button=document.createElement('button');button.type='button';button.className='btn';button.id='accountDeleteOpen';button.textContent='Excluir conta';root.append(button);
 const dialog=document.createElement('dialog');dialog.id='accountDeleteDialog';dialog.setAttribute('aria-labelledby','accountDeleteTitle');
 dialog.innerHTML='<h2 id="accountDeleteTitle">Excluir sua conta?</h2><p>Esta ação exclui sua conta da Barbara iA e os dados associados. Ela não exclui suas contas de outras IAs da VINCI. Não será possível desfazer uma exclusão concluída.</p><label for="accountDeletePassword">Digite sua senha para confirmar</label><input id="accountDeletePassword" type="password" autocomplete="current-password" maxlength="128" required><p id="accountDeleteStatus" role="status" aria-live="polite"></p><div class="confirm-actions"><button type="button" class="btn" id="accountDeleteCancel">Cancelar</button><button type="button" class="btn" id="accountDeleteConfirm">Excluir minha conta</button></div>';
 document.body.append(dialog);
 const password=dialog.querySelector('#accountDeletePassword'),status=dialog.querySelector('#accountDeleteStatus'),cancel=dialog.querySelector('#accountDeleteCancel'),confirm=dialog.querySelector('#accountDeleteConfirm');
 let busy=false,opened=null;
 button.onclick=()=>{opened=sessionSnapshot(stores);status.textContent='';password.value='';confirm.hidden=false;confirm.disabled=false;cancel.textContent='Cancelar';dialog.showModal();};
 cancel.onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
 confirm.onclick=async()=>{
  if(busy)return;
  if(!password.value){status.textContent='Digite sua senha para confirmar a exclusão.';password.focus();return;}
  if(!sameSession(opened,stores)){status.textContent='Sua sessão mudou. Atualize a página antes de excluir a conta.';confirm.hidden=true;return;}
  busy=true;confirm.disabled=true;cancel.disabled=true;status.textContent='Solicitando exclusão…';
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
  try{
   const response=await send('/barbara/api/conta/excluir',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirmacao:'EXCLUIR',senha:password.value}),signal:controller.signal});
   const data=await response.json().catch(()=>null),outcome=deletionOutcome(response,data);
   if(outcome.deleted){
    if(clearDeletedAccount(opened,stores)){status.textContent='Conta excluída.';navigate('/app-barbara/login/?conta=excluida');}
    else {status.textContent='A conta solicitada foi excluída. Sua sessão atual foi preservada. Atualize a página para continuar.';confirm.hidden=true;}
   }else{status.textContent=outcome.message;if(outcome.pending){confirm.hidden=true;cancel.textContent='Fechar';}}
  }catch{status.textContent='Não foi possível confirmar a exclusão. Sua sessão foi mantida. Tente novamente.';}
  finally{clearTimeout(timeout);password.value='';busy=false;confirm.disabled=false;cancel.disabled=false;}
 };
}

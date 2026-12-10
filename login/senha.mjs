// Password change is available only after an authenticated personal-account check.
const form = document.querySelector('#passwordForm');
const status = document.querySelector('#status');
const submit = form.querySelector('button[type="submit"]');
const fields = form.elements;
let allowed = false, busy = false;
function message(text, error = false) { status.textContent = text; status.classList.toggle('error', error); }
const errors = {
  senha_atual_invalida: 'A senha atual não confere. Tente novamente.',
  sessao_necessaria: 'Entre na sua conta para alterar a senha.',
  identidade_pessoal_necessaria: 'A troca de senha pessoal não está disponível nesta conta.',
  identidade_indisponivel: 'A conexão está temporariamente indisponível. Tente novamente.',
  identidade_alterada_tente_novamente: 'A senha mudou em outro acesso. Confira a senha atual e tente novamente.',
  login_tente_mais_tarde: 'Aguarde alguns minutos antes de tentar novamente.',
  senha_obrigatoria: 'Preencha as senhas.',
  senha_muito_longa: 'A senha deve ter no máximo 128 caracteres.'
};
async function load() {
  try {
    const response = await fetch('/barbara/api/conta', { credentials:'same-origin', cache:'no-store' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { message(errors[data.error] || 'Não foi possível consultar sua conta. Tente novamente.', true); return; }
    if (data.personal_access !== true) { message(errors.identidade_pessoal_necessaria, true); return; }
    allowed = true;
    form.hidden = false;
    message('');
  } catch { message('Não foi possível consultar sua conta. Confira a conexão e tente novamente.', true); }
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!allowed || busy || !form.reportValidity()) return;
  if (fields.nova_senha.value !== fields.confirmacao.value) {
    message('As duas senhas novas precisam ser iguais.', true);
    fields.confirmacao.focus();
    return;
  }
  busy = true; submit.disabled = true; form.setAttribute('aria-busy','true');
  message('Salvando sua senha…');
  try {
    const response = await fetch('/barbara/api/conta/senha', {
      method:'POST', credentials:'same-origin', cache:'no-store',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({senha_atual:fields.senha_atual.value,nova_senha:fields.nova_senha.value})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { message(errors[data.error] || 'Não foi possível alterar a senha. Tente novamente.',true); return; }
    message('Senha alterada. Você continua conectado.');
  } catch { message('Não foi possível confirmar a alteração. Confira a conexão e tente novamente.',true); }
  finally {
    fields.senha_atual.value=''; fields.nova_senha.value=''; fields.confirmacao.value='';
    busy=false; submit.disabled=false; form.removeAttribute('aria-busy');
  }
});
load();


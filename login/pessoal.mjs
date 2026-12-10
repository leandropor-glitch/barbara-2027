// Personal enrollment: invitation stays in memory; passwords are never stored/logged.
const form = document.querySelector('#personalForm');
const status = document.querySelector('#status');
const submit = form.querySelector('button[type="submit"]');
const fields = form.elements;
const fragment = new URLSearchParams(location.hash.slice(1));
let invitation = fragment.get('convite') || fragment.get('pessoal') || '';
history.replaceState(null, '', location.pathname + location.search);
let busy = false;
function message(text, error = false) {
  status.textContent = text;
  status.classList.toggle('error', error);
}
if (!/^[A-Za-z0-9_-]{32,128}$/.test(invitation)) invitation = ''; // 02/12: primeiro acesso sem convite (telefone + senha VINCI)
const errors = {
  credenciais_invalidas: 'Telefone ou senha não conferem. Use a mesma senha da sua conta VINCI.',
  convite_invalido: 'Este convite não é válido. Abra o convite pessoal que você recebeu.',
  convite_expirado_ou_utilizado: 'Este convite expirou ou já foi usado. Se já criou sua senha, use Entrar.',
  identidade_ja_configurada: 'O acesso já foi iniciado. Use a mesma senha que definiu antes ou entre pelo login.',
  identidade_requer_vinculo: 'Seu acesso precisa de um ajuste antes de continuar.',
  identidade_alterada_tente_novamente: 'Seu acesso mudou durante a confirmação. Tente novamente.',
  identidade_indisponivel: 'A conexão está temporariamente indisponível. Tente novamente em instantes.',
  login_tente_mais_tarde: 'Aguarde alguns minutos antes de tentar novamente.',
  senha_obrigatoria: 'Digite a senha que você quer usar.',
  senha_muito_longa: 'A senha deve ter no máximo 128 caracteres.'
};
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  if (!form.reportValidity()) return;
  if (fields.senha.value !== fields.confirmacao.value) {
    message('As duas senhas precisam ser iguais.', true);
    fields.confirmacao.focus();
    return;
  }
  busy = true;
  submit.disabled = true;
  form.setAttribute('aria-busy', 'true');
  message('Criando seu acesso…');
  try {
    const response = await fetch('/barbara/api/conta/pessoal', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign(invitation ? { convite: invitation } : {}, { telefone: fields.telefone.value,
                             senha: fields.senha.value }))
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      message(errors[data.error] || 'Não foi possível criar o acesso. Confira seu telefone e tente novamente.', true);
      return;
    }
    invitation = '';
    message('Acesso criado. Abrindo a Barbara iA…');
    location.replace('/app-barbara/');
  } catch {
    message('Não foi possível confirmar o acesso. Verifique a conexão. Se já criou sua senha, use Entrar.', true);
  } finally {
    fields.senha.value = '';
    fields.confirmacao.value = '';
    busy = false;
    submit.disabled = false;
    form.removeAttribute('aria-busy');
  }
});


const errors = {
  telefone_invalido: 'Digite um celular brasileiro com DDD.',
  telefone_indisponivel: 'Esse telefone não está disponível para esta conta. Confira o número.',
  sessao_necessaria: 'Sua sessão terminou. Entre novamente para salvar.',
  periodo_de_testes_encerrado: 'O período de testes desta conta terminou.',
};

export function mountPhoneEditor(root, account, {fetcher = (...args) => fetch(...args), onSaved = () => {}} = {}) {
  const doc = root.ownerDocument;
  if (!doc.getElementById('account-phone-style')) {
    const link = doc.createElement('link');
    link.id = 'account-phone-style';
    link.rel = 'stylesheet';
    link.href = new URL('./account-phone.css', import.meta.url).href;
    doc.head.append(link);
  }
  root.querySelector('.account-phone-form')?.remove();
  const form = doc.createElement('form');
  form.className = 'account-phone-form';
  const label = doc.createElement('label');
  label.htmlFor = 'accountPhoneInput';
  label.textContent = 'Telefone para entrar';
  const input = doc.createElement('input');
  input.id = 'accountPhoneInput';
  input.name = 'telefone';
  input.type = 'tel';
  input.inputMode = 'tel';
  input.autocomplete = 'tel';
  input.maxLength = 32;
  input.required = true;
  input.placeholder = 'Celular com DDD';
  input.value = account.telefone || '';
  input.setAttribute('aria-describedby', 'accountPhoneHelp accountPhoneStatus');
  const help = doc.createElement('p');
  help.id = 'accountPhoneHelp';
  help.className = 'account-phone-help';
  help.textContent = 'Use este número com a senha da sua conta Barbara iA. A confirmação por SMS ainda não está disponível.';
  const button = doc.createElement('button');
  button.type = 'submit';
  button.className = 'btn pri';
  button.textContent = 'Salvar telefone';
  const status = doc.createElement('p');
  status.id = 'accountPhoneStatus';
  status.className = 'account-phone-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  form.append(label, input, help, button, status);
  root.append(form);
  let busy = false;
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    busy = true;
    input.disabled = true;
    button.disabled = true;
    status.textContent = 'Salvando telefone…';
    try {
      // Existing GitHub transport adds the session Bearer and omits cookies.
      const response = await fetcher('/barbara/api/conta/telefone', {
        method: 'POST', credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({telefone: input.value.trim()}),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.error === 'telefone_invalido' || data.error === 'telefone_indisponivel') input.setAttribute('aria-invalid', 'true');
        status.textContent = errors[data.error] || 'Não foi possível salvar o telefone. Tente novamente.';
        return;
      }
      if (!data.conta || typeof data.conta.telefone !== 'string' || data.conta.tel_ok !== false) throw new Error('Unexpected phone response');
      input.value = data.conta.telefone;
      status.textContent = 'Telefone salvo. Você já pode usá-lo para entrar com sua senha da Barbara iA. Número ainda não verificado por SMS.';
      onSaved(data);
    } catch {
      status.textContent = 'Não foi possível salvar o telefone. Confira sua conexão e tente novamente.';
    } finally {
      busy = false;
      input.disabled = false;
      button.disabled = false;
    }
  });
  return form;
}

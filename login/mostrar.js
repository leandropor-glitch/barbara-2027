// Botão "mostrar/ocultar" da senha, igual ao de Felyx, Leda e Leo. Só muda o tipo do campo.
document.querySelectorAll('.entrar .mostrar').forEach(button=>{
  const input=button.parentElement.querySelector('input');
  button.addEventListener('click',()=>{
    const show=input.type==='password';
    input.type=show?'text':'password';
    button.textContent=show?'ocultar':'mostrar';
    button.setAttribute('aria-pressed',String(show));
    input.focus({preventScroll:true});
  });
  // Ao enviar, o campo volta a ser de senha (o navegador não guarda o texto aberto).
  input.form?.addEventListener('submit',()=>{input.type='password';button.textContent='mostrar';button.setAttribute('aria-pressed','false');},true);
});

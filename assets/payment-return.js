(() => {
  const status = document.getElementById('payment-status');
  const detail = document.getElementById('payment-detail');
  const requestedOrder = new URLSearchParams(location.search).get('pedido');
  const orderPath = requestedOrder && /^[A-Za-z0-9_-]{20,100}$/.test(requestedOrder)
    ? '/barbara/api/orders/' + encodeURIComponent(requestedOrder) : '/barbara/api/orders/latest';
  let attempts = 0;

  async function load(path) {
    const response = await fetch(path, {cache: 'no-store'});
    if (!response.ok) throw new Error('Pedido indisponível');
    return response.json();
  }

  async function refresh() {
    attempts += 1;
    try {
      const {order} = await load(orderPath);
      if (order?.status === 'failed') {
        status.textContent = 'Pagamento não aprovado';
        detail.textContent = 'Volte ao site para tentar novamente.';
        return;
      }
      if (order?.status === 'paid') {
        const access = await load('/barbara/api/access');
        if (access.granted && access.order_id === order.id) {
          status.textContent = 'Pagamento confirmado';
          detail.textContent = 'Parabéns! Seu plana Barbara iA foi contratado. A ativação da Barbara iA leva até 24 horas.';
          const next = document.createElement('a');
          next.href = '/app-barbara/onboarding/';
          next.textContent = 'Configurar meu assistente';
          detail.after(next);
          return;
        }
      }
    } catch {
      // The provider may still be confirming. Recheck without charging again.
    }
    if (attempts < 15) {
      setTimeout(refresh, 2000);
    } else {
      status.textContent = 'Aguardando confirmação do pagamento';
      detail.textContent = 'Atualize esta página para consultar seu pedido.';
    }
  }

  refresh();
})();

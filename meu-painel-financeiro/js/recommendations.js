// ─── Recomendações do próximo mês ─────────────────────────────────────────────

function renderRecommendations(byCategory, prevAvg) {
  const container = document.getElementById('recommendations-list');
  const suggestions = generateSuggestions(byCategory, prevAvg);

  if (suggestions.length === 0) {
    container.innerHTML = '<p class="no-rec">Nenhuma sugestão para este mês. Continue assim! 🎉</p>';
    return;
  }

  container.innerHTML = suggestions.map(s => `
    <div class="rec-item">
      <div class="rec-icon">${s.icon}</div>
      <div class="rec-text">
        <strong>${s.title}</strong>
        <p>${s.text}</p>
      </div>
      <div class="rec-saving">${s.saving}</div>
    </div>`).join('');
}

function generateSuggestions(byCategory, prevAvg) {
  const suggestions = [];

  const spend = {};
  for (const cat of VARIABLE_CATEGORIES) {
    const val = Math.abs(byCategory[cat] || 0);
    if (val > 0) spend[cat] = val;
  }

  if (prevAvg && Object.keys(prevAvg).length > 0) {
    // Compara com média histórica
    for (const cat of VARIABLE_CATEGORIES) {
      const now = spend[cat] || 0;
      const avg = prevAvg[cat] || 0;
      if (now > 0 && now > avg * 1.08) {
        suggestions.push(makeSuggestion(cat, now, now - avg, true));
      }
    }
    suggestions.sort((a, b) => b.excessAmount - a.excessAmount);
  } else {
    // Sem histórico: destaca os 5 maiores gastos variáveis
    Object.entries(spend)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([cat, val]) => suggestions.push(makeSuggestion(cat, val, 0, false)));
  }

  return suggestions.slice(0, 5);
}

function makeSuggestion(category, amount, excess, hasHistory) {
  const fmt = v => formatBRL(v);
  const map = {
    'Delivery': {
      icon: '🍔', title: 'Delivery',
      text: hasHistory
        ? `Delivery ficou ${fmt(excess)} acima da sua média. Cozinhar 2 vezes a mais por semana pode recuperar boa parte disso.`
        : `Você gastou ${fmt(amount)} em delivery este mês. Definir um limite semanal (ex: 2 pedidos) ajuda a controlar.`,
    },
    'Alimentação': {
      icon: '🛒', title: 'Supermercado',
      text: hasHistory
        ? `Supermercado ficou ${fmt(excess)} acima da média. Uma lista planejada antes de ir pode reduzir até 20%.`
        : `Você gastou ${fmt(amount)} em supermercados. Planejar a lista e comprar quinzenal em vez de semanal costuma cortar gastos.`,
    },
    'Transporte': {
      icon: '🚗', title: 'Transporte',
      text: hasHistory
        ? `Transporte ficou ${fmt(excess)} acima do normal. Combinar Uber com horários fora do pico reduz bastante.`
        : `Você gastou ${fmt(amount)} em transporte (Uber, 99, combustível). Revisar quais trajetos podem ser combinados economiza.`,
    },
    'Lazer': {
      icon: '🍽️', title: 'Restaurantes e lazer',
      text: hasHistory
        ? `Lazer e restaurantes custaram ${fmt(excess)} a mais que o habitual. Um teto mensal para jantares fora ajuda a controlar.`
        : `Você gastou ${fmt(amount)} em restaurantes e lazer. Limite jantares fora a 2 por semana — o impacto no mês é grande.`,
    },
    'Compras': {
      icon: '🛍️', title: 'Compras pontuais',
      text: hasHistory
        ? `Compras ficaram ${fmt(excess)} acima do usual. A regra das 48h (esperar antes de finalizar) reduz compras por impulso.`
        : `Você gastou ${fmt(amount)} em compras online e lojas. Espere 48h antes de confirmar qualquer compra não planejada.`,
    },
    'Assinaturas': {
      icon: '📱', title: 'Assinaturas',
      text: `Você tem ${fmt(amount)}/mês em assinaturas. Vale listar todas e cancelar as que não usa toda semana — o dinheiro vai direto para a meta da casa.`,
    },
  };

  const tmpl = map[category] || {
    icon: '💡', title: category,
    text: `Você gastou ${fmt(amount)} com ${category} este mês.`,
  };

  return {
    icon: tmpl.icon,
    title: tmpl.title,
    text: tmpl.text,
    saving: hasHistory && excess > 0
      ? `economia potencial: ${fmt(excess)}`
      : `total: ${fmt(amount)}`,
    excessAmount: excess,
  };
}

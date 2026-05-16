// ─── Painel da meta ───────────────────────────────────────────────────────────

async function renderGoal() {
  const { data: investments } = await db
    .from('transactions')
    .select('amount')
    .eq('user_id', currentUser.id)
    .eq('category', 'Investimentos');

  const totalSaved = (investments || []).reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const target     = userSettings.target_amount || 500000;
  const targetDate = new Date(userSettings.target_date + 'T00:00:00');
  const today      = new Date();
  const pct        = Math.min((totalSaved / target) * 100, 100);

  // Projeção com base nos meses importados
  const nMonths      = availableMonths.length || 1;
  const monthlyRate  = nMonths > 0 && totalSaved > 0 ? totalSaved / nMonths : 0;
  const remaining    = Math.max(target - totalSaved, 0);
  const monthsNeeded = monthlyRate > 0 ? Math.ceil(remaining / monthlyRate) : null;

  let projectedDate = null;
  if (monthsNeeded !== null) {
    projectedDate = new Date(today);
    projectedDate.setMonth(projectedDate.getMonth() + monthsNeeded);
  }

  // ── Atualiza DOM ────────────────────────────────────────────────────────────
  document.getElementById('goal-pct-label').textContent    = pct.toFixed(1) + '%';
  document.getElementById('goal-bar-fill').style.width     = pct + '%';
  document.getElementById('goal-saved').textContent        = formatBRL(totalSaved);
  document.getElementById('goal-remaining').textContent    = formatBRL(remaining);
  document.getElementById('goal-target-val').textContent   = formatBRL(target);
  document.getElementById('goal-target-date').textContent  =
    targetDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const projEl    = document.getElementById('goal-projection');
  const rateEl    = document.getElementById('goal-monthly-rate');

  if (projectedDate && monthlyRate > 0) {
    const onTime = projectedDate <= targetDate;
    projEl.textContent  = onTime
      ? `✅ No ritmo atual você atingirá a meta em ${projectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} — antes do prazo!`
      : `⚠️ No ritmo atual você atingirá a meta só em ${projectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}. Aumentar um pouco o valor mensal investido resolve.`;
    projEl.className = 'goal-projection ' + (onTime ? 'on-track' : 'off-track');
    rateEl.textContent = `Ritmo atual: ${formatBRL(monthlyRate)}/mês investido`;
  } else {
    projEl.textContent  = 'Importe seu primeiro extrato para ver a projeção.';
    projEl.className    = 'goal-projection';
    rateEl.textContent  = '';
  }
}

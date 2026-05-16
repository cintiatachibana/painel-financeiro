// ─── Parse do CSV do extrato ──────────────────────────────────────────────────

function parseBRNumber(str) {
  // '-1.450,00' → -1450.00  |  '38420,50' → 38420.50
  return parseFloat(str.trim().replace(/\./g, '').replace(',', '.'));
}

function parseCSV(text) {
  // Remove BOM e normaliza quebras de linha
  const clean = text.replace(/^﻿/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = clean.trim().split('\n');
  const transactions = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = line.split(';');
    if (parts.length < 3) continue;

    const datePart   = parts[0].trim();
    const desc       = parts[1].trim();
    const valuePart  = parts[2].trim();

    // dd/mm/yyyy → yyyy-mm-dd
    const [day, month, year] = datePart.split('/');
    if (!day || !month || !year) continue;

    const date      = `${year}-${month}-${day}`;
    const monthYear = `${year}-${month}`;
    const amount    = parseBRNumber(valuePart);
    if (isNaN(amount)) continue;

    transactions.push({
      date,
      description: desc,
      amount,
      category:   categorize(desc),
      month_year: monthYear,
    });
  }

  return transactions;
}

function getMonthsFromTransactions(txns) {
  return [...new Set(txns.map(t => t.month_year))].sort();
}

function formatMonthLabel(monthYear) {
  const [year, month] = monthYear.split('-');
  const names = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${names[parseInt(month, 10) - 1]}/${year}`;
}

// ─── Fluxo de upload ──────────────────────────────────────────────────────────

async function handleFileUpload(file) {
  if (!file || !file.name.endsWith('.csv')) {
    alert('Por favor, selecione um arquivo .csv do seu extrato bancário.');
    return;
  }

  const text = await file.text();
  const transactions = parseCSV(text);

  if (transactions.length === 0) {
    alert('Nenhuma transação encontrada.\nVerifique se o arquivo é o extrato correto (separador ";").');
    return;
  }

  const months = getMonthsFromTransactions(transactions);
  const { data: { user } } = await db.auth.getUser();

  // Verifica meses já importados
  const { data: existing } = await db
    .from('transactions')
    .select('month_year')
    .eq('user_id', user.id)
    .in('month_year', months);

  const existingMonths = [...new Set((existing || []).map(r => r.month_year))];

  if (existingMonths.length > 0) {
    const labels = existingMonths.map(formatMonthLabel).join(', ');
    const ok = window.confirm(
      `O mês ${labels} já foi importado.\n\nDeseja substituir os dados existentes?`
    );
    if (!ok) { document.getElementById('csv-input').value = ''; return; }

    await db.from('transactions').delete()
      .eq('user_id', user.id)
      .in('month_year', existingMonths);
  }

  showUploadPreview(transactions, months, user.id);
}

function showUploadPreview(transactions, months, userId) {
  const totals = {};
  let totalIncome = 0, totalExpenses = 0;

  for (const t of transactions) {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
    if (t.amount >= 0) totalIncome   += t.amount;
    else               totalExpenses += t.amount;
  }

  const rows = Object.entries(totals)
    .sort((a, b) => a[1] - b[1])
    .map(([cat, total]) => `
      <tr>
        <td><span class="cat-dot" style="background:${getCategoryColor(cat)}"></span>${cat}</td>
        <td class="${total < 0 ? 'negative' : 'positive'}" style="text-align:right">
          ${formatBRL(total)}
        </td>
      </tr>`).join('');

  document.getElementById('preview-months').textContent = months.map(formatMonthLabel).join(', ');
  document.getElementById('preview-count').textContent  = `${transactions.length} transações`;
  document.getElementById('preview-body').innerHTML     = rows;
  document.getElementById('preview-income').textContent   = formatBRL(totalIncome);
  document.getElementById('preview-expenses').textContent = formatBRL(totalExpenses);

  // Guarda dados para o botão de confirmar
  const modal = document.getElementById('upload-modal');
  modal._pendingTx     = transactions;
  modal._pendingUserId = userId;
  modal.classList.remove('hidden');
}

async function confirmUpload() {
  const modal = document.getElementById('upload-modal');
  const transactions = modal._pendingTx;
  const userId       = modal._pendingUserId;

  const btn = document.getElementById('confirm-upload-btn');
  btn.disabled = true;
  btn.textContent = 'Salvando…';

  const rows = transactions.map(t => ({ ...t, user_id: userId }));

  // Insere em lotes de 100
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await db.from('transactions').insert(rows.slice(i, i + 100));
    if (error) {
      alert('Erro ao salvar: ' + error.message);
      btn.disabled = false;
      btn.textContent = 'Confirmar importação';
      return;
    }
  }

  btn.disabled = false;
  btn.textContent = 'Confirmar importação';
  closeUploadModal();
  await loadAvailableMonths(true); // recarrega o dashboard
}

function closeUploadModal() {
  document.getElementById('upload-modal').classList.add('hidden');
  document.getElementById('csv-input').value = '';
}

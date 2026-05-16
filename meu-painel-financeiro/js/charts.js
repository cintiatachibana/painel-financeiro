// ─── Gráficos com Chart.js ────────────────────────────────────────────────────

let pieChart = null;
let barChart = null;

function renderPieChart(byCategory) {
  const ctx = document.getElementById('pie-chart').getContext('2d');

  // Apenas gastos variáveis e fixos (exclui Receitas e Investimentos do pizza)
  const entries = Object.entries(byCategory)
    .filter(([cat, val]) => val < 0 && cat !== 'Investimentos' && cat !== 'Receitas')
    .map(([cat, val])    => [cat, Math.abs(val)])
    .sort((a, b)         => b[1] - a[1]);

  if (pieChart) { pieChart.destroy(); pieChart = null; }
  if (entries.length === 0) return;

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels:   entries.map(([cat])  => cat),
      datasets: [{
        data:            entries.map(([, val]) => val),
        backgroundColor: entries.map(([cat])  => getCategoryColor(cat)),
        borderWidth: 2,
        borderColor: '#fff',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 14, boxWidth: 12 } },
        tooltip: { callbacks: {
          label: ctx => ` ${ctx.label}: ${formatBRL(ctx.parsed)}`,
        }},
      },
    },
  });
}

async function renderHistory() {
  if (availableMonths.length < 2) {
    document.getElementById('history-empty').classList.remove('hidden');
    document.getElementById('history-chart-wrap').classList.add('hidden');
    return;
  }
  document.getElementById('history-empty').classList.add('hidden');
  document.getElementById('history-chart-wrap').classList.remove('hidden');

  const months = [...availableMonths].sort();

  const { data: allTx } = await db
    .from('transactions')
    .select('*')
    .eq('user_id', currentUser.id)
    .in('month_year', months);

  const expCats = [
    'Moradia','Educação','Saúde','Alimentação','Delivery',
    'Transporte','Assinaturas','Compras','Lazer','Empregada','Outros'
  ];

  const byMonth = {};
  for (const m of months) byMonth[m] = {};

  for (const t of allTx || []) {
    if (t.amount >= 0) continue;
    const cat = expCats.includes(t.category) ? t.category : 'Outros';
    byMonth[t.month_year][cat] = (byMonth[t.month_year][cat] || 0) + Math.abs(t.amount);
  }

  const datasets = expCats.map(cat => ({
    label:           cat,
    data:            months.map(m => byMonth[m][cat] || 0),
    backgroundColor: getCategoryColor(cat),
    stack:           'stack',
    borderWidth:     0,
  }));

  const ctx = document.getElementById('bar-chart').getContext('2d');
  if (barChart) { barChart.destroy(); barChart = null; }

  barChart = new Chart(ctx, {
    type: 'bar',
    data: { labels: months.map(formatMonthLabel), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, ticks: {
          callback: val => 'R$' + val.toLocaleString('pt-BR'),
        }},
      },
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 10, boxWidth: 12 } },
        tooltip: { callbacks: {
          label: ctx => ` ${ctx.dataset.label}: ${formatBRL(ctx.parsed.y)}`,
        }},
      },
    },
  });
}

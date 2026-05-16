// ─── Estado global ────────────────────────────────────────────────────────────
let currentUser    = null;
let currentMonth   = null;
let availableMonths = [];
let userSettings   = { target_amount: 500000, target_date: '2033-05-01' };

// ─── Inicialização ────────────────────────────────────────────────────────────
async function init() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { window.location.href = 'index.html'; return; }

  currentUser = session.user;
  document.getElementById('user-email').textContent = currentUser.email;

  // Redireciona para login ao deslogar
  db.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') window.location.href = 'index.html';
  });

  // File input
  document.getElementById('csv-input').addEventListener('change', async (e) => {
    if (e.target.files[0]) await handleFileUpload(e.target.files[0]);
  });

  await loadSettings();
  await loadAvailableMonths(false);
}

// ─── Configurações ────────────────────────────────────────────────────────────
async function loadSettings() {
  const { data } = await db.from('settings').select('*')
    .eq('user_id', currentUser.id).single();

  if (data) {
    userSettings = data;
  } else {
    await db.from('settings').insert({
      user_id:       currentUser.id,
      target_amount: 500000,
      target_date:   '2033-05-01',
    });
  }
  document.getElementById('setting-target').value = userSettings.target_amount;
  document.getElementById('setting-date').value   = userSettings.target_date;
}

async function saveSettings() {
  const target = parseFloat(document.getElementById('setting-target').value);
  const date   = document.getElementById('setting-date').value;
  if (!target || !date) { alert('Preencha todos os campos.'); return; }

  const { error } = await db.from('settings')
    .update({ target_amount: target, target_date: date })
    .eq('user_id', currentUser.id);

  if (error) { alert('Erro ao salvar: ' + error.message); return; }

  userSettings.target_amount = target;
  userSettings.target_date   = date;
  showToast('Configurações salvas!');
  await renderGoal();
}

// ─── Meses disponíveis ────────────────────────────────────────────────────────
async function loadAvailableMonths(selectLatest) {
  const { data } = await db.from('transactions').select('month_year')
    .eq('user_id', currentUser.id);

  availableMonths = [...new Set((data || []).map(r => r.month_year))].sort().reverse();

  const sel = document.getElementById('month-selector');
  sel.innerHTML = '';

  if (availableMonths.length === 0) {
    sel.innerHTML = '<option value="">Nenhum extrato importado</option>';
    showEmptyState();
    return;
  }

  for (const m of availableMonths) {
    const opt = Object.assign(document.createElement('option'), {
      value: m, textContent: formatMonthLabel(m),
    });
    sel.appendChild(opt);
  }

  if (selectLatest || !currentMonth || !availableMonths.includes(currentMonth)) {
    currentMonth = availableMonths[0];
  }
  sel.value = currentMonth;

  await loadDashboard();
  await renderGoal();
}

async function onMonthChange() {
  currentMonth = document.getElementById('month-selector').value;
  await loadDashboard();
}

// ─── Dashboard principal ──────────────────────────────────────────────────────
async function loadDashboard() {
  if (!currentMonth) return;
  showLoading();
  document.getElementById('empty-state').classList.add('hidden');

  const { data: transactions } = await db.from('transactions').select('*')
    .eq('user_id', currentUser.id)
    .eq('month_year', currentMonth)
    .order('date', { ascending: false });

  if (!transactions || transactions.length === 0) { showEmptyState(); return; }

  const { byCategory, totalIncome, totalExpenses, totalInvested } = calcTotals(transactions);

  renderCards(totalIncome, totalExpenses, totalInvested);
  renderPieChart(byCategory);
  renderTransactionTable(transactions);

  const prevAvg = await getPreviousAvg();
  renderRecommendations(byCategory, prevAvg);

  hideLoading();
}

function calcTotals(transactions) {
  const byCategory = {};
  let totalIncome = 0, totalExpenses = 0, totalInvested = 0;

  for (const t of transactions) {
    byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    if      (t.category === 'Receitas')     totalIncome   += t.amount;
    else if (t.category === 'Investimentos') totalInvested += Math.abs(t.amount);
    else if (t.amount < 0)                  totalExpenses += Math.abs(t.amount);
  }
  return { byCategory, totalIncome, totalExpenses, totalInvested };
}

function renderCards(income, expenses, invested) {
  const balance = income - expenses - invested;
  set('card-income',   formatBRL(income));
  set('card-expenses', formatBRL(expenses));
  set('card-invested', formatBRL(invested));
  set('card-balance',  formatBRL(balance));
  document.getElementById('card-balance').className =
    'card-value ' + (balance >= 0 ? 'positive' : 'negative');
}

async function getPreviousAvg() {
  const prev = availableMonths.filter(m => m !== currentMonth);
  if (prev.length === 0) return null;

  const { data } = await db.from('transactions').select('category,amount')
    .eq('user_id', currentUser.id)
    .in('month_year', prev);

  if (!data) return null;
  const sums = {};
  for (const t of data) {
    if (t.amount < 0 && t.category !== 'Investimentos')
      sums[t.category] = (sums[t.category] || 0) + Math.abs(t.amount);
  }
  const n = prev.length;
  for (const k in sums) sums[k] /= n;
  return sums;
}

// ─── Tabela de transações ─────────────────────────────────────────────────────
function renderTransactionTable(transactions) {
  document.getElementById('transactions-body').innerHTML = transactions.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td class="desc-cell" title="${t.description}">${t.description}</td>
      <td>
        <span class="cat-badge"
          style="background:${getCategoryColor(t.category)}20;color:${getCategoryColor(t.category)}"
          onclick="openCategoryEdit(this,'${t.id}','${t.category}')">
          ${t.category}
        </span>
      </td>
      <td class="${t.amount < 0 ? 'negative' : 'positive'} text-right">
        ${formatBRL(t.amount)}
      </td>
    </tr>`).join('');
}

function openCategoryEdit(badge, txId, current) {
  const sel = document.createElement('select');
  sel.className = 'cat-select';
  for (const cat of ALL_CATEGORY_NAMES) {
    const opt = Object.assign(document.createElement('option'), { value: cat, textContent: cat });
    if (cat === current) opt.selected = true;
    sel.appendChild(opt);
  }
  sel.onchange = async () => {
    await db.from('transactions').update({ category: sel.value }).eq('id', txId);
    await loadDashboard();
  };
  sel.onblur = () => { if (sel.parentNode) sel.replaceWith(badge); };
  badge.replaceWith(sel);
  sel.focus();
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
function showTab(name) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.getElementById(`tab-${name}`).classList.remove('hidden');
  document.querySelector(`[data-tab="${name}"]`).classList.add('active');
  if (name === 'history') renderHistory();
  if (name === 'goal')    renderGoal();
}

// ─── Helpers de UI ────────────────────────────────────────────────────────────
function showLoading() {
  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('dashboard-content').classList.add('hidden');
}
function hideLoading() {
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('dashboard-content').classList.remove('hidden');
}
function showEmptyState() {
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('dashboard-content').classList.add('hidden');
  document.getElementById('empty-state').classList.remove('hidden');
}

function formatBRL(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
function formatDate(str) {
  const [y, m, d] = str.split('-');
  return `${d}/${m}/${y}`;
}
function set(id, val) { document.getElementById(id).textContent = val; }

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 3000);
}

document.addEventListener('DOMContentLoaded', init);

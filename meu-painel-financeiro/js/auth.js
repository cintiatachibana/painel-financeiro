// ─── Supabase client (usado em todas as páginas) ──────────────────────────────
const { createClient } = window.supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ─── Funções de autenticação ──────────────────────────────────────────────────
async function login() {
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const errorEl  = document.getElementById('auth-error');

  if (!email || !password) { showAuthError(errorEl, 'Preencha e-mail e senha.'); return; }

  const btn = document.querySelector('#login-form .btn-primary');
  btn.disabled = true; btn.textContent = 'Entrando…';

  const { error } = await db.auth.signInWithPassword({ email, password });

  if (error) {
    btn.disabled = false; btn.textContent = 'Entrar';
    showAuthError(errorEl, 'E-mail ou senha incorretos.');
    return;
  }
  window.location.href = 'dashboard.html';
}

async function register() {
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const errorEl  = document.getElementById('auth-error');

  if (!email || !password) { showAuthError(errorEl, 'Preencha todos os campos.'); return; }
  if (password.length < 6)  { showAuthError(errorEl, 'Senha deve ter pelo menos 6 caracteres.'); return; }

  const btn = document.querySelector('#register-form .btn-primary');
  btn.disabled = true; btn.textContent = 'Criando conta…';

  const { error } = await db.auth.signUp({ email, password });

  if (error) {
    btn.disabled = false; btn.textContent = 'Criar conta';
    showAuthError(errorEl, 'Erro: ' + error.message);
    return;
  }
  window.location.href = 'dashboard.html';
}

async function logout() {
  await db.auth.signOut();
  window.location.href = 'index.html';
}

function showRegister() {
  document.getElementById('login-form').classList.add('hidden');
  document.getElementById('register-form').classList.remove('hidden');
  document.getElementById('auth-error').classList.add('hidden');
}

function showLogin() {
  document.getElementById('register-form').classList.add('hidden');
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('auth-error').classList.add('hidden');
}

function showAuthError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

// Se estiver na página de login e já houver sessão → vai direto pro dashboard
(async () => {
  if (document.getElementById('login-form')) {
    const { data: { session } } = await db.auth.getSession();
    if (session) window.location.href = 'dashboard.html';
  }
})();

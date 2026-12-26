/**
 * win-money — Main Application Controller
 * Clean, minimal, gaptek-friendly Login/Register (with Referral Subscription Code)
 * + Responsive Shell (Mobile Bottom Nav + Desktop Sidebar)
 */

import { icon } from './icons.js';
import { auth, passwordStrength } from './auth.js';
import { store, escapeHTML, formatDateLongID } from './store.js';
import { exportToExcelXLSX, exportToPDF } from './exporter.js';
import { TransactionModal } from './calculator.js';
import {
  renderLedgerView,
  renderWalletView,
  renderAnalysisView,
  renderMoreView,
  resetUiState
} from './views.js';
import { renderAdminView, resetAdminState } from './admin.js';

const BASE_NAV_TABS = [
  { id: 'ledger', label: 'Buku Kas', icon: 'nav-ledger' },
  { id: 'wallet', label: 'Dompet', icon: 'nav-wallet' },
  { id: 'analysis', label: 'Analisis', icon: 'nav-analysis' },
  { id: 'more', label: 'Lainnya', icon: 'nav-more' }
];

function getVisibleTabs() {
  if (currentUser?.isAdmin) {
    return [...BASE_NAV_TABS, { id: 'admin', label: 'Admin', icon: 'nav-admin' }];
  }
  return BASE_NAV_TABS;
}

const authScreen = document.getElementById('authScreen');
const appShell = document.getElementById('app');
const mainViewport = document.getElementById('mainViewport');
const mobileBottomNav = document.getElementById('mobileBottomNav');
const sidebarNav = document.getElementById('sidebarNav');
const sidebarBooksList = document.getElementById('sidebarBooksList');
const sidebarUserGreeting = document.getElementById('sidebarUserGreeting');
const sidebarAddBtn = document.getElementById('sidebarAddBtn');
const sidebarAddIcon = document.getElementById('sidebarAddIcon');
const sidebarPrivacyBtn = document.getElementById('sidebarPrivacyBtn');
const sidebarPrivacyIcon = document.getElementById('sidebarPrivacyIcon');
const sidebarPrivacyLabel = document.getElementById('sidebarPrivacyLabel');
const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
const fabAddBtn = document.getElementById('fabAddBtn');
const fabPencilIcon = document.getElementById('fabPencilIcon');

const txModalBackdrop = document.getElementById('txModalBackdrop');
const txModalEl = document.getElementById('txModal');
const subModalBackdrop = document.getElementById('subModalBackdrop');
const subModalEl = document.getElementById('subModal');
const toastContainer = document.getElementById('toastContainer');

let currentUser = null;
let authTab = 'login';
let authErrorMsg = '';
// Keep form draft across validation errors so a non-tech user doesn't have to retype everything!
let authDraft = {
  loginUsername: '',
  regDisplayName: '',
  regUsername: '',
  regReferral: '',
  regPassword: '',
  regConfirm: ''
};

fabPencilIcon.innerHTML = icon('pencil-fab');
sidebarAddIcon.innerHTML = icon('pencil-fab');

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function closeSubModal() {
  subModalBackdrop.classList.remove('open');
  subModalBackdrop.setAttribute('aria-hidden', 'true');
}

function openSubModal({ title, html, onBind }) {
  subModalEl.innerHTML = `
    <div class="sub-modal-header">
      <h3 class="sub-modal-title">${escapeHTML(title)}</h3>
      <button type="button" class="tx-header-btn" id="closeSubModalBtn" aria-label="Tutup">✕</button>
    </div>
    <div class="sub-modal-body" id="subModalBody">${html}</div>
  `;
  subModalEl.querySelector('#closeSubModalBtn').onclick = closeSubModal;
  subModalBackdrop.classList.add('open');
  subModalBackdrop.setAttribute('aria-hidden', 'false');
  if (onBind) {
    onBind(subModalEl.querySelector('#subModalBody'), closeSubModal);
  }
}

subModalBackdrop.addEventListener('click', (e) => {
  if (e.target === subModalBackdrop) closeSubModal();
});

const txModal = new TransactionModal({
  backdropEl: txModalBackdrop,
  modalEl: txModalEl,
  onSaved: () => renderApp(),
  onToast: showToast,
  openSubModal
});

async function handleLogout() {
  txModal.close();
  closeSubModal();
  if (store.pendingCloudSave) {
    await store.flushCloudSave();
  }
  await auth.logout();
  store.unload();
  resetUiState();
  resetAdminState();
  currentUser = null;
  authDraft = { loginUsername: '', regDisplayName: '', regUsername: '', regReferral: '', regPassword: '', regConfirm: '' };
  mainViewport.innerHTML = '';
  authErrorMsg = '';
  authTab = 'login';
  document.documentElement.setAttribute('data-theme', 'sakura');
  showAuthView();
  window.scrollTo(0, 0);
  showToast('Berhasil keluar 👋');
}

const appContext = {
  render: () => renderApp(),
  showToast,
  openSubModal,
  openTxModal: (opts) => txModal.open(opts),
  getCurrentUser: () => currentUser,
  refreshUser: (u) => {
    currentUser = u;
    renderApp();
  },
  logout: handleLogout
};

/* ============================================================================
   CLEAN AUTHENTICATION SCREEN (Login & Register with Referral Code)
   ============================================================================ */
function showAuthView() {
  appShell.style.display = 'none';
  authScreen.style.display = 'flex';
  renderAuthScreen();
}

function enterAppForUser(user, { remoteState = null, withDemoData = false } = {}) {
  currentUser = user;
  authDraft = { loginUsername: '', regDisplayName: '', regUsername: '', regReferral: '', regPassword: '', regConfirm: '' };
  resetUiState();
  resetAdminState();
  store.loadForUser(user, { remoteState, withDemoData });
  if (user.isAdmin) {
    store.state.settings.activeTab = 'admin';
  } else if (store.state.settings.activeTab === 'admin') {
    store.state.settings.activeTab = 'ledger';
  }
  authScreen.style.display = 'none';
  authScreen.innerHTML = '';
  appShell.style.display = 'flex';
  window.scrollTo(0, 0);
  renderApp();
}

function renderAuthScreen() {
  const isLogin = authTab === 'login';

  authScreen.innerHTML = `
    <div class="auth-card-shell compact-auth">
      <div class="auth-brand-panel">
        <div class="auth-logo-wrap">
          <img src="assets/icon.svg" alt="win-money" />
        </div>
        <h1 class="auth-brand-title">win-money</h1>
        <p class="auth-brand-sub">Catat pemasukan & pengeluaran harian dengan mudah.</p>
      </div>

      <div class="auth-form-panel">
        <div class="auth-tabs">
          <button type="button" class="auth-tab-btn ${isLogin ? 'active' : ''}" data-auth-tab="login">Masuk</button>
          <button type="button" class="auth-tab-btn ${!isLogin ? 'active' : ''}" data-auth-tab="register">Daftar</button>
        </div>

        ${authErrorMsg ? `<div class="auth-error" role="alert">⚠️ ${escapeHTML(authErrorMsg)}</div>` : ''}

        ${isLogin ? `
          <form id="loginForm" novalidate>
            <div class="form-group">
              <label class="form-label" for="loginUsername">Username</label>
              <input type="text" id="loginUsername" class="form-input" value="${escapeHTML(authDraft.loginUsername)}" placeholder="Ketik username kamu" autocomplete="username" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="loginPassword">Password</label>
              <div class="pw-field-wrap">
                <input type="password" id="loginPassword" class="form-input" placeholder="Ketik password kamu" autocomplete="current-password" required />
                <button type="button" class="pw-toggle-btn" data-toggle-pw="loginPassword" aria-label="Lihat password">${icon('ui-eye')}</button>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
              <label class="auth-check-row" style="margin-bottom:0;">
                <input type="checkbox" id="loginRemember" checked />
                <span>Tetap masuk</span>
              </label>
              <button type="button" id="btnForgotPw" style="font-size:12.5px;font-weight:700;color:var(--primary);">Lupa password?</button>
            </div>
            <button type="submit" class="btn-primary" style="width:100%;padding:12px 18px;font-size:15px;">
              Masuk
            </button>
          </form>

          <div class="auth-divider">atau</div>

          <button type="button" class="btn-soft" id="btnDemoLogin" style="width:100%;padding:11px 16px;">
            Coba Akun Demo
          </button>
        ` : `
          <form id="registerForm" novalidate>
            <div class="form-group">
              <label class="form-label" for="regReferral">Kode Referral / Berlangganan *</label>
              <input type="text" id="regReferral" class="form-input upper-input" value="${escapeHTML(authDraft.regReferral)}" placeholder="Ketik kode berlangganan" maxlength="30" required />
            </div>
            <div class="auth-two-col">
              <div class="form-group">
                <label class="form-label" for="regDisplayName">Nama Kamu *</label>
                <input type="text" id="regDisplayName" class="form-input" value="${escapeHTML(authDraft.regDisplayName)}" placeholder="Contoh: Ibu Sari" maxlength="40" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="regUsername">Username *</label>
                <input type="text" id="regUsername" class="form-input" value="${escapeHTML(authDraft.regUsername)}" placeholder="Tanpa spasi, cth: ibusari" maxlength="40" autocomplete="username" required />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="regPassword">Password *</label>
              <div class="pw-field-wrap">
                <input type="password" id="regPassword" class="form-input" value="${escapeHTML(authDraft.regPassword)}" placeholder="Minimal 6 karakter" autocomplete="new-password" required />
                <button type="button" class="pw-toggle-btn" data-toggle-pw="regPassword" aria-label="Lihat password">${icon('ui-eye')}</button>
              </div>
              <div class="pw-strength-bar" id="pwStrengthBar" style="display:${authDraft.regPassword ? 'block' : 'none'};"><div class="pw-strength-fill" id="pwStrengthFill" style="width:0%;"></div></div>
              <div id="pwStrengthText" style="font-size:11.5px;font-weight:700;margin-top:3px;color:var(--text-sub);display:${authDraft.regPassword ? 'block' : 'none'};"></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="regConfirm">Ulangi Password *</label>
              <div class="pw-field-wrap">
                <input type="password" id="regConfirm" class="form-input" value="${escapeHTML(authDraft.regConfirm)}" placeholder="Ketik ulang password" autocomplete="new-password" required />
                <button type="button" class="pw-toggle-btn" data-toggle-pw="regConfirm" aria-label="Lihat ulangi password">${icon('ui-eye')}</button>
              </div>
            </div>
            <button type="submit" class="btn-primary" style="width:100%;padding:12px 18px;font-size:15px;">
              Daftar Sekarang
            </button>
          </form>
        `}
      </div>
    </div>
  `;

  authScreen.querySelectorAll('[data-auth-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      authTab = btn.getAttribute('data-auth-tab');
      authErrorMsg = '';
      renderAuthScreen();
    });
  });

  authScreen.querySelectorAll('[data-toggle-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-toggle-pw'));
      if (!target) return;
      const showing = target.type === 'text';
      target.type = showing ? 'password' : 'text';
      btn.innerHTML = showing ? icon('ui-eye') : icon('ui-eye-off');
    });
  });

  if (isLogin) {
    const form = authScreen.querySelector('#loginForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      authErrorMsg = '';
      const submitBtn = form.querySelector('button[type="submit"]');
      const username = authScreen.querySelector('#loginUsername').value;
      const password = authScreen.querySelector('#loginPassword').value;
      const remember = authScreen.querySelector('#loginRemember').checked;
      authDraft.loginUsername = username;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Memeriksa...'; }
      try {
        const res = await auth.login({ username, password, remember });
        enterAppForUser(res.user, { remoteState: res.state });
        showToast(`Selamat datang, ${res.user.displayName}! ✨`);
      } catch (err) {
        authErrorMsg = err.message || 'Gagal masuk.';
        renderAuthScreen();
      }
    });

    authScreen.querySelector('#btnForgotPw')?.addEventListener('click', () => {
      openSubModal({
        title: 'Lupa Password?',
        html: `
          <p style="margin:0 0 14px;font-size:14px;color:var(--text-sub);line-height:1.6;">
            Password kamu tersimpan terenkripsi dengan aman sehingga tidak dapat dilihat oleh siapa pun.
          </p>
          <p style="margin:0 0 16px;font-size:14px;color:var(--text-sub);line-height:1.6;">
            Silakan hubungi admin untuk bantuan reset akun, atau gunakan <strong>Coba Akun Demo</strong>.
          </p>
          <button type="button" class="btn-primary" id="btnCloseForgot" style="width:100%;">Mengerti</button>
        `,
        onBind: (body, closeSub) => {
          body.querySelector('#btnCloseForgot').onclick = closeSub;
        }
      });
    });

    authScreen.querySelector('#btnDemoLogin').addEventListener('click', async () => {
      const btn = authScreen.querySelector('#btnDemoLogin');
      if (btn) { btn.disabled = true; btn.textContent = 'Membuka Demo...'; }
      try {
        const res = await auth.loginDemo();
        enterAppForUser(res.user, { remoteState: res.state, withDemoData: true });
        showToast(`Selamat datang, ${res.user.displayName}! ✨`);
      } catch (err) {
        authErrorMsg = err.message || 'Gagal masuk demo.';
        renderAuthScreen();
      }
    });
  } else {
    const pwInp = authScreen.querySelector('#regPassword');
    const bar = authScreen.querySelector('#pwStrengthBar');
    const fill = authScreen.querySelector('#pwStrengthFill');
    const txt = authScreen.querySelector('#pwStrengthText');
    const updatePwStrength = () => {
      if (!pwInp.value) {
        bar.style.display = 'none';
        txt.style.display = 'none';
        fill.style.width = '0%';
        txt.textContent = '';
        return;
      }
      const st = passwordStrength(pwInp.value);
      bar.style.display = 'block';
      txt.style.display = 'block';
      fill.style.width = `${st.pct}%`;
      fill.style.background = st.color;
      txt.textContent = st.label;
      txt.style.color = st.color;
    };
    pwInp.addEventListener('input', updatePwStrength);
    if (pwInp.value) updatePwStrength();

    const form = authScreen.querySelector('#registerForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      authErrorMsg = '';
      const submitBtn = form.querySelector('button[type="submit"]');
      const referralCode = authScreen.querySelector('#regReferral').value;
      const displayName = authScreen.querySelector('#regDisplayName').value;
      const username = authScreen.querySelector('#regUsername').value;
      const password = authScreen.querySelector('#regPassword').value;
      const confirm = authScreen.querySelector('#regConfirm').value;

      authDraft.regReferral = referralCode;
      authDraft.regDisplayName = displayName;
      authDraft.regUsername = username;
      authDraft.regPassword = password;
      authDraft.regConfirm = confirm;

      try {
        if (password !== confirm) {
          throw new Error('Password dan Ulangi Password tidak sama.');
        }
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Mendaftarkan...'; }
        const res = await auth.register({ displayName, username, password, referralCode, remember: true });
        enterAppForUser(res.user, { remoteState: res.state, withDemoData: false });
        showToast(`Pendaftaran berhasil! Halo, ${res.user.displayName} 🎉`);
      } catch (err) {
        authErrorMsg = err.message || 'Gagal mendaftar.';
        renderAuthScreen();
      }
    });
  }
}

/* ============================================================================
   AUTHENTICATED APP RENDERING
   ============================================================================ */
function applyTheme() {
  const theme = store.state.settings.theme || 'sakura';
  document.documentElement.setAttribute('data-theme', theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    const primary = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    if (primary) metaTheme.setAttribute('content', primary);
  }
}

function renderNavigation() {
  const activeTab = store.state.settings.activeTab || 'ledger';
  const activeBookId = store.state.settings.activeBookId;
  const hidden = store.state.settings.hideBalances;

  if (sidebarUserGreeting && currentUser) {
    sidebarUserGreeting.textContent = `Halo, ${currentUser.displayName}`;
  }

  const tabs = getVisibleTabs();
  mobileBottomNav.style.gridTemplateColumns = `repeat(${tabs.length}, 1fr)`;
  mobileBottomNav.innerHTML = tabs.map(tab => `
    <button type="button" class="bottom-nav-item ${activeTab === tab.id ? 'active' : ''}" data-nav="${tab.id}">
      <span class="bottom-nav-icon">${icon(tab.icon)}</span>
      <span>${tab.label}</span>
    </button>
  `).join('');

  sidebarNav.innerHTML = tabs.map(tab => `
    <button type="button" class="sidebar-nav-item ${activeTab === tab.id ? 'active' : ''}" data-nav="${tab.id}">
      ${icon(tab.icon)}
      <span>${tab.label}</span>
    </button>
  `).join('');

  sidebarBooksList.innerHTML = store.state.books.map(b => `
    <button type="button" class="sidebar-book-btn ${b.id === activeBookId ? 'active' : ''}" data-sbook="${escapeHTML(b.id)}">
      ${icon(b.icon || 'nav-ledger')}
      <span>${escapeHTML(b.name)}</span>
    </button>
  `).join('');

  sidebarPrivacyIcon.innerHTML = hidden ? icon('ui-eye') : icon('ui-eye-off');
  sidebarPrivacyLabel.textContent = hidden ? 'Tampilkan Saldo' : 'Sembunyikan Saldo';

  if (activeTab === 'ledger' || activeTab === 'wallet') {
    fabAddBtn.classList.remove('hidden');
  } else {
    fabAddBtn.classList.add('hidden');
  }

  document.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentUser?.subscription?.isExpired && !currentUser.isAdmin && !currentUser.isDemo) return;
      store.updateSettings({ activeTab: btn.getAttribute('data-nav') });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  sidebarBooksList.querySelectorAll('[data-sbook]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (currentUser?.subscription?.isExpired && !currentUser.isAdmin && !currentUser.isDemo) return;
      store.updateSettings({ activeBookId: btn.getAttribute('data-sbook'), activeTab: 'ledger' });
    });
  });
}

function renderExpiredGate() {
  const expText = formatDateLongID(currentUser?.subscription?.expiresAt || '');
  fabAddBtn.classList.add('hidden');
  mainViewport.innerHTML = `
    <header class="hero-header compact-hero">
      <div class="hero-inner">
        <h1 class="hero-title" style="margin-bottom:4px;">Masa Aktif Berakhir</h1>
        <div style="font-size:13.5px;opacity:0.92;font-weight:600;">
          Langganan ${escapeHTML(currentUser?.displayName || '')} berakhir pada ${escapeHTML(expText)}.
        </div>
      </div>
    </header>
    <section class="sheet-body" style="margin-top:0;border-radius:0;padding-top:24px;">
      <div class="sheet-inner" style="max-width:480px;">
        <div class="more-card">
          <h2 class="more-card-title">🎟️ Perpanjang Langganan</h2>
          <p style="margin:0 0 14px;font-size:13.5px;color:var(--text-sub);">
            Masukkan kode berlangganan baru dari admin untuk mengaktifkan kembali akunmu. Semua data catatanmu tetap tersimpan aman.
          </p>
          <div class="form-group">
            <input type="text" id="expiredCodeInput" class="form-input upper-input" placeholder="Ketik kode berlangganan baru" maxlength="30" />
          </div>
          <button type="button" class="btn-primary" id="btnExpiredRedeem" style="width:100%;margin-bottom:14px;">Aktifkan Sekarang</button>
          <div style="display:flex;gap:8px;padding-top:12px;border-top:1px solid var(--border);">
            <button type="button" class="btn-soft" id="btnExpExcel" style="flex:1;font-size:12.5px;">Download Excel</button>
            <button type="button" class="btn-soft" id="btnExpPdf" style="flex:1;font-size:12.5px;">Download PDF</button>
          </div>
          <button type="button" class="btn-neutral" id="btnExpLogout" style="width:100%;margin-top:10px;">🚪 Keluar</button>
        </div>
      </div>
    </section>
  `;

  mainViewport.querySelector('#btnExpiredRedeem').onclick = async () => {
    const code = mainViewport.querySelector('#expiredCodeInput').value;
    try {
      const updated = await auth.redeemSubscriptionCode(code);
      currentUser = updated;
      showToast(`Langganan "${updated.subscription.plan}" aktif kembali! ✨`);
      renderApp();
    } catch (err) {
      showToast(err.message);
    }
  };
  mainViewport.querySelector('#btnExpExcel').onclick = async () => {
    try {
      await exportToExcelXLSX({ scope: 'all', user: currentUser });
      showToast('Excel diunduh ✓');
    } catch (err) {
      showToast(err.message);
    }
  };
  mainViewport.querySelector('#btnExpPdf').onclick = () => {
    try {
      exportToPDF({ scope: 'all', user: currentUser });
      showToast('PDF diunduh ✓');
    } catch (err) {
      showToast(err.message);
    }
  };
  mainViewport.querySelector('#btnExpLogout').onclick = handleLogout;
}

function renderApp() {
  if (!currentUser) {
    showAuthView();
    return;
  }
  applyTheme();
  renderNavigation();

  if (currentUser.subscription?.isExpired && !currentUser.isAdmin && !currentUser.isDemo) {
    renderExpiredGate();
    return;
  }

  const activeTab = store.state.settings.activeTab || 'ledger';
  if (activeTab === 'admin' && currentUser?.isAdmin) {
    renderAdminView(mainViewport, appContext);
  } else if (activeTab === 'ledger') {
    renderLedgerView(mainViewport, appContext);
  } else if (activeTab === 'wallet') {
    renderWalletView(mainViewport, appContext);
  } else if (activeTab === 'analysis') {
    renderAnalysisView(mainViewport, appContext);
  } else {
    renderMoreView(mainViewport, appContext);
  }
}

fabAddBtn.addEventListener('click', () => {
  if (!currentUser || currentUser.subscription?.isExpired) return;
  txModal.open();
});
sidebarAddBtn.addEventListener('click', () => {
  if (!currentUser || currentUser.subscription?.isExpired) return;
  txModal.open();
});
sidebarPrivacyBtn.addEventListener('click', () => {
  if (!currentUser) return;
  store.updateSettings({ hideBalances: !store.state.settings.hideBalances });
});
sidebarLogoutBtn.addEventListener('click', handleLogout);

document.addEventListener('keydown', (e) => {
  if (!currentUser) return;
  if (txModal.isOpen || subModalBackdrop.classList.contains('open')) {
    if (e.key === 'Escape' && subModalBackdrop.classList.contains('open')) {
      closeSubModal();
    }
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    txModal.open();
  }
});

store.subscribe(() => {
  if (currentUser) renderApp();
});

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden' && store.pendingCloudSave) {
    store.flushCloudSave();
  } else if (
    document.visibilityState === 'visible' &&
    currentUser &&
    !currentUser.isDemo &&
    !store.pendingCloudSave
  ) {
    const fresh = await auth.restoreSession();
    if (fresh && fresh.user) {
      currentUser = fresh.user;
      if (fresh.state) {
        store.loadForUser(fresh.user, { remoteState: fresh.state });
      }
      renderApp();
    }
  }
});

(async function boot() {
  const existing = await auth.restoreSession();
  if (existing && existing.user) {
    enterAppForUser(existing.user, { remoteState: existing.state });
  } else {
    showAuthView();
  }
})();

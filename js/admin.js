/**
 * win-money — Admin Panel View (Server-Protected RBAC)
 * 1. Kelola Pelanggan (Users, Subscription Plan, Expiry Date, Suspend/Activate, Reset Password, Delete)
 * 2. Kelola Kode Referral (Custom/Auto Code, Plan Name, Active Duration in Days, Quota, Toggle, Copy)
 * 3. Backup & Restore Database (Full JSON Cloud Dump, Customer & Referral Excel .xlsx Report, Restore JSON)
 */

import { supabaseRpc } from './supabase.js';
import { auth } from './auth.js';
import { escapeHTML, formatDateLongID, todayISO } from './store.js';
import { icon } from './icons.js';

const adminState = {
  subTab: 'users', // 'users' | 'referrals' | 'backup'
  search: '',
  statusFilter: 'all', // 'all' | 'active' | 'expired' | 'disabled'
  loading: false,
  data: null, // { stats, users, codes }
  error: ''
};

export function resetAdminState() {
  adminState.subTab = 'users';
  adminState.search = '';
  adminState.statusFilter = 'all';
  adminState.loading = false;
  adminState.data = null;
  adminState.error = '';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function addDaysISO(baseISO, days) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(String(baseISO || ''))
    ? new Date(`${baseISO}T00:00:00`)
    : new Date();
  const today = new Date();
  const start = base > today ? base : today;
  start.setDate(start.getDate() + Number(days));
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
}

function formatDurationLabel(days) {
  const d = Number(days) || 0;
  if (d >= 3650) return 'Selamanya (10 Thn)';
  if (d === 365) return '1 Tahun (365 hari)';
  if (d === 180) return '6 Bulan (180 hari)';
  if (d === 90) return '3 Bulan (90 hari)';
  if (d === 30) return '1 Bulan (30 hari)';
  return `${d} hari`;
}

async function fetchAdminDashboard(container, ctx, force = false) {
  if (adminState.loading) return;
  if (adminState.data && !force) return;
  adminState.loading = true;
  adminState.error = '';
  drawAdminHTML(container, ctx);

  try {
    const token = auth.getToken();
    const res = await supabaseRpc('wm_admin_get_dashboard', { p_token: token });
    adminState.data = res;
  } catch (err) {
    adminState.error = err.message || 'Gagal memuat data admin.';
  } finally {
    adminState.loading = false;
    drawAdminHTML(container, ctx);
  }
}

export function renderAdminView(container, ctx) {
  const user = ctx.getCurrentUser();
  if (!user?.isAdmin) {
    container.innerHTML = `
      <section class="sheet-body" style="margin-top:0;">
        <div class="sheet-inner">
          <div class="empty-state">
            <h3>Akses Ditolak</h3>
            <p>Halaman ini hanya untuk Administrator.</p>
          </div>
        </div>
      </section>
    `;
    return;
  }

  drawAdminHTML(container, ctx);
  if (!adminState.data && !adminState.loading) {
    fetchAdminDashboard(container, ctx, true);
  }
}

function drawAdminHTML(container, ctx) {
  const stats = adminState.data?.stats || {
    totalUsers: 0,
    activeUsers: 0,
    expiredUsers: 0,
    activeCodes: 0,
    totalTransactions: 0
  };
  const users = adminState.data?.users || [];
  const codes = adminState.data?.codes || [];

  container.innerHTML = `
    <header class="hero-header compact-hero">
      <div class="hero-inner">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
          <div>
            <h1 class="hero-title" style="margin:0 0 2px;">Panel Admin</h1>
            <div style="font-size:13px;opacity:0.92;font-weight:600;">Kelola pelanggan, kode referral & backup database</div>
          </div>
          <button type="button" class="hero-pill-btn" data-admin="refresh" ${adminState.loading ? 'disabled' : ''}>
            <span>${adminState.loading ? '⏳' : '↻'}</span>
            <span>${adminState.loading ? 'Memuat...' : 'Muat Ulang'}</span>
          </button>
        </div>

        <div class="admin-kpi-grid">
          <div class="admin-kpi-card">
            <div class="admin-kpi-label">Pelanggan</div>
            <div class="admin-kpi-val num">${stats.totalUsers}</div>
          </div>
          <div class="admin-kpi-card">
            <div class="admin-kpi-label">Aktif</div>
            <div class="admin-kpi-val num">${stats.activeUsers}</div>
          </div>
          <div class="admin-kpi-card">
            <div class="admin-kpi-label">Kode Aktif</div>
            <div class="admin-kpi-val num">${stats.activeCodes}</div>
          </div>
          <div class="admin-kpi-card">
            <div class="admin-kpi-label">Total Transaksi</div>
            <div class="admin-kpi-val num">${stats.totalTransactions}</div>
          </div>
        </div>
      </div>
    </header>

    <section class="sheet-body" style="margin-top:0;border-radius:0;padding-top:18px;">
      <div class="sheet-inner">
        <div class="sub-pill-wrap">
          <div class="sub-pill-switch">
            <button type="button" class="sub-pill-btn ${adminState.subTab === 'users' ? 'active' : ''}" data-admin-tab="users">Pelanggan</button>
            <button type="button" class="sub-pill-btn ${adminState.subTab === 'referrals' ? 'active' : ''}" data-admin-tab="referrals">Kode Referral</button>
            <button type="button" class="sub-pill-btn ${adminState.subTab === 'backup' ? 'active' : ''}" data-admin-tab="backup">Backup DB</button>
          </div>
        </div>

        ${adminState.error ? `
          <div class="auth-error" style="max-width:600px;margin:0 auto 16px;">⚠️ ${escapeHTML(adminState.error)}</div>
        ` : ''}

        ${adminState.loading && !adminState.data ? `
          <div class="empty-state">
            <h3>Memuat data dari server...</h3>
          </div>
        ` : adminState.subTab === 'users'
          ? renderUsersTabHTML(users)
          : adminState.subTab === 'referrals'
            ? renderReferralsTabHTML(codes)
            : renderBackupTabHTML(stats)}
      </div>
    </section>
  `;

  bindAdminEvents(container, ctx);
}

function renderUsersTabHTML(users) {
  const q = adminState.search.trim().toLowerCase();
  const filtered = users.filter(u => {
    if (adminState.statusFilter === 'active' && (!u.isActive || u.isExpired)) return false;
    if (adminState.statusFilter === 'expired' && !u.isExpired) return false;
    if (adminState.statusFilter === 'disabled' && u.isActive) return false;
    if (q) {
      const hay = `${u.displayName} ${u.username} ${u.subscriptionCode} ${u.subscriptionPlan}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="admin-toolbar">
      <input type="text" id="adminUserSearch" class="form-input" value="${escapeHTML(adminState.search)}" placeholder="Cari nama, username, atau kode..." style="max-width:340px;" />
      <div class="admin-filter-pills">
        ${[
          ['all', 'Semua'],
          ['active', 'Aktif'],
          ['expired', 'Habis Masa'],
          ['disabled', 'Nonaktif']
        ].map(([id, lbl]) => `
          <button type="button" class="admin-pill ${adminState.statusFilter === id ? 'active' : ''}" data-user-filter="${id}">${lbl}</button>
        `).join('')}
      </div>
    </div>

    ${filtered.length === 0 ? `
      <div class="empty-state">
        <h3>Tidak ada pengguna ditemukan</h3>
      </div>
    ` : `
      <div class="admin-list-grid">
        ${filtered.map(u => {
          let badgeHTML = `<span class="status-badge active">Aktif</span>`;
          if (u.role === 'admin') badgeHTML = `<span class="status-badge admin">Admin</span>`;
          else if (!u.isActive) badgeHTML = `<span class="status-badge disabled">Nonaktif</span>`;
          else if (u.isExpired) badgeHTML = `<span class="status-badge expired">Habis Masa</span>`;
          else if (u.isDemo) badgeHTML = `<span class="status-badge demo">Demo</span>`;

          return `
            <div class="admin-item-card">
              <div class="admin-item-top">
                <div>
                  <div class="admin-item-title">
                    <span>${escapeHTML(u.displayName)}</span>
                    ${badgeHTML}
                  </div>
                  <div class="admin-item-sub">@${escapeHTML(u.username)} • ${u.txCount} transaksi</div>
                </div>
                <button type="button" class="btn-soft" data-edit-user="${escapeHTML(u.id)}" style="padding:7px 14px;font-size:12.5px;">⚙️ Kelola</button>
              </div>
              <div class="admin-item-meta">
                <span>📦 ${escapeHTML(u.subscriptionPlan)}</span>
                <span>🎟️ ${escapeHTML(u.subscriptionCode)}</span>
                <span>📅 s/d ${escapeHTML(formatDateLongID(u.expiresAt))}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderReferralsTabHTML(codes) {
  return `
    <div class="admin-toolbar">
      <div style="font-family:var(--font-display);font-weight:800;font-size:16px;">Daftar Kode Referral (${codes.length})</div>
      <button type="button" class="btn-primary" data-admin="add-referral">+ Buat Kode Baru</button>
    </div>

    ${codes.length === 0 ? `
      <div class="empty-state">
        <h3>Belum ada kode referral</h3>
        <button type="button" class="btn-primary" data-admin="add-referral">+ Buat Kode Pertama</button>
      </div>
    ` : `
      <div class="admin-list-grid">
        ${codes.map(c => {
          const isFull = c.usedCount >= c.maxUses;
          return `
            <div class="admin-item-card">
              <div class="admin-item-top">
                <div>
                  <div class="admin-item-title">
                    <code class="ref-code-badge">${escapeHTML(c.code)}</code>
                    <span class="status-badge ${c.isActive && !isFull ? 'active' : 'disabled'}">
                      ${!c.isActive ? 'Nonaktif' : isFull ? 'Kuota Penuh' : 'Aktif'}
                    </span>
                  </div>
                  <div class="admin-item-sub">${escapeHTML(c.planName)}</div>
                </div>
                <button type="button" class="btn-soft" data-copy-code="${escapeHTML(c.code)}" style="padding:6px 12px;font-size:12px;">📋 Salin</button>
              </div>
              <div class="admin-item-meta">
                <span>⏱️ Masa aktif: <strong>${escapeHTML(formatDurationLabel(c.durationDays))}</strong></span>
                <span>👥 Terpakai: <strong>${c.usedCount} / ${c.maxUses}</strong></span>
              </div>
              <div class="admin-item-actions">
                <button type="button" class="btn-neutral" data-edit-code="${escapeHTML(c.code)}" style="padding:6px 12px;font-size:12px;">✏️ Edit</button>
                <button type="button" class="btn-soft" data-toggle-code="${escapeHTML(c.code)}" style="padding:6px 12px;font-size:12px;">
                  ${c.isActive ? '⏸ Nonaktifkan' : '▶ Aktifkan'}
                </button>
                <button type="button" class="btn-danger-soft" data-del-code="${escapeHTML(c.code)}" style="padding:6px 12px;font-size:12px;">🗑 Hapus</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

function renderBackupTabHTML(stats) {
  return `
    <div class="more-grid">
      <div class="more-card">
        <h2 class="more-card-title">💾 Backup Database Cloud</h2>
        <div class="menu-list">
          <button type="button" class="menu-item-btn" data-admin="backup-json">
            <div class="menu-item-left">
              <span class="menu-item-icon" style="background:#EAF4FD;">${icon('cloud-save')}</span>
              <div>
                <div class="menu-item-title">Download Backup Penuh (.json)</div>
                <div class="menu-item-desc">Semua pelanggan, kode referral & ${stats.totalTransactions} transaksi</div>
              </div>
            </div>
            <span style="color:var(--primary);font-weight:800;">↓</span>
          </button>

          <button type="button" class="menu-item-btn" data-admin="backup-excel">
            <div class="menu-item-left">
              <span class="menu-item-icon" style="background:#E6F7EE;">${icon('excel-sheet')}</span>
              <div>
                <div class="menu-item-title">Download Laporan Pelanggan (.xlsx)</div>
                <div class="menu-item-desc">Rekap pelanggan, masa aktif & kode referral dalam Excel</div>
              </div>
            </div>
            <span style="color:var(--income);font-weight:800;">↓</span>
          </button>
        </div>
      </div>

      <div class="more-card">
        <h2 class="more-card-title">♻️ Pulihkan Database</h2>
        <div class="menu-list">
          <button type="button" class="menu-item-btn" data-admin="restore-json">
            <div class="menu-item-left">
              <span class="menu-item-icon" style="background:#F2ECFC;">${icon('cloud-restore')}</span>
              <div>
                <div class="menu-item-title">Pulihkan dari File Backup (.json)</div>
                <div class="menu-item-desc">Mengembalikan kode referral & data transaksi pelanggan</div>
              </div>
            </div>
            <span style="color:var(--primary);font-weight:800;">↑</span>
          </button>
        </div>
        <input type="file" id="adminRestoreFileInput" accept=".json" style="display:none;" />
      </div>
    </div>
  `;
}

function bindAdminEvents(container, ctx) {
  const users = adminState.data?.users || [];
  const codes = adminState.data?.codes || [];

  container.querySelector('[data-admin="refresh"]')?.addEventListener('click', () => {
    fetchAdminDashboard(container, ctx, true);
  });

  container.querySelectorAll('[data-admin-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.subTab = btn.getAttribute('data-admin-tab');
      drawAdminHTML(container, ctx);
    });
  });

  // Users tab search & filters
  const searchInp = container.querySelector('#adminUserSearch');
  searchInp?.addEventListener('input', (e) => {
    adminState.search = e.target.value;
    drawAdminHTML(container, ctx);
    const nextInp = container.querySelector('#adminUserSearch');
    if (nextInp) {
      nextInp.focus();
      nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
    }
  });

  container.querySelectorAll('[data-user-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.statusFilter = btn.getAttribute('data-user-filter');
      drawAdminHTML(container, ctx);
    });
  });

  container.querySelectorAll('[data-edit-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      const u = users.find(x => x.id === btn.getAttribute('data-edit-user'));
      if (u) openManageUserModal(container, ctx, u);
    });
  });

  // Referrals tab actions
  container.querySelectorAll('[data-admin="add-referral"]').forEach(btn => {
    btn.addEventListener('click', () => openReferralFormModal(container, ctx, null));
  });

  container.querySelectorAll('[data-copy-code]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const code = btn.getAttribute('data-copy-code');
      try {
        await navigator.clipboard.writeText(code);
        ctx.showToast(`Kode "${code}" disalin 📋`);
      } catch {
        ctx.showToast(`Kode: ${code}`);
      }
    });
  });

  container.querySelectorAll('[data-edit-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      const c = codes.find(x => x.code === btn.getAttribute('data-edit-code'));
      if (c) openReferralFormModal(container, ctx, c);
    });
  });

  container.querySelectorAll('[data-toggle-code]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const c = codes.find(x => x.code === btn.getAttribute('data-toggle-code'));
      if (!c) return;
      try {
        await supabaseRpc('wm_admin_upsert_referral', {
          p_token: auth.getToken(),
          p_code: c.code,
          p_plan_name: c.planName,
          p_duration_days: c.durationDays,
          p_max_uses: c.maxUses,
          p_is_active: !c.isActive
        });
        ctx.showToast(`Kode "${c.code}" ${c.isActive ? 'dinonaktifkan' : 'diaktifkan'} ✓`);
        fetchAdminDashboard(container, ctx, true);
      } catch (err) {
        ctx.showToast(err.message);
      }
    });
  });

  container.querySelectorAll('[data-del-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-del-code');
      ctx.openSubModal({
        title: `Hapus Kode "${code}"?`,
        html: `
          <p style="margin:0 0 16px;font-size:14px;color:var(--text-sub);">Kode referral yang dihapus tidak bisa dipakai lagi untuk pendaftaran baru.</p>
          <div style="display:flex;gap:10px;">
            <button type="button" class="btn-neutral" id="delRefNo" style="flex:1;">Batal</button>
            <button type="button" class="btn-danger-solid" id="delRefYes" style="flex:1;">Ya, Hapus</button>
          </div>
        `,
        onBind: (body, closeSub) => {
          body.querySelector('#delRefNo').onclick = closeSub;
          body.querySelector('#delRefYes').onclick = async () => {
            try {
              await supabaseRpc('wm_admin_delete_referral', { p_token: auth.getToken(), p_code: code });
              closeSub();
              ctx.showToast(`Kode "${code}" dihapus`);
              fetchAdminDashboard(container, ctx, true);
            } catch (err) {
              ctx.showToast(err.message);
            }
          };
        }
      });
    });
  });

  // Backup actions
  container.querySelector('[data-admin="backup-json"]')?.addEventListener('click', async () => {
    try {
      ctx.showToast('Menyiapkan backup database...');
      const dump = await supabaseRpc('wm_admin_export_backup', { p_token: auth.getToken() });
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `win-money-db-backup-${todayISO()}.json`);
      ctx.showToast('Backup database (.json) berhasil diunduh ✓');
    } catch (err) {
      ctx.showToast(err.message || 'Gagal mengunduh backup database');
    }
  });

  container.querySelector('[data-admin="backup-excel"]')?.addEventListener('click', async () => {
    try {
      await exportAdminUsersExcel(users, codes);
      ctx.showToast('Laporan Excel pelanggan berhasil diunduh ✓');
    } catch (err) {
      ctx.showToast(err.message || 'Gagal membuat Excel');
    }
  });

  const restoreInput = container.querySelector('#adminRestoreFileInput');
  container.querySelector('[data-admin="restore-json"]')?.addEventListener('click', () => {
    restoreInput?.click();
  });

  restoreInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await supabaseRpc('wm_admin_restore_backup', {
        p_token: auth.getToken(),
        p_backup: parsed
      });
      ctx.showToast(`Pulih: ${res.codesRestored} kode & ${res.statesRestored} data pelanggan ✓`);
      fetchAdminDashboard(container, ctx, true);
    } catch (err) {
      ctx.showToast(err.message || 'File backup tidak valid');
    } finally {
      e.target.value = '';
    }
  });
}

function openManageUserModal(container, ctx, u) {
  const isSelfAdmin = u.role === 'admin';
  ctx.openSubModal({
    title: `Kelola: ${u.displayName}`,
    html: `
      <div class="form-group">
        <label class="form-label" for="admUName">Nama Pelanggan</label>
        <input type="text" id="admUName" class="form-input" value="${escapeHTML(u.displayName)}" maxlength="40" />
      </div>
      <div class="form-group">
        <label class="form-label" for="admUPlan">Nama Paket Berlangganan</label>
        <input type="text" id="admUPlan" class="form-input" value="${escapeHTML(u.subscriptionPlan)}" maxlength="40" />
      </div>
      <div class="form-group">
        <label class="form-label" for="admUExp">Masa Aktif Sampai</label>
        <input type="date" id="admUExp" class="form-input" value="${escapeHTML(u.expiresAt)}" />
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="btn-soft" data-ext-days="30" style="padding:5px 10px;font-size:11.5px;">+30 Hari</button>
          <button type="button" class="btn-soft" data-ext-days="180" style="padding:5px 10px;font-size:11.5px;">+6 Bulan</button>
          <button type="button" class="btn-soft" data-ext-days="365" style="padding:5px 10px;font-size:11.5px;">+1 Tahun</button>
        </div>
      </div>
      ${!isSelfAdmin ? `
        <label class="auth-check-row" style="margin-bottom:14px;">
          <input type="checkbox" id="admUActive" ${u.isActive ? 'checked' : ''} />
          <span>Akun Aktif (hilangkan centang untuk menonaktifkan)</span>
        </label>
      ` : ''}
      <button type="button" class="btn-primary" id="btnAdmSaveUser" style="width:100%;margin-bottom:16px;">Simpan Perubahan</button>

      <div style="border-top:1px solid var(--border);padding-top:14px;margin-bottom:14px;">
        <div class="form-label">🔑 Reset Password Pelanggan</div>
        <div style="display:flex;gap:8px;">
          <input type="text" id="admResetPw" class="form-input" placeholder="Password baru (min 6 karakter)" />
          <button type="button" class="btn-soft" id="btnAdmResetPw" style="white-space:nowrap;">Reset</button>
        </div>
      </div>

      ${!isSelfAdmin ? `
        <div style="border-top:1px solid var(--border);padding-top:12px;">
          <button type="button" class="btn-danger-solid" id="btnAdmDelUser" style="width:100%;">🗑 Hapus Akun Pelanggan</button>
        </div>
      ` : ''}
    `,
    onBind: (body, closeSub) => {
      const expInp = body.querySelector('#admUExp');
      body.querySelectorAll('[data-ext-days]').forEach(btn => {
        btn.onclick = () => {
          expInp.value = addDaysISO(expInp.value, Number(btn.getAttribute('data-ext-days')));
        };
      });

      body.querySelector('#btnAdmSaveUser').onclick = async () => {
        try {
          await supabaseRpc('wm_admin_update_user', {
            p_token: auth.getToken(),
            p_user_id: u.id,
            p_display_name: body.querySelector('#admUName').value,
            p_subscription_plan: body.querySelector('#admUPlan').value,
            p_expires_at: expInp.value,
            p_is_active: isSelfAdmin ? true : body.querySelector('#admUActive').checked
          });
          closeSub();
          ctx.showToast(`Data "${u.displayName}" diperbarui ✓`);
          fetchAdminDashboard(container, ctx, true);
        } catch (err) {
          ctx.showToast(err.message);
        }
      };

      body.querySelector('#btnAdmResetPw').onclick = async () => {
        const newPw = body.querySelector('#admResetPw').value;
        try {
          await supabaseRpc('wm_admin_reset_user_password', {
            p_token: auth.getToken(),
            p_user_id: u.id,
            p_new_password: newPw
          });
          body.querySelector('#admResetPw').value = '';
          ctx.showToast(`Password @${u.username} berhasil direset 🔑`);
        } catch (err) {
          ctx.showToast(err.message);
        }
      };

      body.querySelector('#btnAdmDelUser')?.addEventListener('click', () => {
        ctx.openSubModal({
          title: `Hapus Pelanggan @${u.username}?`,
          html: `
            <p style="margin:0 0 16px;font-size:14px;color:var(--text-sub);">Seluruh akun dan transaksi milik <strong>${escapeHTML(u.displayName)}</strong> akan dihapus permanen.</p>
            <div style="display:flex;gap:10px;">
              <button type="button" class="btn-neutral" id="delUNo" style="flex:1;">Batal</button>
              <button type="button" class="btn-danger-solid" id="delUYes" style="flex:1;">Ya, Hapus</button>
            </div>
          `,
          onBind: (b2, close2) => {
            b2.querySelector('#delUNo').onclick = close2;
            b2.querySelector('#delUYes').onclick = async () => {
              try {
                await supabaseRpc('wm_admin_delete_user', { p_token: auth.getToken(), p_user_id: u.id });
                close2();
                ctx.showToast(`Akun @${u.username} dihapus`);
                fetchAdminDashboard(container, ctx, true);
              } catch (err) {
                ctx.showToast(err.message);
              }
            };
          }
        });
      });
    }
  });
}

function openReferralFormModal(container, ctx, existing) {
  const isEdit = Boolean(existing);
  ctx.openSubModal({
    title: isEdit ? `Edit Kode: ${existing.code}` : 'Buat Kode Referral Baru',
    html: `
      <div class="form-group">
        <label class="form-label" for="refCodeInp">Kode Referral / Berlangganan</label>
        <div style="display:flex;gap:8px;">
          <input type="text" id="refCodeInp" class="form-input upper-input" value="${escapeHTML(existing?.code || '')}" placeholder="Contoh: WIN-PRO-01" maxlength="30" ${isEdit ? 'readonly' : ''} />
          ${!isEdit ? `<button type="button" class="btn-soft" id="btnGenCode" style="white-space:nowrap;">🎲 Acak</button>` : ''}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="refPlanInp">Nama Paket</label>
        <input type="text" id="refPlanInp" class="form-input" value="${escapeHTML(existing?.planName || 'Paket Pro (1 Tahun)')}" placeholder="Misal: Paket Bulanan / Paket VIP" maxlength="50" />
      </div>
      <div class="form-group">
        <label class="form-label" for="refDaysInp">Masa Aktif (Hari)</label>
        <input type="number" min="1" max="36500" id="refDaysInp" class="form-input" value="${existing?.durationDays || 365}" />
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <button type="button" class="btn-soft" data-set-days="7" data-set-plan="Paket Uji Coba (7 Hari)" style="padding:4px 9px;font-size:11.5px;">7 Hari</button>
          <button type="button" class="btn-soft" data-set-days="30" data-set-plan="Paket Bulanan (30 Hari)" style="padding:4px 9px;font-size:11.5px;">30 Hari</button>
          <button type="button" class="btn-soft" data-set-days="90" data-set-plan="Paket 3 Bulan" style="padding:4px 9px;font-size:11.5px;">90 Hari</button>
          <button type="button" class="btn-soft" data-set-days="180" data-set-plan="Paket 6 Bulan" style="padding:4px 9px;font-size:11.5px;">180 Hari</button>
          <button type="button" class="btn-soft" data-set-days="365" data-set-plan="Paket Pro (1 Tahun)" style="padding:4px 9px;font-size:11.5px;">1 Tahun</button>
          <button type="button" class="btn-soft" data-set-days="3650" data-set-plan="Paket VIP (Selamanya)" style="padding:4px 9px;font-size:11.5px;">Selamanya</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="refQuotaInp">Batas Kuota Pemakaian (Orang)</label>
        <input type="number" min="1" id="refQuotaInp" class="form-input" value="${existing?.maxUses || 100}" />
      </div>
      <label class="auth-check-row" style="margin-bottom:14px;">
        <input type="checkbox" id="refActiveChk" ${existing ? (existing.isActive ? 'checked' : '') : 'checked'} />
        <span>Kode Aktif</span>
      </label>
      <button type="button" class="btn-primary" id="btnSaveRef" style="width:100%;">Simpan Kode Referral</button>
    `,
    onBind: (body, closeSub) => {
      const codeInp = body.querySelector('#refCodeInp');
      const planInp = body.querySelector('#refPlanInp');
      const daysInp = body.querySelector('#refDaysInp');

      body.querySelector('#btnGenCode')?.addEventListener('click', () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let rnd = '';
        for (let i = 0; i < 6; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
        codeInp.value = `WIN-${rnd}`;
      });

      body.querySelectorAll('[data-set-days]').forEach(btn => {
        btn.onclick = () => {
          daysInp.value = btn.getAttribute('data-set-days');
          if (!isEdit) planInp.value = btn.getAttribute('data-set-plan');
        };
      });

      body.querySelector('#btnSaveRef').onclick = async () => {
        try {
          await supabaseRpc('wm_admin_upsert_referral', {
            p_token: auth.getToken(),
            p_code: codeInp.value,
            p_plan_name: planInp.value,
            p_duration_days: Number(daysInp.value) || 30,
            p_max_uses: Number(body.querySelector('#refQuotaInp').value) || 100,
            p_is_active: body.querySelector('#refActiveChk').checked
          });
          closeSub();
          ctx.showToast('Kode referral tersimpan ✓');
          fetchAdminDashboard(container, ctx, true);
        } catch (err) {
          ctx.showToast(err.message);
        }
      };
    }
  });
}

async function exportAdminUsersExcel(users, codes) {
  const ExcelJS = window.ExcelJS;
  if (!ExcelJS) throw new Error('Library ExcelJS belum termuat.');

  const wb = new ExcelJS.Workbook();
  const PINK = 'FFEC558F';

  // Sheet 1: Daftar Pelanggan
  const wsU = wb.addWorksheet('Daftar Pelanggan');
  wsU.columns = [
    { width: 6 }, { width: 22 }, { width: 18 }, { width: 12 },
    { width: 24 }, { width: 16 }, { width: 14 }, { width: 14 }, { width: 14 }
  ];
  wsU.mergeCells('A1:I1');
  wsU.getCell('A1').value = `DATA PELANGGAN WIN-MONEY (${todayISO()})`;
  wsU.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
  wsU.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
  wsU.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
  wsU.getRow(1).height = 28;

  const hU = wsU.getRow(3);
  hU.values = ['No', 'Nama', 'Username', 'Role', 'Paket', 'Kode Referral', 'Aktif s/d', 'Status', 'Transaksi'];
  hU.height = 22;
  for (let c = 1; c <= 9; c++) {
    hU.getCell(c).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hU.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
  }

  users.forEach((u, idx) => {
    const r = wsU.getRow(4 + idx);
    const status = !u.isActive ? 'Nonaktif' : u.isExpired ? 'Habis Masa' : 'Aktif';
    r.values = [idx + 1, u.displayName, u.username, u.role, u.subscriptionPlan, u.subscriptionCode, u.expiresAt, status, u.txCount];
  });

  // Sheet 2: Kode Referral
  const wsC = wb.addWorksheet('Kode Referral');
  wsC.columns = [
    { width: 18 }, { width: 26 }, { width: 16 }, { width: 12 }, { width: 12 }, { width: 12 }
  ];
  const hC = wsC.getRow(1);
  hC.values = ['Kode', 'Nama Paket', 'Masa Aktif (Hari)', 'Terpakai', 'Kuota', 'Status'];
  hC.height = 22;
  for (let c = 1; c <= 6; c++) {
    hC.getCell(c).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hC.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } };
  }
  codes.forEach((c, idx) => {
    wsC.getRow(2 + idx).values = [c.code, c.planName, c.durationDays, c.usedCount, c.maxUses, c.isActive ? 'Aktif' : 'Nonaktif'];
  });

  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `win-money-pelanggan-${todayISO()}.xlsx`
  );
}

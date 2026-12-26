/**
 * win-money — All Four Main Views + Sub-Modals + Profile/Security & Export Controls
 * 1. Buku kas (Ledger + Calendar + Search + Recurring)
 * 2. Dompet (Wallet + Net Worth + Account Groups + Current Balance Edit)
 * 3. Analisis (Rotatable Donut Chart + Breakdown + Budget Master)
 * 4. Lainnya (Profile & Security + Themes + Categories + Members + Dream Savings + Excel/PDF/JSON)
 */

import { icon, PICKABLE_CATEGORY_ICONS } from './icons.js';
import {
  store,
  CURRENCIES,
  THEMES,
  ACCOUNT_GROUPS,
  formatMoney,
  formatShortMoney,
  formatMonthLabel,
  formatDateHeader,
  formatDateLongID,
  todayISO,
  escapeHTML,
  fromBaseIDR,
  toBaseIDR
} from './store.js';
import { auth } from './auth.js';
import { renderSparklineSVG, mountRotatableDonut } from './charts.js';
import { exportToExcelXLSX, exportToPDF } from './exporter.js';

export const uiState = {
  searchQuery: '',
  ledgerTypeFilter: 'all',
  selectedCalDate: null,
  collapsedDays: new Set(),
  analysisMode: 'expense',
  analysisGroupBy: 'category',
  analysisAccountFilter: 'all',
  analysisMemberFilter: 'all',
  selectedSliceId: null
};

export function resetUiState() {
  uiState.searchQuery = '';
  uiState.ledgerTypeFilter = 'all';
  uiState.selectedCalDate = null;
  uiState.collapsedDays.clear();
  uiState.analysisMode = 'expense';
  uiState.analysisGroupBy = 'category';
  uiState.analysisAccountFilter = 'all';
  uiState.analysisMemberFilter = 'all';
  uiState.selectedSliceId = null;
}

/* ============================================================================
   1. BUKU KAS (LEDGER VIEW)
   ============================================================================ */
export function renderLedgerView(container, ctx) {
  const { settings, books } = store.state;
  const activeBook = store.getActiveBook();
  const monthTx = store.getMonthTransactions();
  const summary = store.getMonthSummaryIDR();

  let filteredTx = monthTx;
  if (uiState.ledgerTypeFilter !== 'all') {
    filteredTx = filteredTx.filter(t => t.type === uiState.ledgerTypeFilter);
  }
  if (uiState.selectedCalDate) {
    filteredTx = filteredTx.filter(t => t.date === uiState.selectedCalDate);
  }
  if (uiState.searchQuery.trim()) {
    const q = uiState.searchQuery.trim().toLowerCase();
    filteredTx = filteredTx.filter(t => {
      const cat = store.getCategoryById(t.categoryId)?.name.toLowerCase() || '';
      const acc = store.getAccountById(t.accountId)?.name.toLowerCase() || '';
      const mem = store.getMemberById(t.memberId)?.name.toLowerCase() || '';
      const note = (t.note || '').toLowerCase();
      return cat.includes(q) || acc.includes(q) || mem.includes(q) || note.includes(q) || String(t.amount).includes(q);
    });
  }

  const dayMap = new Map();
  for (const tx of filteredTx) {
    if (!dayMap.has(tx.date)) dayMap.set(tx.date, []);
    dayMap.get(tx.date).push(tx);
  }
  const dayEntries = Array.from(dayMap.entries());

  const hasFilter = uiState.searchQuery.trim() || uiState.ledgerTypeFilter !== 'all' || uiState.selectedCalDate;
  const sparkSVG = renderSparklineSVG(monthTx, settings.selectedMonth);
  const balClass = summary.balance >= 0 ? 'positive' : 'negative';

  container.innerHTML = `
    <header class="hero-header">
      <div class="hero-inner">
        <div class="hero-topbar">
          <div class="hero-topbar-left">
            <button type="button" class="hero-icon-btn" data-action="open-search" title="Cari Transaksi" aria-label="Cari">
              ${icon('ui-search')}
            </button>
          </div>
          <div class="hero-topbar-right">
            <button type="button" class="hero-icon-btn" data-action="toggle-collapse-all" title="Ciutkan / Bentangkan Semua Hari" aria-label="Ciutkan semua">
              ${icon('ui-collapse')}
            </button>
            <button type="button" class="hero-pill-btn" data-action="toggle-compact" title="Ganti Tampilan Detail / Ringkas">
              ${icon('basket-detail')}
              <span>${settings.compactMode ? 'Ringkas' : 'Detail'}</span>
            </button>
            <button type="button" class="hero-icon-btn desktop-hide-when-side-cal" data-action="open-calendar" title="Tampilan Kalender" aria-label="Kalender">
              ${icon('ui-calendar')}
            </button>
          </div>
        </div>

        <h1 class="hero-title">${escapeHTML(activeBook.name)}</h1>

        <div class="books-strip">
          ${books.map(b => `
            <button type="button" class="book-chip ${b.id === activeBook.id ? 'active' : ''}" data-action="select-book" data-book-id="${escapeHTML(b.id)}">
              <span class="book-chip-icon">${icon(b.icon || 'nav-ledger')}</span>
              <span class="book-chip-name">${escapeHTML(b.name)}</span>
            </button>
          `).join('')}
          <button type="button" class="book-chip" data-action="add-book">
            <span class="book-chip-icon">${icon('plus-book')}</span>
            <span class="book-chip-name">Baru</span>
          </button>
        </div>
      </div>
    </header>

    <section class="sheet-body ${settings.compactMode ? 'compact-mode' : ''}">
      <div class="sheet-inner ledger-desktop-grid">
        <div>
          <div class="summary-card">
            <div class="summary-card-top">
              <div class="summary-top-left">
                <div class="summary-book-badge">${icon(activeBook.icon || 'nav-ledger')}</div>
                <div class="month-nav">
                  <button type="button" class="month-nav-btn" data-action="prev-month" aria-label="Bulan sebelumnya">‹</button>
                  <button type="button" class="month-nav-label" data-action="pick-month" title="Pilih Bulan">
                    <span>${formatMonthLabel(settings.selectedMonth)}</span>
                    <span class="month-caret">▼</span>
                  </button>
                  <button type="button" class="month-nav-btn" data-action="next-month" aria-label="Bulan berikutnya">›</button>
                </div>
              </div>
              <div class="summary-top-actions">
                <button type="button" class="summary-cute-btn" data-action="open-recurring" title="Tagihan & Transaksi Berulang">
                  ${icon('mailbox')}
                </button>
                <button type="button" class="summary-cute-btn" data-action="toggle-privacy" title="${settings.hideBalances ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}">
                  ${icon('eye-check')}
                </button>
              </div>
            </div>

            <div class="summary-balance-row">
              <div>
                <div class="balance-sub-caption">Sisa Bulan Ini</div>
                <button type="button" class="balance-main-wrap" data-action="goto-analysis" title="Lihat Analisis Lengkap">
                  <span class="balance-big ${balClass}">${formatMoney(summary.balance)}</span>
                  <span class="balance-chevron">›</span>
                </button>
              </div>
              <div class="sparkline-box" title="Tren pengeluaran harian bulan ini">
                ${sparkSVG}
              </div>
            </div>

            <div class="summary-io-row">
              <button type="button" class="summary-io-item" data-action="filter-type" data-type="expense">
                <span class="io-label">Keluar</span>
                <span class="io-val expense">${formatMoney(summary.expense)}</span>
                <span class="io-arrow">›</span>
              </button>
              <button type="button" class="summary-io-item" data-action="filter-type" data-type="income">
                <span class="io-label">Masuk</span>
                <span class="io-val income">${formatMoney(summary.income)}</span>
                <span class="io-arrow">›</span>
              </button>
            </div>
          </div>

          ${hasFilter ? `
            <div class="filter-banner">
              <span>
                Filter:
                ${uiState.ledgerTypeFilter !== 'all' ? (uiState.ledgerTypeFilter === 'expense' ? 'Pengeluaran' : 'Pemasukan') : ''}
                ${uiState.selectedCalDate ? `Tanggal ${formatDateHeader(uiState.selectedCalDate)}` : ''}
                ${uiState.searchQuery ? `"${escapeHTML(uiState.searchQuery)}"` : ''}
                (${filteredTx.length})
              </span>
              <div style="display:flex;gap:6px;">
                ${uiState.selectedCalDate ? `<button type="button" class="filter-clear-btn" data-action="add-on-selected-date">+ Catat</button>` : ''}
                <button type="button" class="filter-clear-btn" data-action="clear-filters">Reset</button>
              </div>
            </div>
          ` : ''}

          ${dayEntries.length === 0 ? `
            <div class="empty-state">
              <div class="empty-state-icon">${icon('nav-ledger')}</div>
              <h3>Belum ada catatan</h3>
              <p>Yuk catat pemasukan atau pengeluaran pertamamu.</p>
              <button type="button" class="btn-primary" data-action="quick-add">+ Catat Transaksi</button>
            </div>
          ` : `
            <div class="tx-day-list">
              ${dayEntries.map(([date, list]) => {
                const dayExp = list.filter(x => x.type === 'expense').reduce((s, x) => s + store.getTxAmountIDR(x), 0);
                const dayInc = list.filter(x => x.type === 'income').reduce((s, x) => s + store.getTxAmountIDR(x), 0);
                const isCollapsed = uiState.collapsedDays.has(date);
                return `
                  <article class="tx-day-card ${isCollapsed ? 'collapsed' : ''}">
                    <button type="button" class="tx-day-header" data-action="toggle-day" data-date="${date}">
                      <span class="tx-day-left">
                        <span class="tx-day-triangle">▼</span>
                        <span>${formatDateHeader(date)}</span>
                      </span>
                      <span class="tx-day-totals">
                        ${dayInc > 0 ? `<span>Masuk: ${formatMoney(dayInc)}</span>` : ''}
                        ${dayExp > 0 ? `<span>Keluar: ${formatMoney(dayExp)}</span>` : ''}
                      </span>
                    </button>
                    <div class="tx-day-items">
                      ${list.map(tx => renderTxRowHTML(tx)).join('')}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <aside class="desktop-side-calendar">
          ${renderInlineCalendarCardHTML(settings.selectedMonth, monthTx)}
        </aside>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const act = el.getAttribute('data-action');
      if (act === 'prev-month') {
        uiState.selectedCalDate = null;
        store.shiftMonth(-1);
      } else if (act === 'next-month') {
        uiState.selectedCalDate = null;
        store.shiftMonth(1);
      } else if (act === 'pick-month') {
        openMonthPickerModal(ctx);
      } else if (act === 'select-book') {
        store.updateSettings({ activeBookId: el.getAttribute('data-book-id') });
      } else if (act === 'add-book') {
        openAddBookModal(ctx);
      } else if (act === 'toggle-compact') {
        store.updateSettings({ compactMode: !store.state.settings.compactMode });
      } else if (act === 'toggle-privacy') {
        store.updateSettings({ hideBalances: !store.state.settings.hideBalances });
      } else if (act === 'toggle-collapse-all') {
        if (uiState.collapsedDays.size > 0) uiState.collapsedDays.clear();
        else dayEntries.forEach(([d]) => uiState.collapsedDays.add(d));
        ctx.render();
      } else if (act === 'toggle-day') {
        const d = el.getAttribute('data-date');
        if (uiState.collapsedDays.has(d)) uiState.collapsedDays.delete(d);
        else uiState.collapsedDays.add(d);
        ctx.render();
      } else if (act === 'filter-type') {
        const t = el.getAttribute('data-type');
        uiState.ledgerTypeFilter = uiState.ledgerTypeFilter === t ? 'all' : t;
        ctx.render();
      } else if (act === 'clear-filters') {
        uiState.searchQuery = '';
        uiState.ledgerTypeFilter = 'all';
        uiState.selectedCalDate = null;
        ctx.render();
      } else if (act === 'add-on-selected-date') {
        ctx.openTxModal({ date: uiState.selectedCalDate || todayISO() });
      } else if (act === 'open-search') {
        openSearchModal(ctx);
      } else if (act === 'open-calendar') {
        openCalendarModal(ctx);
      } else if (act === 'open-recurring') {
        openRecurringModal(ctx);
      } else if (act === 'goto-analysis') {
        store.updateSettings({ activeTab: 'analysis' });
      } else if (act === 'quick-add') {
        ctx.openTxModal();
      } else if (act === 'edit-tx') {
        const txId = el.getAttribute('data-tx-id');
        const tx = store.state.transactions.find(t => t.id === txId);
        if (tx) ctx.openTxModal({ tx });
      } else if (act === 'cal-pick-day') {
        const d = el.getAttribute('data-date');
        uiState.selectedCalDate = uiState.selectedCalDate === d ? null : d;
        ctx.render();
      }
    });
  });
}

function renderTxRowHTML(tx) {
  const acc = store.getAccountById(tx.accountId);
  const toAcc = tx.toAccountId ? store.getAccountById(tx.toAccountId) : null;
  const cat = store.getCategoryById(tx.categoryId);
  const mem = store.getMemberById(tx.memberId);

  const iconName = tx.type === 'transfer' ? 'transfer-card' : (cat?.icon || 'other');
  const title = tx.type === 'transfer'
    ? `Transfer → ${toAcc?.name || 'Dompet'}`
    : (cat?.name || 'Lainnya');

  const showMemberBadge = mem && mem.name !== acc?.name;
  const subtitle = tx.note || '';

  const idr = store.getTxAmountIDR(tx);
  const amtText = tx.type === 'transfer'
    ? formatMoney(idr)
    : formatMoney(idr, { type: tx.type });

  return `
    <button type="button" class="tx-row" data-action="edit-tx" data-tx-id="${escapeHTML(tx.id)}">
      <div class="tx-row-left">
        <div class="tx-icon-box">${icon(iconName)}</div>
        <div class="tx-meta">
          <div class="tx-cat-name">
            <span>${escapeHTML(title)}</span>
            ${showMemberBadge ? `<span class="tx-member-pill">${escapeHTML(mem.name)}</span>` : ''}
          </div>
          ${subtitle ? `<div class="tx-sub">${escapeHTML(subtitle)}</div>` : ''}
        </div>
      </div>
      <div class="tx-row-right">
        <div class="tx-amount ${tx.type}">${amtText}</div>
        <div class="tx-account-tag">${escapeHTML(acc?.name || '')}</div>
      </div>
    </button>
  `;
}

function renderInlineCalendarCardHTML(monthStr, monthTx) {
  const [y, m] = monthStr.split('-').map(Number);
  const firstDow = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const today = todayISO();

  const dailyTotals = {};
  for (const t of monthTx) {
    if (!dailyTotals[t.date]) dailyTotals[t.date] = { exp: 0, inc: 0 };
    const idr = store.getTxAmountIDR(t);
    if (t.type === 'expense') dailyTotals[t.date].exp += idr;
    if (t.type === 'income') dailyTotals[t.date].inc += idr;
  }

  let cells = '';
  for (let i = 0; i < firstDow; i++) {
    cells += `<div class="cal-cell empty"></div>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${monthStr}-${String(d).padStart(2, '0')}`;
    const info = dailyTotals[iso];
    const isSel = uiState.selectedCalDate === iso;
    const isToday = iso === today;
    cells += `
      <button type="button" class="cal-cell ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-action="cal-pick-day" data-date="${iso}">
        <span class="cal-day-num">${d}</span>
        ${info?.inc ? `<span class="cal-day-inc">+${formatShortMoney(info.inc)}</span>` : ''}
        ${info?.exp ? `<span class="cal-day-exp">-${formatShortMoney(info.exp)}</span>` : ''}
      </button>
    `;
  }

  return `
    <div class="more-card">
      <div class="more-card-title">
        <span>Kalender ${formatMonthLabel(monthStr)}</span>
        ${uiState.selectedCalDate ? `<button type="button" class="btn-soft" data-action="clear-filters" style="padding:4px 10px;font-size:11.5px;">Semua Hari</button>` : ''}
      </div>
      <div class="calendar-grid">
        ${['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(d => `<div class="cal-dow">${d}</div>`).join('')}
        ${cells}
      </div>
    </div>
  `;
}

/* ============================================================================
   2. DOMPET (WALLET VIEW)
   ============================================================================ */
export function renderWalletView(container, ctx) {
  const { settings, accounts } = store.state;
  const totals = store.getWalletTotalsIDR();

  const groupsToRender = ACCOUNT_GROUPS.map(g => {
    const list = accounts.filter(a => a.group === g.id);
    if (settings.walletSort === 'balance') {
      list.sort((a, b) => toBaseIDR(store.getAccountBalance(b.id), b.currency) - toBaseIDR(store.getAccountBalance(a.id), a.currency));
    } else if (settings.walletSort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    const groupSumIDR = list.reduce((sum, a) => sum + toBaseIDR(store.getAccountBalance(a.id), a.currency), 0);
    return { ...g, list, groupSumIDR };
  }).filter(g => g.list.length > 0);

  container.innerHTML = `
    <header class="hero-header">
      <div class="hero-inner">
        <div class="hero-topbar">
          <div class="hero-topbar-left">
            <button type="button" class="hero-icon-btn mobile-only-el" data-action="switch-book-modal" title="Pilih Buku Kas">
              ${icon('ui-book')}
            </button>
          </div>
          <div class="hero-topbar-right">
            <button type="button" class="hero-icon-btn mobile-only-el" data-action="toggle-privacy" title="${settings.hideBalances ? 'Tampilkan Saldo' : 'Sembunyikan Saldo'}">
              ${settings.hideBalances ? icon('ui-eye-off') : icon('ui-eye')}
            </button>
            <button type="button" class="hero-icon-btn" data-action="pick-currency" title="Mata Uang (${settings.currency})">
              ${icon('ui-currency')}
            </button>
            <button type="button" class="hero-icon-btn" data-action="cycle-sort" title="Urutkan Dompet">
              ${icon('ui-sort')}
            </button>
          </div>
        </div>

        <h1 class="hero-title">Dompet</h1>

        <div class="wallet-stats">
          <div class="wallet-net-label">Total Saldo</div>
          <div class="wallet-net-value">${formatMoney(totals.netWorth)}</div>

          <div class="wallet-sub-grid">
            <div>
              <div class="wallet-sub-label">Total Aset</div>
              <div class="wallet-sub-value">${formatMoney(totals.assets)}</div>
            </div>
            <div>
              <div class="wallet-sub-label">Hutang</div>
              <div class="wallet-sub-value">${formatMoney(totals.debt)}</div>
            </div>
          </div>
        </div>
      </div>
    </header>

    <section class="sheet-body">
      <div class="sheet-inner">
        <div class="wallet-actions-bar">
          <button type="button" class="btn-primary" data-action="add-account">+ Tambah Dompet</button>
          <button type="button" class="btn-soft" data-action="quick-transfer">⇄ Transfer Antar Dompet</button>
        </div>

        <div class="wallet-groups-grid">
          ${groupsToRender.map(g => `
            <div class="wallet-group-card">
              <div class="wallet-group-header">
                <span class="wallet-group-title">${escapeHTML(g.label)}</span>
                <span>${g.isDebt ? 'Hutang' : 'Total'}: ${formatMoney(g.groupSumIDR)}</span>
              </div>
              <div>
                ${g.list.map(acc => {
                  const bal = store.getAccountBalance(acc.id);
                  return `
                    <button type="button" class="wallet-acc-row" data-action="edit-account" data-acc-id="${escapeHTML(acc.id)}">
                      <div class="wallet-acc-left">
                        <div class="wallet-acc-icon">${icon(acc.icon || g.icon)}</div>
                        <div>
                          <div class="wallet-acc-name">${escapeHTML(acc.name)}</div>
                          <span class="wallet-edit-badge">✏️ ${bal === 0 ? 'Isi Saldo' : 'Ubah Saldo'}</span>
                        </div>
                      </div>
                      <div class="wallet-acc-right">
                        <div class="wallet-acc-balance ${g.isDebt || bal < 0 ? 'debt' : ''}">
                          ${formatMoney(bal, { currency: acc.currency, fromIDR: false })}
                        </div>
                        <div class="wallet-acc-curr">${escapeHTML(acc.currency)}</div>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const act = el.getAttribute('data-action');
      if (act === 'toggle-privacy') {
        store.updateSettings({ hideBalances: !store.state.settings.hideBalances });
      } else if (act === 'pick-currency') {
        openCurrencyModal(ctx);
      } else if (act === 'cycle-sort') {
        const order = ['group', 'balance', 'name'];
        const next = order[(order.indexOf(store.state.settings.walletSort) + 1) % order.length];
        store.updateSettings({ walletSort: next });
        ctx.showToast(`Urutan akun: ${next === 'group' ? 'Default' : next === 'balance' ? 'Saldo Tertinggi' : 'Nama A-Z'}`);
      } else if (act === 'switch-book-modal') {
        openBookSwitcherModal(ctx);
      } else if (act === 'add-account') {
        openAccountFormModal(ctx, null);
      } else if (act === 'edit-account') {
        const acc = store.getAccountById(el.getAttribute('data-acc-id'));
        if (acc) openAccountFormModal(ctx, acc);
      } else if (act === 'quick-transfer') {
        ctx.openTxModal({ type: 'transfer' });
      }
    });
  });
}

/* ============================================================================
   3. ANALISIS (ANALYSIS & BUDGET VIEW)
   ============================================================================ */
export function renderAnalysisView(container, ctx) {
  const { settings } = store.state;
  const monthTx = store.getMonthTransactions();

  const filtered = monthTx.filter(t => {
    if (uiState.analysisAccountFilter !== 'all' && t.accountId !== uiState.analysisAccountFilter) return false;
    if (uiState.analysisMemberFilter !== 'all' && t.memberId !== uiState.analysisMemberFilter) return false;
    return true;
  });

  const isBudget = uiState.analysisMode === 'budget';
  const targetType = uiState.analysisMode === 'income' ? 'income' : 'expense';
  const typeTx = filtered.filter(t => t.type === targetType);
  const totalIDR = typeTx.reduce((s, t) => s + store.getTxAmountIDR(t), 0);

  const palette = ['#5CA4E6', '#F5856B', '#E4B84A', '#B07CE6', '#39C2A7', '#5CBCE2', '#F26B8A', '#69C779', '#F59B4B', '#7B8CDE', '#EA75A9', '#C49A6C'];
  const aggMap = new Map();

  for (const t of typeTx) {
    let key, name, ic, color;
    if (uiState.analysisGroupBy === 'category') {
      const cat = store.getCategoryById(t.categoryId);
      key = cat?.id || 'other';
      name = cat?.name || 'Lainnya';
      ic = cat?.icon || 'other';
      color = cat?.color || palette[aggMap.size % palette.length];
    } else if (uiState.analysisGroupBy === 'account') {
      const acc = store.getAccountById(t.accountId);
      key = acc?.id || 'acc';
      name = acc?.name || 'Akun';
      ic = acc?.icon || 'wallet-cash';
      color = palette[aggMap.size % palette.length];
    } else {
      const mem = store.getMemberById(t.memberId);
      key = mem?.id || 'none';
      name = mem ? `${mem.emoji} ${mem.name}` : 'Tanpa Anggota';
      ic = 'emoji-member';
      color = palette[aggMap.size % palette.length];
    }

    if (!aggMap.has(key)) {
      aggMap.set(key, { id: key, name, icon: ic, color, amount: 0, count: 0, items: [] });
    }
    const entry = aggMap.get(key);
    entry.amount += store.getTxAmountIDR(t);
    entry.count += 1;
    entry.items.push(t);
  }

  const slices = Array.from(aggMap.values()).sort((a, b) => b.amount - a.amount);

  container.innerHTML = `
    <header class="hero-header compact-hero">
      <div class="hero-inner">
        <div class="analysis-header-row">
          <button type="button" class="hero-icon-btn mobile-only-el" data-action="switch-book-modal" title="Pilih Buku Kas">
            ${icon('ui-book')}
          </button>

          <div class="analysis-title-month">
            <span>Analisis</span>
            <div class="analysis-month-controls">
              <button type="button" data-action="prev-month" aria-label="Bulan sebelumnya">‹</button>
              <button type="button" data-action="pick-month" style="width:auto;padding:0 6px;font-weight:800;">
                ${formatMonthLabel(settings.selectedMonth)} ▾
              </button>
              <button type="button" data-action="next-month" aria-label="Bulan berikutnya">›</button>
            </div>
          </div>

          <div style="width:36px;"></div>
        </div>

        <div class="analysis-main-tabs">
          <div class="analysis-pill-tabs">
            <button type="button" class="analysis-tab-btn ${uiState.analysisMode === 'expense' ? 'active' : ''}" data-action="set-amode" data-mode="expense">Pengeluaran</button>
            <button type="button" class="analysis-tab-btn ${uiState.analysisMode === 'income' ? 'active' : ''}" data-action="set-amode" data-mode="income">Penghasilan</button>
            <button type="button" class="analysis-tab-btn ${uiState.analysisMode === 'budget' ? 'active' : ''}" data-action="set-amode" data-mode="budget">Anggaran</button>
          </div>
          <button type="button" class="hero-icon-btn" data-action="open-analysis-filter" title="Filter Dompet / Anggota">
            ${icon('ui-filter')}
          </button>
        </div>
      </div>
    </header>

    <section class="sheet-body" style="margin-top:0;border-radius:0;padding-top:18px;">
      <div class="sheet-inner">
        ${(uiState.analysisAccountFilter !== 'all' || uiState.analysisMemberFilter !== 'all') ? `
          <div class="filter-banner">
            <span>Filter aktif</span>
            <button type="button" class="filter-clear-btn" data-action="clear-analysis-filter">Reset</button>
          </div>
        ` : ''}

        ${isBudget ? renderBudgetSectionHTML(monthTx) : `
          <div class="sub-pill-wrap">
            <div class="sub-pill-switch">
              <button type="button" class="sub-pill-btn ${uiState.analysisGroupBy === 'category' ? 'active' : ''}" data-action="set-agroup" data-group="category">Kategori</button>
              <button type="button" class="sub-pill-btn ${uiState.analysisGroupBy === 'account' ? 'active' : ''}" data-action="set-agroup" data-group="account">Dompet</button>
              <button type="button" class="sub-pill-btn ${uiState.analysisGroupBy === 'member' ? 'active' : ''}" data-action="set-agroup" data-group="member">Anggota</button>
            </div>
          </div>

          <div class="analysis-grid">
            <div class="donut-card">
              <div class="donut-stage" id="donutStage"></div>
              ${slices.length > 0 ? `<div class="donut-hint">↻ Seret diagram untuk memutar</div>` : ''}
            </div>

            <div class="breakdown-card">
              ${slices.length === 0 ? `
                <div style="padding:36px 16px;text-align:center;color:var(--text-sub);font-weight:600;">
                  Belum ada data ${targetType === 'expense' ? 'pengeluaran' : 'penghasilan'} pada ${formatMonthLabel(settings.selectedMonth)}.
                </div>
              ` : slices.map(s => {
                const pct = totalIDR > 0 ? Math.round((s.amount / totalIDR) * 100) : 0;
                const isHl = uiState.selectedSliceId === s.id;
                return `
                  <button type="button" class="breakdown-row ${isHl ? 'highlighted' : ''}" data-action="drill-slice" data-slice-id="${escapeHTML(s.id)}">
                    <span class="breakdown-dot" style="background:${s.color};"></span>
                    <span class="breakdown-icon">${icon(s.icon)}</span>
                    <div style="min-width:0;">
                      <div class="breakdown-name">${escapeHTML(s.name)}</div>
                      <div class="breakdown-bar-track">
                        <div class="breakdown-bar-fill" style="width:${Math.max(pct, 2)}%;background:${s.color};"></div>
                      </div>
                    </div>
                    <span class="breakdown-pct">${pct}%</span>
                    <span class="breakdown-amt">${formatMoney(s.amount)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `}
      </div>
    </section>
  `;

  if (!isBudget) {
    const stage = container.querySelector('#donutStage');
    mountRotatableDonut(stage, {
      items: slices,
      total: totalIDR,
      centerLabel: targetType === 'expense' ? 'Pengeluaran' : 'Penghasilan',
      centerColor: targetType === 'expense' ? '#E55353' : '#45A849',
      hideBalances: settings.hideBalances,
      currency: settings.currency,
      selectedId: uiState.selectedSliceId,
      onSelect: (id) => {
        uiState.selectedSliceId = uiState.selectedSliceId === id ? null : id;
        ctx.render();
      }
    });
  }

  container.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const act = el.getAttribute('data-action');
      if (act === 'prev-month') store.shiftMonth(-1);
      else if (act === 'next-month') store.shiftMonth(1);
      else if (act === 'pick-month') openMonthPickerModal(ctx);
      else if (act === 'switch-book-modal') openBookSwitcherModal(ctx);
      else if (act === 'set-amode') {
        uiState.analysisMode = el.getAttribute('data-mode');
        uiState.selectedSliceId = null;
        ctx.render();
      } else if (act === 'set-agroup') {
        uiState.analysisGroupBy = el.getAttribute('data-group');
        uiState.selectedSliceId = null;
        ctx.render();
      } else if (act === 'open-analysis-filter') {
        openAnalysisFilterModal(ctx);
      } else if (act === 'clear-analysis-filter') {
        uiState.analysisAccountFilter = 'all';
        uiState.analysisMemberFilter = 'all';
        ctx.render();
      } else if (act === 'drill-slice') {
        const sid = el.getAttribute('data-slice-id');
        const slice = slices.find(s => s.id === sid);
        if (slice) openSliceDetailModal(ctx, slice);
      } else if (act === 'edit-monthly-budget') {
        openMonthlyBudgetModal(ctx);
      } else if (act === 'edit-cat-budget') {
        openCatBudgetModal(ctx, el.getAttribute('data-cat-id'));
      }
    });
  });
}

function renderBudgetSectionHTML(monthTx) {
  const { budgets } = store.state;
  const spentTotal = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + store.getTxAmountIDR(t), 0);
  const limit = Number(budgets.monthlyLimit) || 0;
  const pct = limit > 0 ? Math.min(Math.round((spentTotal / limit) * 100), 100) : 0;
  const rawPct = limit > 0 ? Math.round((spentTotal / limit) * 100) : 0;
  const remaining = limit - spentTotal;
  const fillClass = rawPct >= 100 ? 'over' : rawPct >= 80 ? 'warn' : '';

  const expCats = store.getCategoriesByType('expense');

  return `
    <div class="budget-hero-card">
      ${limit <= 0 ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:15px;font-weight:800;color:var(--text-main);">Anggaran Bulanan Belum Diatur</div>
            <div style="font-size:13px;color:var(--text-sub);margin-top:2px;">Total keluar bulan ini: ${formatMoney(spentTotal)}</div>
          </div>
          <button type="button" class="btn-primary" data-action="edit-monthly-budget">+ Atur Anggaran</button>
        </div>
      ` : `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <div style="font-size:13px;font-weight:700;color:var(--text-sub);">Anggaran Bulanan</div>
            <div class="num" style="font-size:24px;font-weight:900;color:${remaining < 0 ? 'var(--expense)' : 'var(--text-main)'};">
              ${remaining >= 0 ? `Sisa ${formatMoney(remaining)}` : `Lebih ${formatMoney(Math.abs(remaining))}`}
            </div>
          </div>
          <button type="button" class="btn-soft" data-action="edit-monthly-budget">Ubah</button>
        </div>

        <div class="budget-progress-bar">
          <div class="budget-progress-fill ${fillClass}" style="width:${pct}%;"></div>
        </div>

        <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--text-sub);font-weight:700;">
          <span>Terpakai: ${formatMoney(spentTotal)} (${rawPct}%)</span>
          <span>Batas: ${formatMoney(limit)}</span>
        </div>
      `}
    </div>

    <div style="font-family:var(--font-display);font-weight:800;font-size:16px;margin:0 0 12px 4px;">Anggaran per Kategori</div>
    <div class="budget-cat-list">
      ${expCats.map(cat => {
        const catSpent = monthTx
          .filter(t => t.type === 'expense' && t.categoryId === cat.id)
          .reduce((s, t) => s + store.getTxAmountIDR(t), 0);
        const catLimit = Number(budgets.byCategory[cat.id]) || 0;
        const cPct = catLimit > 0 ? Math.min(Math.round((catSpent / catLimit) * 100), 100) : 0;
        const cRaw = catLimit > 0 ? Math.round((catSpent / catLimit) * 100) : 0;
        const cls = cRaw >= 100 ? 'over' : cRaw >= 80 ? 'warn' : '';
        return `
          <div class="budget-cat-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="tx-icon-box" style="width:40px;height:40px;border-radius:12px;">${icon(cat.icon)}</span>
                <div>
                  <div style="font-weight:800;font-size:14.5px;">${escapeHTML(cat.name)}</div>
                  <div style="font-size:12px;color:var(--text-sub);">
                    Terpakai ${formatMoney(catSpent)} ${catLimit > 0 ? `/ ${formatMoney(catLimit)}` : ''}
                  </div>
                </div>
              </div>
              <button type="button" class="btn-soft" data-action="edit-cat-budget" data-cat-id="${escapeHTML(cat.id)}" style="padding:6px 12px;font-size:12px;">
                ${catLimit > 0 ? 'Ubah' : 'Atur'}
              </button>
            </div>
            ${catLimit > 0 ? `
              <div class="budget-progress-bar" style="height:8px;margin:10px 0 4px;">
                <div class="budget-progress-fill ${cls}" style="width:${cPct}%;"></div>
              </div>
              <div style="font-size:11.5px;font-weight:700;color:${cRaw >= 100 ? 'var(--expense)' : 'var(--text-sub)'};text-align:right;">
                ${cRaw}% terpakai
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

/* ============================================================================
   4. LAINNYA (PROFILE, THEMES, CATEGORIES, MEMBERS, SAVINGS, EXCEL & PDF EXPORT)
   ============================================================================ */
export function renderMoreView(container, ctx) {
  const { settings, savingsGoals } = store.state;
  const user = ctx.getCurrentUser();
  const planName = user?.subscription?.plan || 'Aktif';

  container.innerHTML = `
    <header class="hero-header compact-hero">
      <div class="hero-inner" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div class="more-profile-banner">
          <img src="assets/icon.svg" alt="win-money" class="more-avatar" />
          <div>
            <h1 class="hero-title" style="margin-bottom:2px;">${escapeHTML(user?.displayName || 'Pengguna')}</h1>
            <div style="font-size:13px;opacity:0.95;font-weight:700;">
              ✨ ${escapeHTML(planName)}
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="hero-pill-btn" data-action="edit-profile">✏️ Edit Profil</button>
          <button type="button" class="hero-icon-btn mobile-only-el" data-action="logout" title="Keluar" style="width:auto;padding:0 12px;font-size:13px;font-weight:700;">🚪 Keluar</button>
        </div>
      </div>
    </header>

    <section class="sheet-body" style="margin-top:0;border-radius:0;padding-top:20px;">
      <div class="sheet-inner more-grid">
        <!-- Theme Switcher -->
        <div class="more-card">
          <h2 class="more-card-title">🎨 Tema Warna</h2>
          <div class="theme-swatches">
            ${THEMES.map(th => `
              <button type="button" class="theme-swatch ${settings.theme === th.id ? 'active' : ''}" data-action="set-theme" data-theme-id="${th.id}">
                <span class="swatch-dot" style="background:${th.color};"></span>
                <span>${escapeHTML(th.name)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Dream Savings -->
        <div class="more-card">
          <h2 class="more-card-title">
            <span>🐷 Tabungan Impian</span>
            <button type="button" class="btn-soft" data-action="add-goal" style="padding:5px 12px;font-size:12px;">+ Target</button>
          </h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${savingsGoals.length === 0 ? `<div style="color:var(--text-sub);font-size:13px;">Belum ada target tabungan.</div>` : savingsGoals.map(g => {
              const pct = g.target > 0 ? Math.min(Math.round((g.saved / g.target) * 100), 100) : 0;
              const achieved = g.saved >= g.target;
              return `
                <div style="padding:12px;border-radius:16px;background:var(--surface-muted);border:1px solid var(--border);">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="display:flex;align-items:center;gap:9px;">
                      <span style="width:32px;height:32px;display:flex;">${icon(g.icon || 'wallet-piggy')}</span>
                      <div>
                        <div style="font-weight:800;font-size:14px;">
                          ${escapeHTML(g.name)} ${achieved ? '<span style="color:var(--income);font-size:11.5px;">🎉 Tercapai!</span>' : ''}
                        </div>
                        <div style="font-size:12px;color:var(--text-sub);">${formatMoney(g.saved)} / ${formatMoney(g.target)} (${pct}%)</div>
                      </div>
                    </div>
                    <button type="button" class="btn-soft" data-action="topup-goal" data-goal-id="${escapeHTML(g.id)}" style="padding:5px 10px;font-size:12px;">+ Nabung</button>
                  </div>
                  <div class="budget-progress-bar" style="height:8px;margin:8px 0 0;">
                    <div class="budget-progress-fill" style="width:${pct}%;"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Management Menu -->
        <div class="more-card">
          <h2 class="more-card-title">⚙️ Pengaturan</h2>
          <div class="menu-list">
            <button type="button" class="menu-item-btn" data-action="edit-profile">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon('profile-user')}</span>
                <div class="menu-item-title">Profil, Password & Langganan</div>
              </div>
              <span style="color:var(--text-muted);font-weight:800;">›</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="manage-categories">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon('shopping')}</span>
                <div class="menu-item-title">Kategori</div>
              </div>
              <span style="color:var(--text-muted);font-weight:800;">›</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="manage-members">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon('members-group')}</span>
                <div class="menu-item-title">Anggota</div>
              </div>
              <span style="color:var(--text-muted);font-weight:800;">›</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="open-recurring">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon('ui-calendar')}</span>
                <div class="menu-item-title">Tagihan Rutin</div>
              </div>
              <span style="color:var(--text-muted);font-weight:800;">›</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="pick-currency">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon('salary')}</span>
                <div class="menu-item-title">Mata Uang (${settings.currency})</div>
              </div>
              <span style="color:var(--text-muted);font-weight:800;">›</span>
            </button>
          </div>
        </div>

        <!-- Reports & Backup -->
        <div class="more-card">
          <h2 class="more-card-title">📊 Laporan & Cadangan</h2>
          <div class="menu-list">
            <button type="button" class="menu-item-btn" data-action="open-export-excel">
              <div class="menu-item-left">
                <span class="menu-item-icon" style="background:#E6F7EE;">${icon('excel-sheet')}</span>
                <div class="menu-item-title">Download Excel (.xlsx)</div>
              </div>
              <span style="color:var(--income);font-weight:800;">↓</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="open-export-pdf">
              <div class="menu-item-left">
                <span class="menu-item-icon" style="background:#FDECEC;">${icon('pdf-doc')}</span>
                <div class="menu-item-title">Download PDF (.pdf)</div>
              </div>
              <span style="color:var(--expense);font-weight:800;">↓</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="export-json">
              <div class="menu-item-left">
                <span class="menu-item-icon" style="background:#EAF4FD;">${icon('cloud-save')}</span>
                <div class="menu-item-title">Simpan Cadangan Data</div>
              </div>
              <span style="color:var(--primary);font-weight:800;">↓</span>
            </button>

            <button type="button" class="menu-item-btn" data-action="import-json">
              <div class="menu-item-left">
                <span class="menu-item-icon" style="background:#F2ECFC;">${icon('cloud-restore')}</span>
                <div class="menu-item-title">Buka Cadangan Data</div>
              </div>
              <span style="color:var(--primary);font-weight:800;">↑</span>
            </button>

            <div style="display:flex;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
              <button type="button" class="btn-neutral" data-action="reset-demo" style="flex:1;font-size:12.5px;">Isi Data Contoh</button>
              <button type="button" class="btn-danger-solid" data-action="clear-all-tx" style="flex:1;font-size:12.5px;">Hapus Semua</button>
            </div>
          </div>
          <input type="file" id="jsonImportInput" accept=".json" style="display:none;" />
        </div>
      </div>
    </section>
  `;

  const fileInput = container.querySelector('#jsonImportInput');
  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      store.importJSON(text);
      ctx.showToast('Backup berhasil dipulihkan dengan aman ✓');
    } catch (err) {
      ctx.showToast(err.message || 'Gagal membaca file backup');
    } finally {
      e.target.value = '';
    }
  });

  container.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', () => {
      const act = el.getAttribute('data-action');
      if (act === 'set-theme') {
        store.updateSettings({ theme: el.getAttribute('data-theme-id') });
        ctx.showToast('Tema diperbarui ✨');
      } else if (act === 'edit-profile') {
        openProfileSecurityModal(ctx);
      } else if (act === 'logout') {
        ctx.logout();
      } else if (act === 'add-goal') {
        openAddGoalModal(ctx);
      } else if (act === 'topup-goal') {
        openTopUpGoalModal(ctx, el.getAttribute('data-goal-id'));
      } else if (act === 'manage-categories') {
        openManageCategoriesModal(ctx);
      } else if (act === 'manage-members') {
        openManageMembersModal(ctx);
      } else if (act === 'open-recurring') {
        openRecurringModal(ctx);
      } else if (act === 'pick-currency') {
        openCurrencyModal(ctx);
      } else if (act === 'open-export-excel') {
        openExportChoiceModal(ctx, 'excel');
      } else if (act === 'open-export-pdf') {
        openExportChoiceModal(ctx, 'pdf');
      } else if (act === 'export-json') {
        downloadFile(`win-money-backup-${todayISO()}.json`, store.exportJSON(), 'application/json');
        ctx.showToast('File backup JSON diunduh ✓');
      } else if (act === 'import-json') {
        fileInput?.click();
      } else if (act === 'reset-demo') {
        confirmActionModal(ctx, {
          title: 'Muat Ulang Data Contoh?',
          message: 'Transaksi dan pengaturan saat ini akan diganti dengan data contoh bawaan atas nama akunmu.',
          confirmLabel: 'Muat Data Contoh',
          onConfirm: () => {
            store.resetDemoData();
            ctx.showToast('Data contoh win-money dimuat ulang ✨');
          }
        });
      } else if (act === 'clear-all-tx') {
        confirmActionModal(ctx, {
          title: 'Kosongkan Semua Transaksi?',
          message: 'Seluruh catatan transaksi akan dihapus permanen. Pastikan kamu sudah membuat backup JSON terlebih dahulu.',
          confirmLabel: 'Ya, Kosongkan',
          danger: true,
          onConfirm: () => {
            store.clearTransactions();
            ctx.showToast('Semua catatan transaksi dikosongkan');
          }
        });
      }
    });
  });
}

/* ============================================================================
   SUB-MODALS
   ============================================================================ */
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function confirmActionModal(ctx, { title, message, confirmLabel, danger = false, onConfirm }) {
  ctx.openSubModal({
    title,
    html: `
      <p style="margin:0 0 18px;font-size:14px;color:var(--text-sub);">${escapeHTML(message)}</p>
      <div style="display:flex;gap:10px;">
        <button type="button" class="btn-neutral" id="cfmCancel" style="flex:1;">Batal</button>
        <button type="button" class="${danger ? 'btn-danger-solid' : 'btn-primary'}" id="cfmOk" style="flex:1;">${escapeHTML(confirmLabel)}</button>
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#cfmCancel').onclick = closeSub;
      body.querySelector('#cfmOk').onclick = () => {
        closeSub();
        onConfirm();
      };
    }
  });
}

function openExportChoiceModal(ctx, format) {
  const isExcel = format === 'excel';
  const monthLabel = formatMonthLabel(store.state.settings.selectedMonth);
  ctx.openSubModal({
    title: isExcel ? 'Download Laporan Excel (.xlsx)' : 'Download Laporan PDF (.pdf)',
    html: `
      <p style="margin:0 0 14px;font-size:13.5px;color:var(--text-sub);">
        Pilih data yang ingin diunduh dari <strong>${escapeHTML(store.getActiveBook().name)}</strong>:
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <button type="button" class="btn-primary" id="expMonthBtn" style="width:100%;">
          ${isExcel ? '📗' : '📕'} Bulan Dipilih (${monthLabel})
        </button>
        <button type="button" class="btn-soft" id="expAllBtn" style="width:100%;">
          📚 Semua Periode di Buku Kas Ini
        </button>
      </div>
    `,
    onBind: (body, closeSub) => {
      const runExport = async (scope) => {
        try {
          const user = ctx.getCurrentUser();
          if (isExcel) {
            await exportToExcelXLSX({ scope, user });
            ctx.showToast('Laporan Excel (.xlsx) berhasil diunduh ✓');
          } else {
            exportToPDF({ scope, user });
            ctx.showToast('Laporan PDF (.pdf) berhasil diunduh ✓');
          }
          closeSub();
        } catch (err) {
          ctx.showToast(err.message || 'Gagal mengekspor laporan');
        }
      };
      body.querySelector('#expMonthBtn').onclick = () => runExport('month');
      body.querySelector('#expAllBtn').onclick = () => runExport('all');
    }
  });
}

function openProfileSecurityModal(ctx) {
  const user = ctx.getCurrentUser();
  if (!user) return;
  const sub = user.subscription || { plan: 'Aktif', expiresAt: '-' };

  ctx.openSubModal({
    title: 'Profil, Password & Langganan',
    html: `
      <div style="padding:10px 14px;border-radius:14px;background:var(--primary-soft);margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;">
        <div>
          <div style="font-size:12px;color:var(--text-sub);font-weight:700;">Status Berlangganan</div>
          <div style="font-size:14.5px;font-weight:800;color:var(--primary-dark);">✨ ${escapeHTML(sub.plan)}</div>
        </div>
        <div style="font-size:11.5px;color:var(--text-sub);font-weight:700;">Aktif s/d ${escapeHTML(formatDateLongID(sub.expiresAt))}</div>
      </div>

      <div class="form-group">
        <label class="form-label" for="profDisplayName">Nama Kamu</label>
        <input type="text" id="profDisplayName" class="form-input" value="${escapeHTML(user.displayName)}" maxlength="40" />
      </div>
      <div class="form-group">
        <label class="form-label" for="profUsername">Username</label>
        <input type="text" id="profUsername" class="form-input" value="${escapeHTML(user.username)}" maxlength="40" />
      </div>
      <label class="auth-check-row" style="margin-bottom:12px;">
        <input type="checkbox" id="profSyncNames" checked />
        <span>Ikut ubah nama dompet & anggota utama</span>
      </label>
      <button type="button" class="btn-primary" id="btnSaveProf" style="width:100%;margin-bottom:16px;">Simpan Profil</button>

      <div style="border-top:1px solid var(--border);padding-top:14px;margin-bottom:16px;">
        <div class="form-label">Perpanjang / Ganti Kode Berlangganan</div>
        <div style="display:flex;gap:8px;">
          <input type="text" id="profSubCode" class="form-input upper-input" placeholder="Masukkan kode baru..." />
          <button type="button" class="btn-soft" id="btnRedeemCode" style="white-space:nowrap;">Aktifkan</button>
        </div>
      </div>

      <div style="border-top:1px solid var(--border);padding-top:14px;">
        <div style="font-family:var(--font-display);font-weight:800;font-size:15px;margin-bottom:10px;">🔒 Ganti Password</div>
        <div class="form-group">
          <label class="form-label" for="pwOld">Password Lama</label>
          <div class="pw-field-wrap">
            <input type="password" id="pwOld" class="form-input" placeholder="Ketik password lama" />
            <button type="button" class="pw-toggle-btn" data-toggle-subpw="pwOld" aria-label="Lihat password lama">${icon('ui-eye')}</button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="pwNew">Password Baru</label>
          <div class="pw-field-wrap">
            <input type="password" id="pwNew" class="form-input" placeholder="Minimal 6 karakter" />
            <button type="button" class="pw-toggle-btn" data-toggle-subpw="pwNew" aria-label="Lihat password baru">${icon('ui-eye')}</button>
          </div>
        </div>
        <button type="button" class="btn-soft" id="btnSavePw" style="width:100%;">Simpan Password Baru</button>
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-toggle-subpw]').forEach(btn => {
        btn.onclick = () => {
          const inp = body.querySelector(`#${btn.getAttribute('data-toggle-subpw')}`);
          if (!inp) return;
          const show = inp.type === 'text';
          inp.type = show ? 'password' : 'text';
          btn.innerHTML = show ? icon('ui-eye') : icon('ui-eye-off');
        };
      });
      body.querySelector('#btnSaveProf').onclick = async () => {
        const btn = body.querySelector('#btnSaveProf');
        btn.disabled = true;
        try {
          const oldName = user.displayName;
          const displayName = body.querySelector('#profDisplayName').value;
          const username = body.querySelector('#profUsername').value;
          const updated = await auth.updateProfile({ displayName, username });
          const sync = body.querySelector('#profSyncNames').checked;
          store.syncOwnerName(oldName, updated.displayName, {
            renamePrimaryWallet: sync,
            renamePrimaryMember: sync
          });
          await store.flushCloudSave();
          ctx.refreshUser(updated);
          closeSub();
          ctx.showToast(`Profil diperbarui ✨`);
        } catch (err) {
          ctx.showToast(err.message);
        } finally {
          btn.disabled = false;
        }
      };

      body.querySelector('#btnRedeemCode').onclick = async () => {
        const btn = body.querySelector('#btnRedeemCode');
        btn.disabled = true;
        try {
          const code = body.querySelector('#profSubCode').value;
          const updated = await auth.redeemSubscriptionCode(code);
          ctx.refreshUser(updated);
          closeSub();
          ctx.showToast(`Paket "${updated.subscription.plan}" aktif! ✨`);
        } catch (err) {
          ctx.showToast(err.message);
        } finally {
          btn.disabled = false;
        }
      };

      body.querySelector('#btnSavePw').onclick = async () => {
        const btn = body.querySelector('#btnSavePw');
        btn.disabled = true;
        try {
          const currentPassword = body.querySelector('#pwOld').value;
          const newPassword = body.querySelector('#pwNew').value;
          await auth.changePassword({ currentPassword, newPassword });
          body.querySelector('#pwOld').value = '';
          body.querySelector('#pwNew').value = '';
          ctx.showToast('Password diperbarui 🔒');
        } catch (err) {
          ctx.showToast(err.message);
        } finally {
          btn.disabled = false;
        }
      };
    }
  });
}

function openMonthPickerModal(ctx) {
  const [curY, curM] = store.state.settings.selectedMonth.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  let year = curY;

  function draw(body, closeSub) {
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <button type="button" class="btn-soft" id="mpPrevY">‹ ${year - 1}</button>
        <strong style="font-family:var(--font-display);font-size:18px;">${year}</strong>
        <button type="button" class="btn-soft" id="mpNextY">${year + 1} ›</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        ${months.map((label, idx) => {
          const mNum = idx + 1;
          const active = year === curY && mNum === curM;
          return `<button type="button" class="${active ? 'btn-primary' : 'btn-soft'}" data-pick-m="${mNum}" style="padding:10px;">${label}</button>`;
        }).join('')}
      </div>
    `;
    body.querySelector('#mpPrevY').onclick = () => { year--; draw(body, closeSub); };
    body.querySelector('#mpNextY').onclick = () => { year++; draw(body, closeSub); };
    body.querySelectorAll('[data-pick-m]').forEach(b => {
      b.onclick = () => {
        const m = String(b.getAttribute('data-pick-m')).padStart(2, '0');
        uiState.selectedCalDate = null;
        store.updateSettings({ selectedMonth: `${year}-${m}` });
        closeSub();
      };
    });
  }

  ctx.openSubModal({
    title: 'Pilih Bulan & Tahun',
    html: '',
    onBind: (body, closeSub) => draw(body, closeSub)
  });
}

function openSearchModal(ctx) {
  ctx.openSubModal({
    title: 'Cari Transaksi',
    html: `
      <div class="form-group">
        <input type="text" id="searchTxInput" class="form-input" placeholder="Ketik nama barang, kategori, atau nominal..." value="${escapeHTML(uiState.searchQuery)}" />
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn-soft" id="btnSearchClear" style="flex:1;">Reset</button>
        <button type="button" class="btn-primary" id="btnSearchApply" style="flex:1;">Cari</button>
      </div>
    `,
    onBind: (body, closeSub) => {
      const inp = body.querySelector('#searchTxInput');
      inp.focus();
      const apply = () => {
        uiState.searchQuery = inp.value;
        closeSub();
        ctx.render();
      };
      body.querySelector('#btnSearchApply').onclick = apply;
      body.querySelector('#btnSearchClear').onclick = () => {
        uiState.searchQuery = '';
        closeSub();
        ctx.render();
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') apply(); });
    }
  });
}

function openCalendarModal(ctx) {
  const monthStr = store.state.settings.selectedMonth;
  const monthTx = store.getMonthTransactions();

  ctx.openSubModal({
    title: `Kalender Keuangan • ${formatMonthLabel(monthStr)}`,
    html: `
      ${renderInlineCalendarCardHTML(monthStr, monthTx)}
      <div style="margin-top:12px;font-size:12.5px;color:var(--text-sub);text-align:center;">
        Ketuk tanggal untuk memfilter transaksi pada hari tersebut.
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-action="cal-pick-day"]').forEach(btn => {
        btn.onclick = () => {
          uiState.selectedCalDate = btn.getAttribute('data-date');
          closeSub();
          ctx.render();
        };
      });
      body.querySelector('[data-action="clear-filters"]')?.addEventListener('click', () => {
        uiState.selectedCalDate = null;
        closeSub();
        ctx.render();
      });
    }
  });
}

function openAddBookModal(ctx) {
  let chosenIcon = 'nav-ledger';
  const bookIcons = ['nav-ledger', 'gift', 'shopping', 'baby', 'business', 'salary', 'wallet-piggy', 'transport', 'food', 'installment'];

  ctx.openSubModal({
    title: 'Buat Buku Kas Baru',
    html: `
      <div class="form-group">
        <label class="form-label" for="newBookName">Nama Buku Kas</label>
        <input type="text" id="newBookName" class="form-input" placeholder="Misal: Rumah Tangga, Usaha, Liburan" maxlength="40" />
      </div>
      <div class="form-group">
        <label class="form-label">Pilih Ikon</label>
        <div class="icon-picker-grid">
          ${bookIcons.map(ic => `
            <button type="button" class="icon-pick-btn ${ic === chosenIcon ? 'selected' : ''}" data-ic="${ic}">${icon(ic)}</button>
          `).join('')}
        </div>
      </div>
      <button type="button" class="btn-primary" id="btnSaveBook" style="width:100%;">Buat Buku Kas</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-ic]').forEach(btn => {
        btn.onclick = () => {
          chosenIcon = btn.getAttribute('data-ic');
          body.querySelectorAll('[data-ic]').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
        };
      });
      body.querySelector('#btnSaveBook').onclick = () => {
        const name = body.querySelector('#newBookName').value.trim();
        if (!name) return ctx.showToast('Isi nama buku kas dulu ya');
        store.addBook({ name, icon: chosenIcon });
        closeSub();
        ctx.showToast(`Buku kas "${name}" dibuat ✨`);
      };
    }
  });
}

function openBookSwitcherModal(ctx) {
  ctx.openSubModal({
    title: 'Pilih Buku Kas',
    html: `
      <div class="menu-list">
        ${store.state.books.map(b => `
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="menu-item-btn" data-sw-book="${escapeHTML(b.id)}" style="flex:1;${b.id === store.state.settings.activeBookId ? 'background:var(--primary-soft);' : ''}">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon(b.icon || 'nav-ledger')}</span>
                <div class="menu-item-title">${escapeHTML(b.name)}</div>
              </div>
              <span style="color:var(--primary);font-weight:800;">${b.id === store.state.settings.activeBookId ? '✓' : ''}</span>
            </button>
            ${store.state.books.length > 1 ? `<button type="button" class="btn-danger-soft" data-del-book="${escapeHTML(b.id)}" style="padding:8px 10px;">🗑</button>` : ''}
          </div>
        `).join('')}
      </div>
      <button type="button" class="btn-primary" id="btnOpenAddBook" style="width:100%;margin-top:12px;">+ Buku Kas Baru</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-sw-book]').forEach(btn => {
        btn.onclick = () => {
          store.updateSettings({ activeBookId: btn.getAttribute('data-sw-book') });
          closeSub();
        };
      });
      body.querySelectorAll('[data-del-book]').forEach(btn => {
        btn.onclick = () => {
          store.deleteBook(btn.getAttribute('data-del-book'));
          closeSub();
          ctx.showToast('Buku kas dihapus');
        };
      });
      body.querySelector('#btnOpenAddBook').onclick = () => {
        closeSub();
        openAddBookModal(ctx);
      };
    }
  });
}

function openAccountFormModal(ctx, existingAcc) {
  const isEdit = Boolean(existingAcc);
  const currentBal = isEdit ? Math.round(store.getAccountBalance(existingAcc.id) * 100) / 100 : 0;

  ctx.openSubModal({
    title: isEdit ? `Edit Dompet: ${existingAcc.name}` : 'Tambah Dompet / Akun Baru',
    html: `
      <div class="form-group">
        <label class="form-label" for="accName">Nama Dompet / Pemilik</label>
        <input type="text" id="accName" class="form-input" value="${escapeHTML(existingAcc?.name || '')}" placeholder="Misal: Tunai Utama, BCA, GoPay, OVO" maxlength="40" />
      </div>
      <div class="form-group">
        <label class="form-label" for="accGroup">Kategori Dompet</label>
        <select id="accGroup" class="form-select">
          ${ACCOUNT_GROUPS.map(g => `<option value="${g.id}" ${existingAcc?.group === g.id ? 'selected' : ''}>${escapeHTML(g.label)}</option>`).join('')}
        </select>
      </div>
      <div style="display:grid;grid-template-columns:1fr 120px;gap:10px;">
        <div class="form-group">
          <label class="form-label" for="accBalance">${isEdit ? 'Saldo Uang Sekarang' : 'Saldo Awal'}</label>
          <input type="number" step="any" id="accBalance" class="form-input" value="${currentBal}" placeholder="Contoh: 1000000" />
          <div id="accBalPreview" style="font-size:12px;font-weight:700;color:var(--primary-dark);margin-top:4px;">
            Terbaca: ${formatMoney(currentBal, { currency: existingAcc?.currency || 'IDR', fromIDR: false, hide: false })}
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="accCurrency">Mata Uang</label>
          <select id="accCurrency" class="form-select">
            ${Object.keys(CURRENCIES).map(c => `<option value="${c}" ${(existingAcc?.currency || 'IDR') === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="accNote">Catatan (Opsional)</label>
        <input type="text" id="accNote" class="form-input" value="${escapeHTML(existingAcc?.note || '')}" placeholder="Misal: Dompet harian" maxlength="100" />
      </div>
      <div style="display:flex;gap:8px;">
        ${isEdit && store.state.accounts.length > 1 ? `<button type="button" class="btn-danger-soft" id="btnDelAcc">🗑 Hapus</button>` : ''}
        <button type="button" class="btn-primary" id="btnSaveAcc" style="flex:1;">${isEdit ? 'Simpan Perubahan' : 'Tambah Dompet'}</button>
      </div>
    `,
    onBind: (body, closeSub) => {
      const balInp = body.querySelector('#accBalance');
      const curSel = body.querySelector('#accCurrency');
      const balPrev = body.querySelector('#accBalPreview');
      const updatePrev = () => {
        if (balPrev) {
          balPrev.textContent = `Terbaca: ${formatMoney(Number(balInp.value) || 0, { currency: curSel.value, fromIDR: false, hide: false })}`;
        }
      };
      balInp?.addEventListener('input', updatePrev);
      curSel?.addEventListener('change', updatePrev);

      body.querySelector('#btnSaveAcc').onclick = () => {
        const name = body.querySelector('#accName').value.trim();
        if (!name) return ctx.showToast('Isi nama dompet terlebih dahulu');
        const group = body.querySelector('#accGroup').value;
        const iconName = ACCOUNT_GROUPS.find(g => g.id === group)?.icon || 'wallet-cash';
        const val = Number(body.querySelector('#accBalance').value) || 0;
        if (isEdit) {
          store.updateAccount(existingAcc.id, {
            name,
            group,
            currency: body.querySelector('#accCurrency').value,
            desiredBalance: val,
            note: body.querySelector('#accNote').value.trim(),
            icon: iconName
          });
          ctx.showToast('Dompet diperbarui ✓');
        } else {
          store.addAccount({
            name,
            group,
            currency: body.querySelector('#accCurrency').value,
            initialBalance: val,
            note: body.querySelector('#accNote').value.trim(),
            icon: iconName
          });
          ctx.showToast(`Dompet "${name}" ditambahkan ✨`);
        }
        closeSub();
      };
      body.querySelector('#btnDelAcc')?.addEventListener('click', () => {
        store.deleteAccount(existingAcc.id);
        closeSub();
        ctx.showToast('Dompet dihapus & transaksi dipindahkan ke dompet utama');
      });
    }
  });
}

function openCurrencyModal(ctx) {
  ctx.openSubModal({
    title: 'Pilih Mata Uang Utama',
    html: `
      <div class="menu-list">
        ${Object.values(CURRENCIES).map(c => `
          <button type="button" class="menu-item-btn" data-cur="${c.code}" style="${store.state.settings.currency === c.code ? 'background:var(--primary-soft);' : ''}">
            <div class="menu-item-left">
              <span class="menu-item-icon" style="font-weight:900;color:var(--primary-dark);">${escapeHTML(c.symbol)}</span>
              <div>
                <div class="menu-item-title">${c.code}</div>
                <div class="menu-item-desc">Kurs terhadap IDR: ${c.rate.toLocaleString('en-US')}</div>
              </div>
            </div>
            <span style="color:var(--primary);font-weight:800;">${store.state.settings.currency === c.code ? '✓' : ''}</span>
          </button>
        `).join('')}
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-cur]').forEach(btn => {
        btn.onclick = () => {
          store.updateSettings({ currency: btn.getAttribute('data-cur') });
          closeSub();
          ctx.showToast(`Mata uang tampilan diubah ke ${btn.getAttribute('data-cur')}`);
        };
      });
    }
  });
}

function openRecurringModal(ctx) {
  function draw(body, closeSub) {
    const list = store.state.recurring;
    body.innerHTML = `
      <div style="font-size:13px;color:var(--text-sub);margin-bottom:12px;">
        Catat tagihan atau gaji rutin bulanan dalam 1 klik!
      </div>
      <div class="menu-list" style="margin-bottom:14px;">
        ${list.length === 0 ? `<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:12px;">Belum ada tagihan rutin.</div>` : list.map(r => {
          const cat = store.getCategoryById(r.categoryId);
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border-radius:14px;background:var(--surface-muted);">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="width:34px;height:34px;display:flex;">${icon(cat?.icon || 'bill')}</span>
                <div>
                  <div style="font-weight:800;font-size:14px;">${escapeHTML(r.title)}</div>
                  <div style="font-size:12px;color:var(--text-sub);">Tgl ${r.dayOfMonth} • ${formatMoney(r.amount)}</div>
                </div>
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn-soft" data-log-rec="${escapeHTML(r.id)}" style="padding:6px 11px;font-size:12px;">+ Catat</button>
                <button type="button" class="btn-danger-soft" data-del-rec="${escapeHTML(r.id)}" style="padding:6px 9px;font-size:12px;">✕</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div style="border-top:1px solid var(--border);padding-top:12px;">
        <div class="form-label">Tambah Tagihan Rutin Baru</div>
        <div style="display:grid;grid-template-columns:1fr 120px;gap:8px;margin-bottom:8px;">
          <input type="text" id="recTitle" class="form-input" placeholder="Misal: WiFi Bulanan" maxlength="60" />
          <input type="number" min="1" id="recAmt" class="form-input" placeholder="Nominal (Rp)" />
        </div>
        <button type="button" class="btn-primary" id="btnAddRec" style="width:100%;">+ Tambah Rutin</button>
      </div>
    `;

    body.querySelectorAll('[data-log-rec]').forEach(btn => {
      btn.onclick = () => {
        const rec = store.state.recurring.find(x => x.id === btn.getAttribute('data-log-rec'));
        if (!rec) return;
        const [y, m] = store.state.settings.selectedMonth.split('-');
        const date = `${y}-${m}-${String(Math.min(rec.dayOfMonth || 1, 28)).padStart(2, '0')}`;
        store.addTransaction({
          type: rec.type,
          amount: rec.amount,
          categoryId: rec.categoryId,
          accountId: rec.accountId,
          date,
          note: rec.title
        });
        ctx.showToast(`"${rec.title}" dicatat ke Buku Kas ✓`);
        closeSub();
      };
    });

    body.querySelectorAll('[data-del-rec]').forEach(btn => {
      btn.onclick = () => {
        store.deleteRecurring(btn.getAttribute('data-del-rec'));
        draw(body, closeSub);
      };
    });

    body.querySelector('#btnAddRec').onclick = () => {
      const title = body.querySelector('#recTitle').value.trim();
      const amount = Number(body.querySelector('#recAmt').value) || 0;
      if (!title || amount <= 0) return ctx.showToast('Isi nama & nominal tagihan > 0');
      store.addRecurring({
        title,
        type: 'expense',
        amount,
        categoryId: 'cat-bill',
        accountId: store.state.accounts[0]?.id,
        dayOfMonth: 10
      });
      draw(body, closeSub);
    };
  }

  ctx.openSubModal({
    title: 'Tagihan & Transaksi Berulang',
    html: '',
    onBind: (body, closeSub) => draw(body, closeSub)
  });
}

function openAnalysisFilterModal(ctx) {
  ctx.openSubModal({
    title: 'Filter Analisis',
    html: `
      <div class="form-group">
        <label class="form-label" for="afAcc">Dompet</label>
        <select id="afAcc" class="form-select">
          <option value="all">Semua Dompet</option>
          ${store.state.accounts.map(a => `<option value="${escapeHTML(a.id)}" ${uiState.analysisAccountFilter === a.id ? 'selected' : ''}>${escapeHTML(a.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="afMem">Anggota</label>
        <select id="afMem" class="form-select">
          <option value="all">Semua Anggota</option>
          ${store.state.members.map(m => `<option value="${escapeHTML(m.id)}" ${uiState.analysisMemberFilter === m.id ? 'selected' : ''}>${escapeHTML(m.emoji)} ${escapeHTML(m.name)}</option>`).join('')}
        </select>
      </div>
      <button type="button" class="btn-primary" id="btnApplyAF" style="width:100%;">Terapkan</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#btnApplyAF').onclick = () => {
        uiState.analysisAccountFilter = body.querySelector('#afAcc').value;
        uiState.analysisMemberFilter = body.querySelector('#afMem').value;
        closeSub();
        ctx.render();
      };
    }
  });
}

function openSliceDetailModal(ctx, slice) {
  ctx.openSubModal({
    title: `${slice.name} • ${formatMoney(slice.amount)}`,
    html: `
      <div style="display:flex;flex-direction:column;">
        ${slice.items.map(tx => renderTxRowHTML(tx)).join('')}
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelectorAll('[data-action="edit-tx"]').forEach(el => {
        el.onclick = () => {
          const tx = store.state.transactions.find(t => t.id === el.getAttribute('data-tx-id'));
          closeSub();
          if (tx) ctx.openTxModal({ tx });
        };
      });
    }
  });
}

function openMonthlyBudgetModal(ctx) {
  const cur = store.state.settings.currency;
  const valInCur = Math.round(fromBaseIDR(store.state.budgets.monthlyLimit || 0, cur) * 100) / 100;
  ctx.openSubModal({
    title: `Atur Anggaran Bulanan (${cur})`,
    html: `
      <div class="form-group">
        <label class="form-label" for="mbInput">Batas Pengeluaran Bulanan (${cur})</label>
        <input type="number" min="0" step="any" id="mbInput" class="form-input" value="${valInCur}" />
      </div>
      <button type="button" class="btn-primary" id="btnSaveMB" style="width:100%;">Simpan Anggaran</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#btnSaveMB').onclick = () => {
        const val = Math.max(0, Number(body.querySelector('#mbInput').value) || 0);
        store.setMonthlyBudget(toBaseIDR(val, cur));
        closeSub();
        ctx.showToast('Anggaran bulanan disimpan ✓');
      };
    }
  });
}

function openCatBudgetModal(ctx, catId) {
  const cat = store.getCategoryById(catId);
  const cur = store.state.settings.currency;
  const current = Math.round(fromBaseIDR(store.state.budgets.byCategory[catId] || 0, cur) * 100) / 100;
  ctx.openSubModal({
    title: `Anggaran: ${cat?.name || 'Kategori'}`,
    html: `
      <div class="form-group">
        <label class="form-label" for="cbInput">Batas Anggaran (${cur}, isi 0 untuk menghapus batas)</label>
        <input type="number" min="0" step="any" id="cbInput" class="form-input" value="${current}" />
      </div>
      <button type="button" class="btn-primary" id="btnSaveCB" style="width:100%;">Simpan</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#btnSaveCB').onclick = () => {
        const val = Math.max(0, Number(body.querySelector('#cbInput').value) || 0);
        store.setCategoryBudget(catId, toBaseIDR(val, cur));
        closeSub();
        ctx.showToast('Anggaran kategori disimpan ✓');
      };
    }
  });
}

function openManageCategoriesModal(ctx) {
  let chosenIcon = 'gift';

  function draw(body, closeSub) {
    body.innerHTML = `
      <div style="margin-bottom:14px;padding:12px;border-radius:16px;background:var(--surface-muted);">
        <div class="form-label">Tambah Kategori Kustom</div>
        <div style="display:grid;grid-template-columns:1fr 110px;gap:8px;margin-bottom:8px;">
          <input type="text" id="newCatName" class="form-input" placeholder="Nama kategori..." maxlength="40" />
          <select id="newCatType" class="form-select">
            <option value="expense">Keluar</option>
            <option value="income">Masuk</option>
          </select>
        </div>
        <div class="icon-picker-grid" style="margin-bottom:10px;">
          ${PICKABLE_CATEGORY_ICONS.slice(0, 10).map(ic => `
            <button type="button" class="icon-pick-btn ${ic === chosenIcon ? 'selected' : ''}" data-cic="${ic}">${icon(ic)}</button>
          `).join('')}
        </div>
        <button type="button" class="btn-primary" id="btnAddCat" style="width:100%;">+ Tambah Kategori</button>
      </div>

      <div class="form-label">Daftar Kategori (${store.state.categories.length})</div>
      <div class="menu-list" style="max-height:240px;overflow-y:auto;">
        ${store.state.categories.map(c => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:12px;background:var(--surface-muted);">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="width:28px;height:28px;display:flex;">${icon(c.icon)}</span>
              <span style="font-weight:700;font-size:13.5px;">${escapeHTML(c.name)}</span>
              <span style="font-size:11px;color:var(--text-sub);">(${c.type === 'expense' ? 'Keluar' : 'Masuk'})</span>
            </div>
            <button type="button" class="btn-danger-soft" data-del-cat="${escapeHTML(c.id)}" style="padding:4px 9px;font-size:11.5px;">Hapus</button>
          </div>
        `).join('')}
      </div>
    `;

    body.querySelectorAll('[data-cic]').forEach(btn => {
      btn.onclick = () => {
        chosenIcon = btn.getAttribute('data-cic');
        body.querySelectorAll('[data-cic]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      };
    });

    body.querySelector('#btnAddCat').onclick = () => {
      const name = body.querySelector('#newCatName').value.trim();
      const type = body.querySelector('#newCatType').value;
      if (!name) return ctx.showToast('Isi nama kategori dulu');
      const colors = ['#EC558F', '#5CA4E6', '#69C779', '#F59B4B', '#B07CE6', '#39C2A7'];
      const color = colors[store.state.categories.length % colors.length];
      store.addCategory({ name, type, icon: chosenIcon, color });
      ctx.showToast(`Kategori "${name}" ditambahkan ✨`);
      draw(body, closeSub);
    };

    body.querySelectorAll('[data-del-cat]').forEach(btn => {
      btn.onclick = () => {
        const ok = store.deleteCategory(btn.getAttribute('data-del-cat'));
        if (!ok) {
          ctx.showToast('Minimal harus tersisa 1 kategori per tipe.');
          return;
        }
        ctx.showToast('Kategori dihapus');
        draw(body, closeSub);
      };
    });
  }

  ctx.openSubModal({
    title: 'Kelola Kategori',
    html: '',
    onBind: (body, closeSub) => draw(body, closeSub)
  });
}

function openManageMembersModal(ctx) {
  function draw(body, closeSub) {
    body.innerHTML = `
      <div style="display:grid;grid-template-columns:64px 1fr auto;gap:8px;margin-bottom:14px;">
        <input type="text" id="newMemEmoji" class="form-input" value="🌸" maxlength="4" style="text-align:center;" />
        <input type="text" id="newMemName" class="form-input" placeholder="Tambah nama anggota..." maxlength="30" />
        <button type="button" class="btn-primary" id="btnAddMem">+</button>
      </div>
      <div class="menu-list">
        ${store.state.members.map(m => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:14px;background:var(--surface-muted);">
            <div style="display:flex;align-items:center;gap:8px;flex:1;">
              <span style="font-size:19px;">${escapeHTML(m.emoji)}</span>
              <input type="text" class="form-input" data-edit-mem="${escapeHTML(m.id)}" value="${escapeHTML(m.name)}" maxlength="30" style="padding:6px 10px;font-size:13.5px;" />
            </div>
            <button type="button" class="btn-soft" data-save-mem="${escapeHTML(m.id)}" style="padding:5px 9px;font-size:11.5px;">Simpan</button>
            <button type="button" class="btn-danger-soft" data-del-mem="${escapeHTML(m.id)}" style="padding:5px 9px;font-size:11.5px;">✕</button>
          </div>
        `).join('')}
      </div>
    `;
    body.querySelector('#btnAddMem').onclick = () => {
      const name = body.querySelector('#newMemName').value.trim();
      const emoji = body.querySelector('#newMemEmoji').value.trim() || '😊';
      if (!name) return ctx.showToast('Isi nama anggota');
      store.addMember({ name, emoji });
      ctx.showToast(`Anggota "${name}" ditambahkan ✨`);
      draw(body, closeSub);
    };
    body.querySelectorAll('[data-save-mem]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-save-mem');
        const inp = body.querySelector(`[data-edit-mem="${id}"]`);
        const name = inp?.value.trim();
        if (!name) return ctx.showToast('Nama anggota tidak boleh kosong');
        store.updateMember(id, { name });
        ctx.showToast(`Nama anggota diubah menjadi "${name}" ✓`);
      };
    });
    body.querySelectorAll('[data-del-mem]').forEach(btn => {
      btn.onclick = () => {
        store.deleteMember(btn.getAttribute('data-del-mem'));
        ctx.showToast('Anggota dihapus');
        draw(body, closeSub);
      };
    });
  }

  ctx.openSubModal({
    title: 'Kelola Anggota (Custom Nama)',
    html: '',
    onBind: (body, closeSub) => draw(body, closeSub)
  });
}

function openAddGoalModal(ctx) {
  ctx.openSubModal({
    title: 'Buat Target Tabungan Impian',
    html: `
      <div class="form-group">
        <label class="form-label" for="gName">Nama Target</label>
        <input type="text" id="gName" class="form-input" placeholder="Misal: Liburan Bali, Beli Laptop" maxlength="60" />
      </div>
      <div class="form-group">
        <label class="form-label" for="gTarget">Target Nominal (Rp)</label>
        <input type="number" min="1" id="gTarget" class="form-input" placeholder="5000000" />
      </div>
      <div class="form-group">
        <label class="form-label" for="gSaved">Sudah Terkumpul (Rp)</label>
        <input type="number" min="0" id="gSaved" class="form-input" value="0" />
      </div>
      <button type="button" class="btn-primary" id="btnSaveGoal" style="width:100%;">Simpan Target</button>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#btnSaveGoal').onclick = () => {
        const name = body.querySelector('#gName').value.trim();
        const target = Number(body.querySelector('#gTarget').value) || 0;
        const saved = Math.max(0, Number(body.querySelector('#gSaved').value) || 0);
        if (!name || target <= 0) return ctx.showToast('Isi nama & nominal target > 0');
        store.addSavingsGoal({ name, target, saved, icon: 'wallet-piggy' });
        closeSub();
        ctx.showToast(`Target "${name}" dibuat ✨`);
      };
    }
  });
}

function openTopUpGoalModal(ctx, goalId) {
  const goal = store.state.savingsGoals.find(g => g.id === goalId);
  if (!goal) return;
  ctx.openSubModal({
    title: `Nabung: ${goal.name}`,
    html: `
      <div class="form-group">
        <label class="form-label" for="tuAmt">Tambahkan Nominal (Rp)</label>
        <input type="number" min="1" id="tuAmt" class="form-input" placeholder="500000" />
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn-danger-soft" id="btnDelGoal">🗑 Hapus</button>
        <button type="button" class="btn-primary" id="btnDoTopUp" style="flex:1;">+ Simpan Tabungan</button>
      </div>
    `,
    onBind: (body, closeSub) => {
      body.querySelector('#btnDoTopUp').onclick = () => {
        const amt = Number(body.querySelector('#tuAmt').value) || 0;
        if (amt <= 0) return ctx.showToast('Masukkan nominal tabungan > 0');
        store.topUpSavingsGoal(goalId, amt);
        closeSub();
        ctx.showToast('Tabungan bertambah ✨');
      };
      body.querySelector('#btnDelGoal').onclick = () => {
        store.deleteSavingsGoal(goalId);
        closeSub();
        ctx.showToast('Target tabungan dihapus');
      };
    }
  });
}

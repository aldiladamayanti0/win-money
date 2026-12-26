/**
 * win-money — Add / Edit Transaction Modal & Built-In Pink Calculator Keypad
 * Zero-eval safe recursive-descent arithmetic parser + responsive mobile/desktop UX.
 */

import { icon } from './icons.js';
import { store, todayISO, escapeHTML } from './store.js';

/**
 * Safe arithmetic evaluator (NO eval, NO new Function!)
 * Supports +, -, *, / with proper operator precedence and division-by-zero check.
 */
export function safeEvaluateArithmetic(exprStr) {
  const normalized = String(exprStr || '0')
    .replace(/x/gi, '*')
    .replace(/[^0-9+\-*/.]/g, '')
    .replace(/[+\-*/.]+$/, '');

  if (!normalized) return { ok: true, value: 0 };

  // Tokenize into numbers and operators
  const tokens = [];
  let i = 0;
  while (i < normalized.length) {
    const ch = normalized[i];
    if ('+-*/'.includes(ch)) {
      tokens.push(ch);
      i++;
    } else {
      let numStr = '';
      let dots = 0;
      while (i < normalized.length && (/[0-9.]/.test(normalized[i]))) {
        if (normalized[i] === '.') {
          dots++;
          if (dots > 1) break;
        }
        numStr += normalized[i];
        i++;
      }
      const num = parseFloat(numStr);
      if (!Number.isFinite(num)) return { ok: false, error: 'Ekspresi angka tidak valid.' };
      tokens.push(num);
    }
  }

  let pos = 0;
  function parseFactor() {
    if (tokens[pos] === '+') { pos++; return parseFactor(); }
    if (tokens[pos] === '-') { pos++; return -parseFactor(); }
    const val = tokens[pos++];
    return typeof val === 'number' ? val : 0;
  }

  function parseTerm() {
    let left = parseFactor();
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === '*') {
        left *= right;
      } else {
        if (right === 0) return NaN;
        left /= right;
      }
    }
    return left;
  }

  function parseExpr() {
    let left = parseTerm();
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  const result = parseExpr();
  if (Number.isNaN(result) || !Number.isFinite(result)) {
    return { ok: false, error: 'Tidak bisa membagi dengan nol.' };
  }
  if (result < 0) {
    return { ok: false, error: 'Hasil perhitungan tidak boleh negatif.' };
  }
  return { ok: true, value: Math.round(result * 100) / 100 };
}

export class TransactionModal {
  constructor({ backdropEl, modalEl, onSaved, onToast, openSubModal }) {
    this.backdropEl = backdropEl;
    this.modalEl = modalEl;
    this.onSaved = onSaved;
    this.onToast = onToast;
    this.openSubModal = openSubModal;

    this.isOpen = false;
    this.editingId = null;
    this.draft = this.freshDraft();

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.backdropEl.addEventListener('click', (e) => {
      if (e.target === this.backdropEl) this.close();
    });
  }

  freshDraft(overrides = {}) {
    const defaultExpCat = store.getCategoriesByType('expense')[0]?.id || 'cat-food';
    const acc0 = store.state.accounts[0]?.id || 'acc-primary';
    const acc1 = store.state.accounts[1]?.id || acc0;
    return {
      type: 'expense',
      categoryGroup: 'recommended',
      categoryId: defaultExpCat,
      accountId: acc0,
      toAccountId: acc1,
      fee: 0,
      memberId: store.state.members[0]?.id || null,
      date: todayISO(),
      note: '',
      expr: '0',
      ...overrides
    };
  }

  open(options = {}) {
    if (options.tx) {
      const tx = options.tx;
      this.editingId = tx.id;
      const fallbackCat = store.getCategoriesByType(tx.type === 'income' ? 'income' : 'expense')[0]?.id;
      this.draft = this.freshDraft({
        type: tx.type,
        categoryId: tx.categoryId || fallbackCat,
        accountId: tx.accountId || store.state.accounts[0]?.id,
        toAccountId: tx.toAccountId || store.state.accounts.find(a => a.id !== tx.accountId)?.id || tx.accountId,
        fee: tx.fee || 0,
        memberId: tx.memberId || null,
        date: tx.date,
        note: tx.note || '',
        expr: String(tx.amount || 0)
      });
    } else {
      this.editingId = null;
      this.draft = this.freshDraft({
        type: options.type || 'expense',
        date: options.date || todayISO(),
        accountId: options.accountId || store.state.accounts[0]?.id
      });
      if (this.draft.type === 'income') {
        this.draft.categoryId = store.getCategoriesByType('income')[0]?.id || 'cat-salary';
      }
    }

    this.isOpen = true;
    this.render();
    this.backdropEl.classList.add('open');
    this.backdropEl.setAttribute('aria-hidden', 'false');
    document.addEventListener('keydown', this.handleKeyDown);
  }

  close() {
    this.isOpen = false;
    this.backdropEl.classList.remove('open');
    this.backdropEl.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', this.handleKeyDown);
  }

  hasPendingOp() {
    return /[+\-x/]/.test(this.draft.expr.replace(/^-/, ''));
  }

  pressCalcKey(key) {
    let expr = this.draft.expr;
    const ops = ['+', '-', 'x', '/'];

    if (key === 'BACK') {
      expr = expr.length <= 1 ? '0' : expr.slice(0, -1);
    } else if (ops.includes(key)) {
      const last = expr.slice(-1);
      if (ops.includes(last)) {
        expr = expr.slice(0, -1) + key;
      } else {
        expr += key;
      }
    } else if (key === '.') {
      const parts = expr.split(/[+\-x/]/);
      const lastPart = parts[parts.length - 1];
      if (!lastPart.includes('.')) {
        expr += '.';
      }
    } else {
      if (expr === '0') {
        expr = key;
      } else if (expr.length < 22) {
        expr += key;
      }
    }

    this.draft.expr = expr;
    this.updateCalcDisplayOnly();
  }

  updateCalcDisplayOnly() {
    const disp = this.modalEl.querySelector('#calcDisplay');
    const preview = this.modalEl.querySelector('#calcPreview');
    if (disp) {
      disp.textContent = this.formatExprDisplay(this.draft.expr);
    }
    if (preview) {
      if (this.hasPendingOp()) {
        const res = safeEvaluateArithmetic(this.draft.expr);
        preview.textContent = res.ok ? `= ${res.value.toLocaleString('en-US')}` : 'Error';
        preview.style.display = 'inline';
      } else {
        preview.textContent = '';
        preview.style.display = 'none';
      }
    }
  }

  formatExprDisplay(expr) {
    if (/^\d+$/.test(expr)) {
      return Number(expr).toLocaleString('en-US');
    }
    return expr;
  }

  handleKeyDown(e) {
    if (!this.isOpen) return;
    if (document.getElementById('subModalBackdrop')?.classList.contains('open')) return;

    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') {
      this.close();
      return;
    }

    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Enter' && document.activeElement.id === 'calcNoteInput') {
        e.preventDefault();
        this.save(false);
      }
      return;
    }

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      this.pressCalcKey(e.key);
    } else if (e.key === '+' || e.key === '-' || e.key === '/') {
      e.preventDefault();
      this.pressCalcKey(e.key);
    } else if (e.key === '*' || e.key === 'x' || e.key === 'X') {
      e.preventDefault();
      this.pressCalcKey('x');
    } else if (e.key === '.') {
      e.preventDefault();
      this.pressCalcKey('.');
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      this.pressCalcKey('BACK');
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      if (this.hasPendingOp()) {
        const res = safeEvaluateArithmetic(this.draft.expr);
        if (!res.ok) {
          this.onToast(res.error);
          return;
        }
        this.draft.expr = String(res.value);
        this.updateCalcDisplayOnly();
      } else {
        this.save(false);
      }
    }
  }

  save(addAnother = false) {
    const res = safeEvaluateArithmetic(this.draft.expr);
    if (!res.ok) {
      this.onToast(res.error);
      return;
    }

    const amount = res.value;
    if (amount <= 0) {
      this.onToast('Masukkan nominal angka dulu ya ✨');
      return;
    }

    if (this.draft.type === 'transfer') {
      if (store.state.accounts.length < 2) {
        this.onToast('Tambahkan minimal 2 dompet di menu Dompet dulu ya');
        return;
      }
      if (!this.draft.toAccountId || this.draft.toAccountId === this.draft.accountId) {
        this.onToast('Pilih dompet tujuan yang berbeda');
        return;
      }
    }

    const payload = {
      type: this.draft.type,
      amount,
      categoryId: this.draft.type === 'transfer' ? null : this.draft.categoryId,
      accountId: this.draft.accountId,
      toAccountId: this.draft.type === 'transfer' ? this.draft.toAccountId : null,
      fee: this.draft.type === 'transfer' ? Math.max(0, Number(this.draft.fee) || 0) : 0,
      memberId: this.draft.memberId,
      date: this.draft.date,
      note: this.draft.note
    };

    if (this.editingId) {
      store.updateTransaction(this.editingId, payload);
      this.onToast('Transaksi disimpan ✓');
      this.close();
    } else {
      store.addTransaction(payload);
      const txMonth = payload.date.slice(0, 7);
      if (txMonth && txMonth !== store.state.settings.selectedMonth) {
        store.updateSettings({ selectedMonth: txMonth });
      }
      if (addAnother) {
        this.onToast('Tersimpan! Silakan catat lagi ✨');
        this.draft.expr = '0';
        this.draft.note = '';
        this.render();
      } else {
        this.onToast('Transaksi tersimpan ✓');
        this.close();
      }
    }

    this.onSaved?.();
  }

  formatDateButtonLabel(iso) {
    if (iso === todayISO()) return 'Hari Ini';
    const [, m, d] = iso.split('-');
    return `${d}/${m}`;
  }

  render() {
    const acc = store.getAccountById(this.draft.accountId) || store.state.accounts[0];
    const mem = store.getMemberById(this.draft.memberId);
    const currCode = acc?.currency || 'IDR';
    const isTransfer = this.draft.type === 'transfer';

    let pickerHTML = '';
    if (isTransfer) {
      if (store.state.accounts.length < 2) {
        pickerHTML = `
          <div class="transfer-picker" style="text-align:center;padding:28px 12px;">
            <div style="font-size:32px;margin-bottom:8px;">💳</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:6px;">Butuh Minimal 2 Dompet</div>
            <div style="font-size:13px;color:var(--text-sub);">Tambahkan dompet kedua di menu <strong>Dompet</strong> untuk mencatat transfer antar akun.</div>
          </div>
        `;
      } else {
        if (this.draft.toAccountId === this.draft.accountId) {
          this.draft.toAccountId = store.state.accounts.find(a => a.id !== this.draft.accountId)?.id || this.draft.accountId;
        }
        pickerHTML = `
          <div class="transfer-picker">
            <div style="text-align:center;font-weight:800;font-size:15px;color:var(--text-main);">
              Transfer Antar Dompet
            </div>
            <div class="transfer-pair">
              <div class="transfer-box">
                <div class="form-label">Dari Akun</div>
                <select class="form-select" id="transferFromSelect">
                  ${store.state.accounts.map(a => `<option value="${escapeHTML(a.id)}" ${a.id === this.draft.accountId ? 'selected' : ''}>${escapeHTML(a.name)} (${a.currency})</option>`).join('')}
                </select>
              </div>
              <button type="button" class="transfer-swap-btn" data-action="swap-transfer" title="Tukar Akun">⇄</button>
              <div class="transfer-box">
                <div class="form-label">Ke Akun</div>
                <select class="form-select" id="transferToSelect">
                  ${store.state.accounts.map(a => `<option value="${escapeHTML(a.id)}" ${a.id === this.draft.toAccountId ? 'selected' : ''}>${escapeHTML(a.name)} (${a.currency})</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-group" style="margin-top:6px;">
              <label class="form-label" for="transferFeeInput">Biaya Admin (${currCode}, Opsional)</label>
              <input type="number" min="0" class="form-input" id="transferFeeInput" value="${this.draft.fee || ''}" placeholder="0" />
            </div>
          </div>
        `;
      }
    } else {
      const allTypeCats = store.getCategoriesByType(this.draft.type);
      const cats = this.draft.type === 'expense'
        ? (this.draft.categoryGroup === 'recommended'
            ? allTypeCats.filter(c => c.group !== 'ungrouped')
            : allTypeCats)
        : allTypeCats;

      // Ensure currently selected category belongs to current type
      if (!allTypeCats.some(c => c.id === this.draft.categoryId) && allTypeCats[0]) {
        this.draft.categoryId = allTypeCats[0].id;
      }

      pickerHTML = `
        ${this.draft.type === 'expense' ? `
          <div class="cat-group-tabs">
            <button type="button" class="cat-group-tab ${this.draft.categoryGroup === 'recommended' ? 'active' : ''}" data-action="cat-group" data-group="recommended">
              ✨ Direkomendasikan
            </button>
            <button type="button" class="cat-group-tab ${this.draft.categoryGroup === 'all' ? 'active' : ''}" data-action="cat-group" data-group="all">
              🗂 Semua Kategori
            </button>
          </div>
        ` : ''}
        <div class="cat-grid">
          ${cats.map(cat => `
            <button type="button" class="cat-item ${this.draft.categoryId === cat.id ? 'selected' : ''}" data-action="pick-cat" data-cat-id="${escapeHTML(cat.id)}">
              <span class="cat-item-icon">${icon(cat.icon)}</span>
              <span class="cat-item-label">${escapeHTML(cat.name)}</span>
            </button>
          `).join('')}
        </div>
      `;
    }

    this.modalEl.innerHTML = `
      <div class="tx-modal-header">
        <button type="button" class="tx-header-btn" data-action="close" aria-label="Tutup">✕</button>

        <div class="tx-type-switcher">
          <button type="button" class="tx-type-btn ${this.draft.type === 'expense' ? 'active' : ''}" data-action="set-type" data-type="expense">
            ${icon('expense-person')}
            <span>Keluar</span>
          </button>
          <button type="button" class="tx-type-btn ${this.draft.type === 'income' ? 'active' : ''}" data-action="set-type" data-type="income">
            ${icon('income-bag')}
            <span>Masuk</span>
          </button>
          <button type="button" class="tx-type-btn ${this.draft.type === 'transfer' ? 'active' : ''}" data-action="set-type" data-type="transfer">
            ${icon('transfer-card')}
            <span>Transfer</span>
          </button>
        </div>

        <div style="width:36px;"></div>
      </div>

      ${this.editingId ? `
        <div class="tx-edit-delete-bar">
          <button type="button" class="btn-danger-soft" data-action="delete-tx" style="padding:6px 14px;font-size:12.5px;">
            🗑 Hapus Transaksi
          </button>
        </div>
      ` : ''}

      <div class="tx-modal-body">
        <div class="tx-picker-pane">
          ${pickerHTML}
        </div>

        <div class="calc-sheet">
          <div class="calc-handle">^</div>

          <div class="calc-top-row">
            <button type="button" class="calc-acc-btn" data-action="pick-account" title="Ganti Dompet">
              ${icon(acc?.icon || 'wallet-cash')}
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(acc?.name || 'Dompet')}</span>
            </button>
            <div class="calc-input-box">
              <input
                type="text"
                id="calcNoteInput"
                class="calc-note-input"
                placeholder="Catatan..."
                maxlength="160"
                value="${escapeHTML(this.draft.note)}"
                autocomplete="off"
              />
              <div class="calc-amount-wrap">
                <span class="calc-acc-hint" id="calcPreview" style="display:none;color:var(--primary);font-weight:800;"></span>
                <span class="calc-display" id="calcDisplay">${escapeHTML(this.formatExprDisplay(this.draft.expr))}</span>
              </div>
            </div>
          </div>

          <div class="calc-grid">
            <button type="button" class="calc-key op-key" data-action="pick-member" title="Pilih Anggota (${mem ? escapeHTML(mem.name) : 'Tidak ada'})">
              <span style="font-size:15px;">👤</span>
              <span class="calc-member-badge">${mem ? escapeHTML(mem.name) : 'Orang'}</span>
            </button>
            <button type="button" class="calc-key op-key date-key" data-action="pick-date" title="Pilih Tanggal">
              ${escapeHTML(this.formatDateButtonLabel(this.draft.date))}
            </button>
            <button type="button" class="calc-key op-key calc-next-pill" data-action="calc-save-next" title="Simpan lalu catat lagi">
              + Lagi
            </button>
            <button type="button" class="calc-key calc-save-pill" data-action="calc-save" title="Simpan Transaksi">
              ✓ Simpan
            </button>

            <button type="button" class="calc-key op-key" data-calc="x">x</button>
            <button type="button" class="calc-key num-key" data-calc="7">7</button>
            <button type="button" class="calc-key num-key" data-calc="8">8</button>
            <button type="button" class="calc-key num-key" data-calc="9">9</button>

            <button type="button" class="calc-key op-key" data-calc="/">/</button>
            <button type="button" class="calc-key num-key" data-calc="4">4</button>
            <button type="button" class="calc-key num-key" data-calc="5">5</button>
            <button type="button" class="calc-key num-key" data-calc="6">6</button>

            <button type="button" class="calc-key op-key" data-calc="-">-</button>
            <button type="button" class="calc-key num-key" data-calc="1">1</button>
            <button type="button" class="calc-key num-key" data-calc="2">2</button>
            <button type="button" class="calc-key num-key" data-calc="3">3</button>

            <button type="button" class="calc-key op-key" data-calc="+">+</button>
            <button type="button" class="calc-key num-key" data-calc=".">.</button>
            <button type="button" class="calc-key num-key" data-calc="0">0</button>
            <button type="button" class="calc-key op-key" data-calc="BACK" aria-label="Hapus digit">
              ${icon('backspace-pastel')}
            </button>
          </div>
        </div>
      </div>
    `;

    this.bindEvents();
  }

  bindEvents() {
    const noteInput = this.modalEl.querySelector('#calcNoteInput');
    noteInput?.addEventListener('input', (e) => {
      this.draft.note = e.target.value;
    });

    const fromSel = this.modalEl.querySelector('#transferFromSelect');
    fromSel?.addEventListener('change', (e) => {
      this.draft.accountId = e.target.value;
      if (this.draft.toAccountId === this.draft.accountId) {
        this.draft.toAccountId = store.state.accounts.find(a => a.id !== this.draft.accountId)?.id || this.draft.accountId;
      }
      this.render();
    });

    const toSel = this.modalEl.querySelector('#transferToSelect');
    toSel?.addEventListener('change', (e) => {
      this.draft.toAccountId = e.target.value;
    });

    const feeInput = this.modalEl.querySelector('#transferFeeInput');
    feeInput?.addEventListener('input', (e) => {
      this.draft.fee = Math.max(0, Number(e.target.value) || 0);
    });

    this.modalEl.querySelectorAll('[data-calc]').forEach(btn => {
      btn.addEventListener('click', () => this.pressCalcKey(btn.getAttribute('data-calc')));
    });

    this.modalEl.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-action');
        if (act === 'close') this.close();
        else if (act === 'header-save' || act === 'calc-save') this.save(false);
        else if (act === 'calc-save-next') this.save(true);
        else if (act === 'set-type') {
          const nextType = btn.getAttribute('data-type');
          this.draft.type = nextType;
          if (nextType !== 'transfer') {
            this.draft.categoryId = store.getCategoriesByType(nextType)[0]?.id || this.draft.categoryId;
          }
          this.render();
        } else if (act === 'cat-group') {
          this.draft.categoryGroup = btn.getAttribute('data-group');
          this.render();
        } else if (act === 'pick-cat') {
          this.draft.categoryId = btn.getAttribute('data-cat-id');
          this.render();
        } else if (act === 'swap-transfer') {
          const tmp = this.draft.accountId;
          this.draft.accountId = this.draft.toAccountId;
          this.draft.toAccountId = tmp;
          this.render();
        } else if (act === 'delete-tx') {
          if (this.editingId) {
            this.openSubModal({
              title: 'Hapus Transaksi?',
              html: `
                <p style="margin:0 0 16px;font-size:14px;color:var(--text-sub);">Transaksi yang dihapus tidak bisa dikembalikan.</p>
                <div style="display:flex;gap:10px;">
                  <button type="button" class="btn-neutral" id="delTxNo" style="flex:1;">Batal</button>
                  <button type="button" class="btn-danger-solid" id="delTxYes" style="flex:1;">Ya, Hapus</button>
                </div>
              `,
              onBind: (body, closeSub) => {
                body.querySelector('#delTxNo').onclick = closeSub;
                body.querySelector('#delTxYes').onclick = () => {
                  store.deleteTransaction(this.editingId);
                  closeSub();
                  this.onToast('Transaksi dihapus');
                  this.close();
                  this.onSaved?.();
                };
              }
            });
          }
        } else if (act === 'pick-account') {
          this.openAccountPicker();
        } else if (act === 'pick-member') {
          this.openMemberPicker();
        } else if (act === 'pick-date') {
          this.openDatePicker();
        }
      });
    });
  }

  openAccountPicker() {
    this.openSubModal({
      title: 'Pilih Dompet / Akun',
      html: `
        <div class="menu-list">
          ${store.state.accounts.map(a => `
            <button type="button" class="menu-item-btn" data-pick-acc="${escapeHTML(a.id)}" style="${a.id === this.draft.accountId ? 'background:var(--primary-soft);' : ''}">
              <div class="menu-item-left">
                <span class="menu-item-icon">${icon(a.icon)}</span>
                <div>
                  <div class="menu-item-title">${escapeHTML(a.name)}</div>
                  <div class="menu-item-desc">${escapeHTML(a.currency)} • ${escapeHTML(a.note || 'Dompet')}</div>
                </div>
              </div>
              <span style="color:var(--primary);font-weight:800;">${a.id === this.draft.accountId ? '✓' : ''}</span>
            </button>
          `).join('')}
        </div>
      `,
      onBind: (body, closeSub) => {
        body.querySelectorAll('[data-pick-acc]').forEach(btn => {
          btn.addEventListener('click', () => {
            this.draft.accountId = btn.getAttribute('data-pick-acc');
            closeSub();
            this.render();
          });
        });
      }
    });
  }

  openMemberPicker() {
    this.openSubModal({
      title: 'Pilih Anggota / Tag',
      html: `
        <div class="menu-list">
          <button type="button" class="menu-item-btn" data-pick-mem="" style="${!this.draft.memberId ? 'background:var(--primary-soft);' : ''}">
            <div class="menu-item-left">
              <span class="menu-item-icon" style="font-size:18px;">—</span>
              <div class="menu-item-title">Tanpa Anggota</div>
            </div>
            <span style="color:var(--primary);font-weight:800;">${!this.draft.memberId ? '✓' : ''}</span>
          </button>
          ${store.state.members.map(m => `
            <button type="button" class="menu-item-btn" data-pick-mem="${escapeHTML(m.id)}" style="${m.id === this.draft.memberId ? 'background:var(--primary-soft);' : ''}">
              <div class="menu-item-left">
                <span class="menu-item-icon" style="font-size:20px;">${escapeHTML(m.emoji)}</span>
                <div class="menu-item-title">${escapeHTML(m.name)}</div>
              </div>
              <span style="color:var(--primary);font-weight:800;">${m.id === this.draft.memberId ? '✓' : ''}</span>
            </button>
          `).join('')}
        </div>
      `,
      onBind: (body, closeSub) => {
        body.querySelectorAll('[data-pick-mem]').forEach(btn => {
          btn.addEventListener('click', () => {
            this.draft.memberId = btn.getAttribute('data-pick-mem') || null;
            closeSub();
            this.render();
          });
        });
      }
    });
  }

  openDatePicker() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    this.openSubModal({
      title: 'Pilih Tanggal Transaksi',
      html: `
        <div style="display:flex;gap:8px;margin-bottom:14px;">
          <button type="button" class="btn-soft" id="btnDateToday" style="flex:1;">Hari Ini</button>
          <button type="button" class="btn-soft" id="btnDateYesterday" style="flex:1;">Kemarin</button>
        </div>
        <div class="form-group">
          <label class="form-label" for="txDatePickerInput">Tanggal Kustom</label>
          <input type="date" id="txDatePickerInput" class="form-input" value="${escapeHTML(this.draft.date)}" />
        </div>
        <button type="button" class="btn-primary" id="btnDateConfirm" style="width:100%;">Terapkan Tanggal</button>
      `,
      onBind: (body, closeSub) => {
        const input = body.querySelector('#txDatePickerInput');
        body.querySelector('#btnDateToday').onclick = () => {
          this.draft.date = todayISO();
          closeSub();
          this.render();
        };
        body.querySelector('#btnDateYesterday').onclick = () => {
          this.draft.date = yISO;
          closeSub();
          this.render();
        };
        body.querySelector('#btnDateConfirm').onclick = () => {
          if (input.value) this.draft.date = input.value;
          closeSub();
          this.render();
        };
      }
    });
  }
}

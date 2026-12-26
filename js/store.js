/**
 * win-money — Offline-First Multi-User State Store
 * Features:
 * - Isolated per-user LocalStorage namespace (`win_money_data_<userId>`)
 * - Customizable owner name (no hardcoded person names)
 * - Accurate multi-currency conversion (IDR base normalization)
 * - Strict schema & XSS/prototype-pollution sanitization on JSON import
 * - Referential integrity on delete (books, accounts, categories)
 */

import { ICONS } from './icons.js';
import { supabaseRpc } from './supabase.js';
import { auth } from './auth.js';

const DATA_PREFIX = 'win_money_data_v1_';

export const CURRENCIES = {
  IDR: { code: 'IDR', symbol: 'Rp', rate: 1.0, decimals: 0 },
  USD: { code: 'USD', symbol: '$', rate: 16200, decimals: 2 },
  SGD: { code: 'SGD', symbol: 'S$', rate: 12000, decimals: 2 },
  MYR: { code: 'MYR', symbol: 'RM', rate: 3650, decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', rate: 106, decimals: 0 }
};

export const THEMES = [
  { id: 'sakura', name: 'Pink Sakura', color: '#EC558F' },
  { id: 'matcha', name: 'Hijau Matcha', color: '#4BAE7A' },
  { id: 'sky', name: 'Biru Langit', color: '#4A9AE8' },
  { id: 'lavender', name: 'Ungu Lavender', color: '#9370DB' },
  { id: 'peach', name: 'Oranye Persik', color: '#F0825B' },
  { id: 'dark-rose', name: 'Mode Gelap', color: '#6E2646' }
];

export const ACCOUNT_GROUPS = [
  { id: 'cash', label: 'Tunai', isDebt: false, icon: 'wallet-cash' },
  { id: 'bank', label: 'Rekening Bank', isDebt: false, icon: 'wallet-bank' },
  { id: 'ewallet', label: 'E-Wallet', isDebt: false, icon: 'wallet-ewallet' },
  { id: 'savings', label: 'Tabungan & Investasi', isDebt: false, icon: 'wallet-piggy' },
  { id: 'debt', label: 'Kartu Kredit / Hutang', isDebt: true, icon: 'wallet-debt' }
];

export function createDefaultCategories() {
  return [
    { id: 'cat-food', name: 'Makanan', type: 'expense', icon: 'food', color: '#69C779', group: 'recommended' },
    { id: 'cat-bill', name: 'Tagihan', type: 'expense', icon: 'bill', color: '#E4B84A', group: 'recommended' },
    { id: 'cat-snack', name: 'Jajan', type: 'expense', icon: 'snack', color: '#B07CE6', group: 'recommended' },
    { id: 'cat-transport', name: 'Transportasi', type: 'expense', icon: 'transport', color: '#F59B4B', group: 'recommended' },
    { id: 'cat-medical', name: 'Medis', type: 'expense', icon: 'medical', color: '#F26B8A', group: 'recommended' },
    { id: 'cat-gift', name: 'Hadiah', type: 'expense', icon: 'gift', color: '#5CBCE2', group: 'recommended' },
    { id: 'cat-shopping', name: 'Belanja', type: 'expense', icon: 'shopping', color: '#5CA4E6', group: 'recommended' },
    { id: 'cat-kids', name: 'Anak', type: 'expense', icon: 'baby', color: '#EA75A9', group: 'recommended' },
    { id: 'cat-beauty', name: 'Perawatan', type: 'expense', icon: 'beauty', color: '#9D83DE', group: 'recommended' },
    { id: 'cat-clothes', name: 'Pakaian', type: 'expense', icon: 'clothes', color: '#F28B6B', group: 'recommended' },
    { id: 'cat-arisan', name: 'Arisan', type: 'expense', icon: 'arisan', color: '#C49A6C', group: 'recommended' },
    { id: 'cat-installment', name: 'Angsuran', type: 'expense', icon: 'installment', color: '#F5856B', group: 'ungrouped' },
    { id: 'cat-electricity', name: 'Listrik', type: 'expense', icon: 'electricity', color: '#39C2A7', group: 'ungrouped' },
    { id: 'cat-other', name: 'Lainnya', type: 'expense', icon: 'other', color: '#6997E3', group: 'recommended' },

    { id: 'cat-salary', name: 'Gaji', type: 'income', icon: 'salary', color: '#45A849', group: 'recommended' },
    { id: 'cat-bonus', name: 'Bonus', type: 'income', icon: 'bonus', color: '#F2B84B', group: 'recommended' },
    { id: 'cat-invest', name: 'Investasi', type: 'income', icon: 'invest', color: '#39C2A7', group: 'recommended' },
    { id: 'cat-business', name: 'Usaha', type: 'income', icon: 'business', color: '#5CA4E6', group: 'recommended' },
    { id: 'cat-angpao', name: 'Hadiah Masuk', type: 'income', icon: 'angpao', color: '#F26B8A', group: 'recommended' },
    { id: 'cat-inc-other', name: 'Lainnya', type: 'income', icon: 'other', color: '#9D83DE', group: 'recommended' }
  ];
}

export function toBaseIDR(amount, currency = 'IDR') {
  const cur = CURRENCIES[currency] || CURRENCIES.IDR;
  return (Number(amount) || 0) * cur.rate;
}

export function fromBaseIDR(amountIDR, targetCurrency = 'IDR') {
  const cur = CURRENCIES[targetCurrency] || CURRENCIES.IDR;
  return (Number(amountIDR) || 0) / cur.rate;
}

function createFreshState(ownerName = 'Pemilik') {
  const safeName = String(ownerName || 'Pemilik').trim() || 'Pemilik';
  const curMonth = todayISO().slice(0, 7);
  return {
    settings: {
      theme: 'sakura',
      currency: 'IDR',
      hideBalances: false,
      compactMode: false,
      activeTab: 'ledger',
      activeBookId: 'book-main',
      selectedMonth: curMonth,
      walletSort: 'group'
    },
    books: [
      { id: 'book-main', name: 'Keuangan', icon: 'nav-ledger' }
    ],
    accounts: [
      { id: 'acc-primary', name: safeName, group: 'cash', currency: 'IDR', initialBalance: 0, icon: 'wallet-cash', note: '' },
      { id: 'acc-bank', name: 'Tabungan Bank', group: 'bank', currency: 'IDR', initialBalance: 0, icon: 'wallet-bank', note: '' }
    ],
    members: [
      { id: 'mem-owner', name: safeName, emoji: '😊' },
      { id: 'mem-family', name: 'Keluarga', emoji: '🏡' }
    ],
    categories: createDefaultCategories(),
    budgets: {
      monthlyLimit: 0,
      byCategory: {}
    },
    recurring: [],
    savingsGoals: [],
    transactions: []
  };
}

function createSeedState(ownerName = 'Win') {
  const safeName = String(ownerName || 'Win').trim() || 'Win';
  const curMonth = todayISO().slice(0, 7);
  const [y, m] = curMonth.split('-').map(Number);
  const prevDate = new Date(y, m - 2, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  return {
    settings: {
      theme: 'sakura',
      currency: 'IDR',
      hideBalances: false,
      compactMode: false,
      activeTab: 'ledger',
      activeBookId: 'book-main',
      selectedMonth: curMonth,
      walletSort: 'group'
    },
    books: [
      { id: 'book-main', name: 'Keuangan', icon: 'nav-ledger' },
      { id: 'book-travel', name: 'Liburan', icon: 'gift' }
    ],
    accounts: [
      { id: 'acc-primary', name: safeName, group: 'cash', currency: 'IDR', initialBalance: 2450000, icon: 'wallet-cash', note: '' },
      { id: 'acc-bank', name: 'Tabungan Bank', group: 'bank', currency: 'IDR', initialBalance: 8500000, icon: 'wallet-bank', note: '' },
      { id: 'acc-ewallet', name: 'E-Wallet', group: 'ewallet', currency: 'IDR', initialBalance: 650000, icon: 'wallet-ewallet', note: '' }
    ],
    members: [
      { id: 'mem-owner', name: safeName, emoji: '😊' },
      { id: 'mem-partner', name: 'Pasangan', emoji: '🎀' },
      { id: 'mem-kid', name: 'Anak', emoji: '👶' },
      { id: 'mem-family', name: 'Keluarga', emoji: '🏡' }
    ],
    categories: createDefaultCategories(),
    budgets: {
      monthlyLimit: 9000000,
      byCategory: {
        'cat-shopping': 2000000,
        'cat-food': 1500000,
        'cat-bill': 1000000,
        'cat-snack': 800000,
        'cat-electricity': 600000
      }
    },
    recurring: [
      { id: 'rec-1', title: 'Angsuran Rumah', type: 'expense', amount: 1200000, categoryId: 'cat-installment', accountId: 'acc-primary', dayOfMonth: 5 },
      { id: 'rec-2', title: 'Token Listrik PLN', type: 'expense', amount: 497195, categoryId: 'cat-electricity', accountId: 'acc-primary', dayOfMonth: 10 },
      { id: 'rec-3', title: 'Gaji Bulanan', type: 'income', amount: 9500000, categoryId: 'cat-salary', accountId: 'acc-primary', dayOfMonth: 1 }
    ],
    savingsGoals: [
      { id: 'goal-1', name: 'Dana Darurat Keluarga', target: 25000000, saved: 12500000, icon: 'wallet-piggy' },
      { id: 'goal-2', name: 'Dana Pendidikan', target: 15000000, saved: 6200000, icon: 'baby' }
    ],
    transactions: [
      // Expense items totaling Rp8,159,420
      { id: 'tx-1', bookId: 'book-main', type: 'expense', amount: 138000, currency: 'IDR', categoryId: 'cat-gift', accountId: 'acc-primary', memberId: 'mem-partner', date: `${curMonth}-21`, note: 'Kado & baju keluarga' },
      { id: 'tx-2', bookId: 'book-main', type: 'expense', amount: 110000, currency: 'IDR', categoryId: 'cat-bill', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-20`, note: 'Ganti oli kendaraan' },
      { id: 'tx-3', bookId: 'book-main', type: 'expense', amount: 70000, currency: 'IDR', categoryId: 'cat-medical', accountId: 'acc-primary', memberId: 'mem-kid', date: `${curMonth}-17`, note: 'Vitamin & suplemen' },
      { id: 'tx-4', bookId: 'book-main', type: 'expense', amount: 110000, currency: 'IDR', categoryId: 'cat-food', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-17`, note: 'Makan malam keluarga' },
      { id: 'tx-5', bookId: 'book-main', type: 'expense', amount: 1890000, currency: 'IDR', categoryId: 'cat-shopping', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-15`, note: 'Belanja bulanan supermarket' },
      { id: 'tx-6', bookId: 'book-main', type: 'expense', amount: 1200000, currency: 'IDR', categoryId: 'cat-installment', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-14`, note: 'Cicilan bulanan' },
      { id: 'tx-7', bookId: 'book-main', type: 'expense', amount: 757000, currency: 'IDR', categoryId: 'cat-bill', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-12`, note: 'Internet & PDAM' },
      { id: 'tx-8', bookId: 'book-main', type: 'expense', amount: 750000, currency: 'IDR', categoryId: 'cat-snack', accountId: 'acc-primary', memberId: 'mem-partner', date: `${curMonth}-11`, note: 'Kopi, kue & jajan mingguan' },
      { id: 'tx-9', bookId: 'book-main', type: 'expense', amount: 497195, currency: 'IDR', categoryId: 'cat-electricity', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-10`, note: 'Token listrik rumah' },
      { id: 'tx-10', bookId: 'book-main', type: 'expense', amount: 432000, currency: 'IDR', categoryId: 'cat-other', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-09`, note: 'Keperluan rumah tangga' },
      { id: 'tx-11', bookId: 'book-main', type: 'expense', amount: 420000, currency: 'IDR', categoryId: 'cat-kids', accountId: 'acc-primary', memberId: 'mem-kid', date: `${curMonth}-08`, note: 'Keperluan anak' },
      { id: 'tx-12', bookId: 'book-main', type: 'expense', amount: 390000, currency: 'IDR', categoryId: 'cat-food', accountId: 'acc-primary', memberId: 'mem-family', date: `${curMonth}-06`, note: 'Lauk & sayur pasar' },
      { id: 'tx-13', bookId: 'book-main', type: 'expense', amount: 320000, currency: 'IDR', categoryId: 'cat-transport', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-05`, note: 'Bensin Pertamax' },
      { id: 'tx-14', bookId: 'book-main', type: 'expense', amount: 300000, currency: 'IDR', categoryId: 'cat-arisan', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-04`, note: 'Arisan RT bulanan' },
      { id: 'tx-15', bookId: 'book-main', type: 'expense', amount: 285225, currency: 'IDR', categoryId: 'cat-medical', accountId: 'acc-primary', memberId: 'mem-kid', date: `${curMonth}-03`, note: 'Kontrol klinik & vitamin' },
      { id: 'tx-16', bookId: 'book-main', type: 'expense', amount: 260000, currency: 'IDR', categoryId: 'cat-beauty', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-02`, note: 'Skincare & perawatan' },
      { id: 'tx-17', bookId: 'book-main', type: 'expense', amount: 230000, currency: 'IDR', categoryId: 'cat-clothes', accountId: 'acc-primary', memberId: 'mem-partner', date: `${curMonth}-02`, note: 'Kaos santai rumah' },

      // Income items totaling Rp11,915,123
      { id: 'tx-18', bookId: 'book-main', type: 'income', amount: 9500000, currency: 'IDR', categoryId: 'cat-salary', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-01`, note: 'Gaji Bulanan' },
      { id: 'tx-19', bookId: 'book-main', type: 'income', amount: 2415123, currency: 'IDR', categoryId: 'cat-bonus', accountId: 'acc-primary', memberId: 'mem-owner', date: `${curMonth}-16`, note: 'Insentif akhir bulan' },

      // Previous month sample
      { id: 'tx-20', bookId: 'book-main', type: 'income', amount: 9200000, currency: 'IDR', categoryId: 'cat-salary', accountId: 'acc-primary', memberId: 'mem-owner', date: `${prevMonth}-01`, note: 'Gaji Bulan Lalu' },
      { id: 'tx-21', bookId: 'book-main', type: 'expense', amount: 1450000, currency: 'IDR', categoryId: 'cat-shopping', accountId: 'acc-primary', memberId: 'mem-family', date: `${prevMonth}-18`, note: 'Belanja kebutuhan dapur' },
      { id: 'tx-22', bookId: 'book-main', type: 'expense', amount: 1200000, currency: 'IDR', categoryId: 'cat-installment', accountId: 'acc-primary', memberId: 'mem-family', date: `${prevMonth}-14`, note: 'Cicilan bulanan' },
      { id: 'tx-23', bookId: 'book-main', type: 'expense', amount: 520000, currency: 'IDR', categoryId: 'cat-food', accountId: 'acc-primary', memberId: 'mem-family', date: `${prevMonth}-09`, note: 'Makan bersama akhir pekan' }
    ]
  };
}

// Strict sanitization against XSS attributes, invalid types, and prototype pollution
function stripDangerousKeys(obj) {
  if (Array.isArray(obj)) return obj.map(stripDangerousKeys);
  if (obj && typeof obj === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      clean[k] = stripDangerousKeys(v);
    }
    return clean;
  }
  return obj;
}

export function safeHexColor(color, fallback = '#EC558F') {
  return /^#[0-9a-fA-F]{3,8}$/.test(String(color || '')) ? String(color) : fallback;
}

export function safeIconName(name, fallback = 'other') {
  return Object.prototype.hasOwnProperty.call(ICONS, name) ? name : fallback;
}

function safeISODate(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? String(d) : todayISO();
}

function safeAmount(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, -1e13), 1e13) : 0;
}

function sanitizeState(raw, fallbackName = 'Pemilik') {
  const cleaned = stripDangerousKeys(raw);
  if (!cleaned || typeof cleaned !== 'object') {
    throw new Error('Struktur data tidak valid.');
  }

  const base = createFreshState(fallbackName);
  const s = cleaned.settings && typeof cleaned.settings === 'object' ? cleaned.settings : {};
  const validThemes = THEMES.map(t => t.id);

  const books = Array.isArray(cleaned.books) && cleaned.books.length > 0
    ? cleaned.books.slice(0, 30).map((b, i) => ({
        id: String(b.id || `book-${i}`),
        name: String(b.name || 'Buku Kas').trim().slice(0, 40) || 'Buku Kas',
        icon: safeIconName(b.icon, 'nav-ledger')
      }))
    : base.books;

  const validGroupIds = ACCOUNT_GROUPS.map(g => g.id);
  const accounts = Array.isArray(cleaned.accounts) && cleaned.accounts.length > 0
    ? cleaned.accounts.slice(0, 50).map((a, i) => ({
        id: String(a.id || `acc-${i}`),
        name: String(a.name || 'Dompet').trim().slice(0, 40) || 'Dompet',
        group: validGroupIds.includes(a.group) ? a.group : 'cash',
        currency: CURRENCIES[a.currency] ? a.currency : 'IDR',
        initialBalance: safeAmount(a.initialBalance),
        icon: safeIconName(a.icon, 'wallet-cash'),
        note: String(a.note || '').trim().slice(0, 100)
      }))
    : base.accounts;

  const categories = Array.isArray(cleaned.categories) && cleaned.categories.length > 0
    ? cleaned.categories.slice(0, 100).map((c, i) => ({
        id: String(c.id || `cat-${i}`),
        name: String(c.name || 'Kategori').trim().slice(0, 40) || 'Kategori',
        type: c.type === 'income' ? 'income' : 'expense',
        icon: safeIconName(c.icon, 'other'),
        color: safeHexColor(c.color, '#EC558F'),
        group: c.group === 'ungrouped' ? 'ungrouped' : 'recommended'
      }))
    : base.categories;

  if (!categories.some(c => c.type === 'expense')) {
    categories.push({ id: 'cat-other', name: 'Lainnya', type: 'expense', icon: 'other', color: '#6997E3', group: 'recommended' });
  }
  if (!categories.some(c => c.type === 'income')) {
    categories.push({ id: 'cat-inc-other', name: 'Lainnya', type: 'income', icon: 'other', color: '#45A849', group: 'recommended' });
  }

  const members = Array.isArray(cleaned.members)
    ? cleaned.members.slice(0, 50).map((m, i) => ({
        id: String(m.id || `mem-${i}`),
        name: String(m.name || 'Anggota').trim().slice(0, 30) || 'Anggota',
        emoji: String(m.emoji || '😊').slice(0, 4)
      }))
    : base.members;

  const bookIds = new Set(books.map(b => b.id));
  const accIds = new Set(accounts.map(a => a.id));
  const accById = new Map(accounts.map(a => [a.id, a]));

  const transactions = Array.isArray(cleaned.transactions)
    ? cleaned.transactions.slice(0, 20000).map((t, i) => {
        const type = ['expense', 'income', 'transfer'].includes(t.type) ? t.type : 'expense';
        const accId = accIds.has(t.accountId) ? t.accountId : accounts[0].id;
        const acc = accById.get(accId);
        return {
          id: String(t.id || `tx-${i}`),
          bookId: bookIds.has(t.bookId) ? t.bookId : books[0].id,
          type,
          amount: Math.abs(safeAmount(t.amount)),
          currency: CURRENCIES[t.currency] ? t.currency : (acc?.currency || 'IDR'),
          categoryId: type === 'transfer' ? null : (t.categoryId ? String(t.categoryId) : null),
          accountId: accId,
          toAccountId: type === 'transfer' && accIds.has(t.toAccountId) ? t.toAccountId : null,
          fee: Math.max(0, safeAmount(t.fee)),
          memberId: t.memberId ? String(t.memberId) : null,
          date: safeISODate(t.date),
          note: String(t.note || '').trim().slice(0, 160)
        };
      })
    : [];

  const rawBudgets = cleaned.budgets && typeof cleaned.budgets === 'object' ? cleaned.budgets : {};
  const byCategory = {};
  if (rawBudgets.byCategory && typeof rawBudgets.byCategory === 'object') {
    for (const [k, v] of Object.entries(rawBudgets.byCategory)) {
      const amt = Math.max(0, safeAmount(v));
      if (amt > 0) byCategory[String(k)] = amt;
    }
  }

  const recurring = Array.isArray(cleaned.recurring)
    ? cleaned.recurring.slice(0, 100).map((r, i) => ({
        id: String(r.id || `rec-${i}`),
        title: String(r.title || 'Tagihan').trim().slice(0, 60),
        type: r.type === 'income' ? 'income' : 'expense',
        amount: Math.abs(safeAmount(r.amount)),
        categoryId: String(r.categoryId || 'cat-bill'),
        accountId: accIds.has(r.accountId) ? r.accountId : accounts[0].id,
        dayOfMonth: Math.min(Math.max(parseInt(r.dayOfMonth, 10) || 1, 1), 28)
      }))
    : [];

  const savingsGoals = Array.isArray(cleaned.savingsGoals)
    ? cleaned.savingsGoals.slice(0, 50).map((g, i) => ({
        id: String(g.id || `goal-${i}`),
        name: String(g.name || 'Target').trim().slice(0, 60),
        target: Math.max(1, Math.abs(safeAmount(g.target))),
        saved: Math.max(0, safeAmount(g.saved)),
        icon: safeIconName(g.icon, 'wallet-piggy')
      }))
    : [];

  return {
    settings: {
      theme: validThemes.includes(s.theme) ? s.theme : 'sakura',
      currency: CURRENCIES[s.currency] ? s.currency : 'IDR',
      hideBalances: Boolean(s.hideBalances),
      compactMode: Boolean(s.compactMode),
      activeTab: ['ledger', 'wallet', 'analysis', 'more', 'admin'].includes(s.activeTab) ? s.activeTab : 'ledger',
      activeBookId: bookIds.has(s.activeBookId) ? s.activeBookId : books[0].id,
      selectedMonth: /^\d{4}-\d{2}$/.test(String(s.selectedMonth || '')) ? String(s.selectedMonth) : todayISO().slice(0, 7),
      walletSort: ['group', 'balance', 'name'].includes(s.walletSort) ? s.walletSort : 'group'
    },
    books,
    accounts,
    members,
    categories,
    budgets: {
      monthlyLimit: Math.max(0, safeAmount(rawBudgets.monthlyLimit)),
      byCategory
    },
    recurring,
    savingsGoals,
    transactions
  };
}

class WinMoneyStore {
  constructor() {
    this.userId = null;
    this.ownerName = 'Pemilik';
    this.state = createFreshState('Pemilik');
    this.listeners = new Set();
    this.syncTimer = null;
    this.pendingCloudSave = false;
  }

  storageKey(userId = this.userId) {
    return `${DATA_PREFIX}${userId || 'guest'}`;
  }

  loadForUser(user, { remoteState = null, withDemoData = false } = {}) {
    this.userId = user.id;
    this.ownerName = user.displayName || 'Pemilik';
    this.isDemoUser = Boolean(user.isDemo);

    // Demo users always get a fresh pristine showcase sandbox so clients never see leftover test edits
    if (this.isDemoUser) {
      this.state = createSeedState(this.ownerName);
      this.notify();
      return;
    }

    let initializedFromRemote = false;

    if (remoteState && typeof remoteState === 'object' && Array.isArray(remoteState.transactions)) {
      try {
        this.state = sanitizeState(remoteState, this.ownerName);
        initializedFromRemote = true;
      } catch (e) {
        console.warn('State cloud tidak valid, fallback ke lokal/awal:', e);
      }
    }

    if (!initializedFromRemote) {
      const key = this.storageKey(user.id);
      let loadedLocal = false;
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.state = sanitizeState(parsed, this.ownerName);
          loadedLocal = true;
        }
      } catch (e) {
        console.warn('Data lokal korup, membuat ulang state bersih:', e);
      }

      if (!loadedLocal) {
        this.state = withDemoData
          ? createSeedState(this.ownerName)
          : createFreshState(this.ownerName);
      }
      this.saveRaw();
      this.flushCloudSave();
      this.notify();
      return;
    }

    this.saveRaw();
    this.notify();
  }

  async flushCloudSave() {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    if (!this.userId || this.isDemoUser) return;
    const token = auth.getToken();
    if (!token) return;
    this.pendingCloudSave = false;
    try {
      await supabaseRpc('wm_save_state', {
        p_token: token,
        p_state: this.state
      });
    } catch (e) {
      console.warn('Sinkronisasi cloud tertunda:', e.message);
    }
  }

  scheduleCloudSave() {
    if (!this.userId || this.isDemoUser) return;
    this.pendingCloudSave = true;
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => {
      this.flushCloudSave();
    }, 350);
  }

  unload() {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    this.pendingCloudSave = false;
    this.userId = null;
    this.isDemoUser = false;
    this.ownerName = 'Pemilik';
    this.state = createFreshState('Pemilik');
  }

  syncOwnerName(oldName, newName, { renamePrimaryWallet = true, renamePrimaryMember = true } = {}) {
    this.ownerName = newName;
    if (renamePrimaryWallet) {
      const acc = this.state.accounts.find(a => a.id === 'acc-primary' || a.name === oldName);
      if (acc) acc.name = newName;
    }
    if (renamePrimaryMember) {
      const mem = this.state.members.find(m => m.id === 'mem-owner' || m.name === oldName);
      if (mem) mem.name = newName;
    }
    this.save();
  }

  saveRaw() {
    if (!this.userId || this.isDemoUser) return;
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(this.state));
    } catch (e) {
      console.warn('Gagal menyimpan localStorage:', e);
    }
  }

  save() {
    this.saveRaw();
    this.scheduleCloudSave();
    this.notify();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach(fn => fn(this.state));
  }

  uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // ---- Settings ----
  updateSettings(patch) {
    Object.assign(this.state.settings, patch);
    this.save();
  }

  shiftMonth(delta) {
    const [y, m] = this.state.settings.selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.updateSettings({ selectedMonth: next });
  }

  // ---- Books (Buku Kas) ----
  getActiveBook() {
    return this.state.books.find(b => b.id === this.state.settings.activeBookId) || this.state.books[0];
  }

  addBook({ name, icon = 'nav-ledger' }) {
    const clean = String(name || '').trim().slice(0, 40);
    if (!clean) throw new Error('Nama buku kas tidak boleh kosong.');
    const book = { id: this.uid('book'), name: clean, icon: safeIconName(icon, 'nav-ledger') };
    this.state.books.push(book);
    this.state.settings.activeBookId = book.id;
    this.save();
    return book;
  }

  deleteBook(bookId) {
    if (this.state.books.length <= 1) return false;
    this.state.books = this.state.books.filter(b => b.id !== bookId);
    this.state.transactions = this.state.transactions.filter(t => t.bookId !== bookId);
    if (this.state.settings.activeBookId === bookId) {
      this.state.settings.activeBookId = this.state.books[0].id;
    }
    this.save();
    return true;
  }

  // ---- Accounts (Dompet) ----
  getAccountById(id) {
    return this.state.accounts.find(a => a.id === id);
  }

  getAccountTxDelta(accountId) {
    const acc = this.getAccountById(accountId);
    if (!acc) return 0;
    let delta = 0;
    for (const tx of this.state.transactions) {
      const txCur = tx.currency || acc.currency || 'IDR';
      if (tx.type === 'income' && tx.accountId === accountId) {
        delta += fromBaseIDR(toBaseIDR(tx.amount, txCur), acc.currency);
      } else if (tx.type === 'expense' && tx.accountId === accountId) {
        delta -= fromBaseIDR(toBaseIDR(tx.amount, txCur), acc.currency);
      } else if (tx.type === 'transfer') {
        if (tx.accountId === accountId) {
          delta -= fromBaseIDR(toBaseIDR((Number(tx.amount) || 0) + (Number(tx.fee) || 0), txCur), acc.currency);
        }
        if (tx.toAccountId === accountId) {
          delta += fromBaseIDR(toBaseIDR(tx.amount, txCur), acc.currency);
        }
      }
    }
    return delta;
  }

  getAccountBalance(accountId) {
    const acc = this.getAccountById(accountId);
    if (!acc) return 0;
    return (Number(acc.initialBalance) || 0) + this.getAccountTxDelta(accountId);
  }

  /**
   * Returns Wallet totals normalized in Base IDR so formatMoney() can accurately convert to any display currency.
   */
  getWalletTotalsIDR() {
    let assets = 0;
    let debt = 0;
    for (const acc of this.state.accounts) {
      const balIDR = toBaseIDR(this.getAccountBalance(acc.id), acc.currency);
      const groupObj = ACCOUNT_GROUPS.find(g => g.id === acc.group);
      if (groupObj && groupObj.isDebt) {
        debt += Math.abs(balIDR);
      } else {
        assets += balIDR;
      }
    }
    return { assets, debt, netWorth: assets - debt };
  }

  addAccount(data) {
    const name = String(data.name || '').trim().slice(0, 40);
    if (!name) throw new Error('Nama dompet wajib diisi.');
    const group = ACCOUNT_GROUPS.some(g => g.id === data.group) ? data.group : 'cash';
    const acc = {
      id: this.uid('acc'),
      name,
      group,
      currency: CURRENCIES[data.currency] ? data.currency : 'IDR',
      initialBalance: safeAmount(data.initialBalance),
      icon: safeIconName(data.icon, ACCOUNT_GROUPS.find(g => g.id === group)?.icon || 'wallet-cash'),
      note: String(data.note || '').trim().slice(0, 100)
    };
    this.state.accounts.push(acc);
    this.save();
    return acc;
  }

  updateAccount(id, patch) {
    const acc = this.getAccountById(id);
    if (!acc) return;
    if (patch.desiredBalance !== undefined) {
      const delta = this.getAccountTxDelta(id);
      acc.initialBalance = safeAmount(patch.desiredBalance) - delta;
      delete patch.desiredBalance;
    }
    if (patch.name !== undefined) acc.name = String(patch.name).trim().slice(0, 40) || acc.name;
    if (patch.group !== undefined && ACCOUNT_GROUPS.some(g => g.id === patch.group)) acc.group = patch.group;
    if (patch.currency !== undefined && CURRENCIES[patch.currency]) acc.currency = patch.currency;
    if (patch.icon !== undefined) acc.icon = safeIconName(patch.icon, acc.icon);
    if (patch.note !== undefined) acc.note = String(patch.note).trim().slice(0, 100);
    this.save();
  }

  deleteAccount(id) {
    if (this.state.accounts.length <= 1) return false;
    const fallback = this.state.accounts.find(a => a.id !== id);
    // Reassign orphaned transactions so financial history stays intact
    for (const tx of this.state.transactions) {
      if (tx.accountId === id) tx.accountId = fallback.id;
      if (tx.toAccountId === id) tx.toAccountId = fallback.id;
    }
    this.state.recurring.forEach(r => {
      if (r.accountId === id) r.accountId = fallback.id;
    });
    this.state.accounts = this.state.accounts.filter(a => a.id !== id);
    this.save();
    return true;
  }

  // ---- Categories & Members ----
  getCategoryById(id) {
    return this.state.categories.find(c => c.id === id);
  }

  getCategoriesByType(type) {
    return this.state.categories.filter(c => c.type === type);
  }

  addCategory({ name, type, icon, color, group = 'recommended' }) {
    const clean = String(name || '').trim().slice(0, 40);
    if (!clean) throw new Error('Nama kategori wajib diisi.');
    const cat = {
      id: this.uid('cat'),
      name: clean,
      type: type === 'income' ? 'income' : 'expense',
      icon: safeIconName(icon, 'other'),
      color: safeHexColor(color, '#EC558F'),
      group
    };
    this.state.categories.push(cat);
    this.save();
    return cat;
  }

  deleteCategory(id) {
    const target = this.getCategoryById(id);
    if (!target) return false;
    const sameType = this.getCategoriesByType(target.type);
    if (sameType.length <= 1) return false; // Always keep at least 1 category per type
    const fallback = sameType.find(c => c.id !== id && c.name.toLowerCase() === 'lainnya') || sameType.find(c => c.id !== id);
    for (const tx of this.state.transactions) {
      if (tx.categoryId === id) tx.categoryId = fallback.id;
    }
    delete this.state.budgets.byCategory[id];
    this.state.categories = this.state.categories.filter(c => c.id !== id);
    this.save();
    return true;
  }

  getMemberById(id) {
    return this.state.members.find(m => m.id === id);
  }

  addMember({ name, emoji = '😊' }) {
    const clean = String(name || '').trim().slice(0, 30);
    if (!clean) throw new Error('Nama anggota wajib diisi.');
    const mem = { id: this.uid('mem'), name: clean, emoji: String(emoji || '😊').slice(0, 4) };
    this.state.members.push(mem);
    this.save();
    return mem;
  }

  updateMember(id, { name, emoji }) {
    const m = this.getMemberById(id);
    if (!m) return;
    if (name) m.name = String(name).trim().slice(0, 30) || m.name;
    if (emoji) m.emoji = String(emoji).trim().slice(0, 4) || m.emoji;
    this.save();
  }

  deleteMember(id) {
    for (const tx of this.state.transactions) {
      if (tx.memberId === id) tx.memberId = null;
    }
    this.state.members = this.state.members.filter(m => m.id !== id);
    this.save();
  }

  // ---- Transactions ----
  getTxAmountIDR(tx) {
    const acc = this.getAccountById(tx.accountId);
    const cur = tx.currency || acc?.currency || 'IDR';
    return toBaseIDR(tx.amount, cur);
  }

  addTransaction(tx) {
    const accId = tx.accountId || this.state.accounts[0]?.id;
    const acc = this.getAccountById(accId);
    const item = {
      id: this.uid('tx'),
      bookId: tx.bookId || this.state.settings.activeBookId,
      type: ['expense', 'income', 'transfer'].includes(tx.type) ? tx.type : 'expense',
      amount: Math.abs(safeAmount(tx.amount)),
      currency: acc?.currency || 'IDR',
      categoryId: tx.type === 'transfer' ? null : (tx.categoryId || null),
      accountId: accId,
      toAccountId: tx.type === 'transfer' ? (tx.toAccountId || null) : null,
      fee: tx.type === 'transfer' ? Math.max(0, safeAmount(tx.fee)) : 0,
      memberId: tx.memberId || null,
      date: safeISODate(tx.date),
      note: String(tx.note || '').trim().slice(0, 160)
    };
    this.state.transactions.unshift(item);
    this.save();
    return item;
  }

  updateTransaction(id, patch) {
    const idx = this.state.transactions.findIndex(t => t.id === id);
    if (idx === -1) return;
    const nextAccId = patch.accountId || this.state.transactions[idx].accountId;
    const acc = this.getAccountById(nextAccId);
    this.state.transactions[idx] = {
      ...this.state.transactions[idx],
      ...patch,
      amount: Math.abs(safeAmount(patch.amount ?? this.state.transactions[idx].amount)),
      currency: acc?.currency || this.state.transactions[idx].currency || 'IDR',
      date: safeISODate(patch.date ?? this.state.transactions[idx].date),
      note: String(patch.note ?? this.state.transactions[idx].note).trim().slice(0, 160)
    };
    this.save();
  }

  deleteTransaction(id) {
    this.state.transactions = this.state.transactions.filter(t => t.id !== id);
    this.save();
  }

  getMonthTransactions(monthStr = this.state.settings.selectedMonth, bookId = this.state.settings.activeBookId) {
    return this.state.transactions
      .filter(t => t.bookId === bookId && t.date.startsWith(monthStr))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  /**
   * Returns monthly summary normalized in Base IDR.
   */
  getMonthSummaryIDR(monthStr = this.state.settings.selectedMonth, bookId = this.state.settings.activeBookId) {
    const list = this.getMonthTransactions(monthStr, bookId);
    let expense = 0;
    let income = 0;
    for (const t of list) {
      const idr = this.getTxAmountIDR(t);
      if (t.type === 'expense') expense += idr;
      if (t.type === 'income') income += idr;
    }
    return { expense, income, balance: income - expense, count: list.length };
  }

  // ---- Budgets, Recurring, Savings ----
  setMonthlyBudget(amountIDR) {
    this.state.budgets.monthlyLimit = Math.max(0, safeAmount(amountIDR));
    this.save();
  }

  setCategoryBudget(categoryId, amountIDR) {
    const val = Math.max(0, safeAmount(amountIDR));
    if (val === 0) delete this.state.budgets.byCategory[categoryId];
    else this.state.budgets.byCategory[categoryId] = val;
    this.save();
  }

  addRecurring(item) {
    this.state.recurring.push({
      id: this.uid('rec'),
      title: String(item.title || 'Tagihan').trim().slice(0, 60),
      type: item.type === 'income' ? 'income' : 'expense',
      amount: Math.abs(safeAmount(item.amount)),
      categoryId: item.categoryId || 'cat-bill',
      accountId: item.accountId || this.state.accounts[0]?.id,
      dayOfMonth: Math.min(Math.max(parseInt(item.dayOfMonth, 10) || 1, 1), 28)
    });
    this.save();
  }

  deleteRecurring(id) {
    this.state.recurring = this.state.recurring.filter(r => r.id !== id);
    this.save();
  }

  addSavingsGoal(goal) {
    this.state.savingsGoals.push({
      id: this.uid('goal'),
      name: String(goal.name || 'Target').trim().slice(0, 60),
      target: Math.max(1, Math.abs(safeAmount(goal.target))),
      saved: Math.max(0, safeAmount(goal.saved)),
      icon: safeIconName(goal.icon, 'wallet-piggy')
    });
    this.save();
  }

  topUpSavingsGoal(id, addAmount) {
    const g = this.state.savingsGoals.find(x => x.id === id);
    if (!g) return;
    g.saved = Math.max(0, (Number(g.saved) || 0) + safeAmount(addAmount));
    this.save();
  }

  deleteSavingsGoal(id) {
    this.state.savingsGoals = this.state.savingsGoals.filter(g => g.id !== id);
    this.save();
  }

  // ---- Backup JSON / Reset ----
  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  }

  importJSON(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('File bukan JSON yang valid.');
    }
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
      throw new Error('Format file backup win-money tidak valid.');
    }
    this.state = sanitizeState(parsed, this.ownerName);
    this.save();
  }

  resetDemoData() {
    this.state = createSeedState(this.ownerName);
    this.save();
  }

  clearTransactions() {
    this.state.transactions = [];
    this.save();
  }
}

export const store = new WinMoneyStore();

// ---- Formatting Utilities ----
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Formats an amount.
 * - If `fromIDR` is true (default), converts from Base IDR to `currency` (defaults to user's primary currency).
 * - If `fromIDR` is false (e.g., displaying an account's native balance or single tx in its own currency), formats `amount` directly in `currency`.
 */
export function formatMoney(amount, {
  currency = store.state.settings.currency,
  fromIDR = true,
  hide = store.state.settings.hideBalances,
  signed = false,
  type = null
} = {}) {
  if (hide) return '****';
  const cur = CURRENCIES[currency] || CURRENCIES.IDR;
  const raw = fromIDR ? fromBaseIDR(amount, cur.code) : (Number(amount) || 0);
  const abs = Math.abs(raw);
  const formatted = cur.decimals > 0
    ? abs.toLocaleString('en-US', { minimumFractionDigits: cur.decimals, maximumFractionDigits: cur.decimals })
    : Math.round(abs).toLocaleString('en-US');

  let prefix = '';
  if (type === 'expense') prefix = '-';
  else if (type === 'income') prefix = '+';
  else if (signed && raw < 0) prefix = '-';
  else if (raw < 0) prefix = '-';

  return `${prefix}${cur.symbol}${formatted}`;
}

export function formatShortMoney(amountIDR) {
  const val = fromBaseIDR(amountIDR, store.state.settings.currency);
  const abs = Math.abs(val);
  if (abs >= 1000000) return `${(abs / 1000000).toFixed(1).replace(/\.0$/, '')}jt`;
  if (abs >= 1000) return `${Math.round(abs / 1000)}rb`;
  return String(Math.round(abs));
}

const MONTHS_ID_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatMonthLabel(monthStr) {
  const [y, m] = String(monthStr || todayISO().slice(0, 7)).split('-').map(Number);
  return `${MONTHS_ID_SHORT[(m || 1) - 1] || m} ${y}`;
}

export function formatDateLongID(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || ''))) return String(isoDate || '-');
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${MONTHS_ID_SHORT[(m || 1) - 1]} ${y}`;
}

const MONTHS_ID_FULL = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function formatMonthFullID(monthStr) {
  const [y, m] = String(monthStr || todayISO().slice(0, 7)).split('-').map(Number);
  return `${MONTHS_ID_FULL[(m || 1) - 1] || ''} ${y}`;
}

const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export function formatDateHeader(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${DAYS_ID[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

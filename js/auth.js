/**
 * win-money — Authentication, Referral Subscription Codes & Session Security
 * - Salted SHA-256 password hashing (Web Crypto API + pure-JS fallback)
 * - Mandatory Referral / Subscription Code on registration
 * - Per-user isolated data namespace & brute-force lockout protection
 */

const USERS_KEY = 'win_money_users_v1';
const SESSION_KEY = 'win_money_session_v1';
const LOCKOUT_KEY = 'win_money_lockout_v1';
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;

/**
 * Daftar Kode Referral / Berlangganan Aktif
 * Admin dapat menambah atau mengubah kode di sini.
 */
export const SUBSCRIPTION_CODES = {
  'WIN-PRO-2026': { plan: 'Paket Pro (1 Tahun)', durationDays: 365 },
  'WIN-VIP-2026': { plan: 'Paket VIP (Selamanya)', durationDays: 3650 },
  'WIN-BULAN': { plan: 'Paket Bulanan (30 Hari)', durationDays: 30 },
  'WIN-KELUARGA': { plan: 'Paket Keluarga (1 Tahun)', durationDays: 365 },
  'WIN-MEMBER': { plan: 'Paket Member (6 Bulan)', durationDays: 180 }
};

function sha256Fallback(ascii) {
  const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }
  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (let j = 0; j < words.length;) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2];
      const a = hash[0], e = hash[4];
      const temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
        (w[i] = i < 16 ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
          w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
      const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function sha256Hex(text) {
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256Fallback(unescape(encodeURIComponent(text)));
}

function randomHex(bytes = 16) {
  if (window.crypto?.getRandomValues) {
    const arr = new Uint8Array(bytes);
    window.crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLockoutState() {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_KEY);
    return raw ? JSON.parse(raw) : { attempts: 0, lockedUntil: 0 };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function saveLockoutState(st) {
  sessionStorage.setItem(LOCKOUT_KEY, JSON.stringify(st));
}

export function validateReferralCode(rawCode) {
  const normalized = String(rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!normalized) {
    return { ok: false, error: 'Masukkan kode referral / berlangganan terlebih dahulu.' };
  }
  const info = SUBSCRIPTION_CODES[normalized];
  if (!info) {
    return { ok: false, error: 'Kode referral tidak valid. Hubungi admin untuk mendapatkan kode berlangganan.' };
  }
  const exp = new Date();
  exp.setDate(exp.getDate() + info.durationDays);
  const expiresAt = `${exp.getFullYear()}-${String(exp.getMonth() + 1).padStart(2, '0')}-${String(exp.getDate()).padStart(2, '0')}`;
  return { ok: true, code: normalized, plan: info.plan, expiresAt };
}

export function validateUsername(username) {
  const raw = String(username || '').trim();
  if (/\s/.test(raw)) {
    return { ok: false, error: 'Username tidak boleh pakai spasi. Contoh: budi123' };
  }
  const clean = raw.toLowerCase();
  if (clean.length < 3 || clean.length > 40) {
    return { ok: false, error: 'Username minimal 3 huruf/angka.' };
  }
  if (!/^[a-z0-9._@-]+$/.test(clean)) {
    return { ok: false, error: 'Username hanya boleh huruf, angka, titik, atau garis bawah.' };
  }
  return { ok: true, value: clean };
}

export function validateDisplayName(name) {
  const clean = String(name || '').trim();
  if (clean.length < 2 || clean.length > 40) {
    return { ok: false, error: 'Nama minimal 2 huruf.' };
  }
  return { ok: true, value: clean };
}

export function passwordStrength(pw) {
  const s = String(pw || '');
  let score = 0;
  if (s.length >= 6) score++;
  if (s.length >= 10) score++;
  if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
  if (/[0-9]/.test(s)) score++;
  if (/[^A-Za-z0-9]/.test(s)) score++;
  if (score <= 1) return { label: 'Lemah', color: '#E55353', pct: 28 };
  if (score <= 3) return { label: 'Cukup Kuat', color: '#F39C12', pct: 65 };
  return { label: 'Kuat', color: '#45A849', pct: 100 };
}

function publicUser(u) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    isDemo: Boolean(u.isDemo),
    subscription: u.subscription || { code: 'DEMO', plan: 'Akun Demo', expiresAt: '2099-12-31' },
    createdAt: u.createdAt
  };
}

class AuthManager {
  async ensureDemoUser() {
    const users = loadUsers();
    let demo = users.find(u => u.username === 'demo');
    if (!demo) {
      const salt = randomHex(16);
      const passwordHash = await sha256Hex(`${salt}:demo123`);
      demo = {
        id: 'usr-demo',
        username: 'demo',
        displayName: 'Win',
        salt,
        passwordHash,
        isDemo: true,
        subscription: { code: 'WIN-PRO-2026', plan: 'Paket Demo', expiresAt: '2027-12-31' },
        createdAt: new Date().toISOString()
      };
      users.push(demo);
      saveUsers(users);
    }
    return demo;
  }

  getCurrentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session?.userId || !session?.token) return null;
      const users = loadUsers();
      const user = users.find(u => u.id === session.userId);
      return user ? publicUser(user) : null;
    } catch {
      return null;
    }
  }

  getLockoutRemainingSec() {
    const st = getLockoutState();
    const diff = (st.lockedUntil || 0) - Date.now();
    return diff > 0 ? Math.ceil(diff / 1000) : 0;
  }

  async register({ displayName, username, password, referralCode, remember = true }) {
    const ref = validateReferralCode(referralCode);
    if (!ref.ok) throw new Error(ref.error);

    const dn = validateDisplayName(displayName);
    if (!dn.ok) throw new Error(dn.error);

    const un = validateUsername(username);
    if (!un.ok) throw new Error(un.error);

    if (String(password || '').length < 6) {
      throw new Error('Password minimal 6 karakter.');
    }

    await this.ensureDemoUser();
    const users = loadUsers();
    if (users.some(u => u.username === un.value)) {
      throw new Error('Username sudah dipakai. Coba username lain ya.');
    }

    const salt = randomHex(16);
    const passwordHash = await sha256Hex(`${salt}:${password}`);
    const newUser = {
      id: `usr-${Date.now().toString(36)}-${randomHex(4)}`,
      username: un.value,
      displayName: dn.value,
      salt,
      passwordHash,
      isDemo: false,
      subscription: {
        code: ref.code,
        plan: ref.plan,
        expiresAt: ref.expiresAt
      },
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);
    this.createSession(newUser.id, remember);

    return publicUser(newUser);
  }

  async login({ username, password, remember = true }) {
    const lockSec = this.getLockoutRemainingSec();
    if (lockSec > 0) {
      throw new Error(`Terlalu banyak salah password. Tunggu ${lockSec} detik lagi ya.`);
    }

    await this.ensureDemoUser();
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!cleanUser || !password) {
      throw new Error('Isi username dan password dulu ya.');
    }

    const users = loadUsers();
    const user = users.find(u => u.username === cleanUser);
    const hashed = user ? await sha256Hex(`${user.salt}:${password}`) : '';

    if (!user || hashed !== user.passwordHash) {
      const st = getLockoutState();
      st.attempts = (st.attempts || 0) + 1;
      if (st.attempts >= MAX_ATTEMPTS) {
        st.lockedUntil = Date.now() + LOCKOUT_MS;
        st.attempts = 0;
        saveLockoutState(st);
        throw new Error('Salah password 5 kali. Tunggu 30 detik lalu coba lagi.');
      }
      saveLockoutState(st);
      const sisa = MAX_ATTEMPTS - st.attempts;
      throw new Error(`Username atau password salah. (Sisa ${sisa}x coba)`);
    }

    saveLockoutState({ attempts: 0, lockedUntil: 0 });
    this.createSession(user.id, remember);

    return publicUser(user);
  }

  async loginDemo() {
    const demo = await this.ensureDemoUser();
    saveLockoutState({ attempts: 0, lockedUntil: 0 });
    this.createSession(demo.id, true);
    return publicUser(demo);
  }

  createSession(userId, remember) {
    const payload = JSON.stringify({
      userId,
      token: randomHex(24),
      issuedAt: Date.now()
    });
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (remember) {
      localStorage.setItem(SESSION_KEY, payload);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
    }
  }

  logout() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  updateProfile(userId, { displayName, username }) {
    const dn = validateDisplayName(displayName);
    if (!dn.ok) throw new Error(dn.error);
    const un = validateUsername(username);
    if (!un.ok) throw new Error(un.error);

    const users = loadUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) throw new Error('Akun tidak ditemukan.');
    if (users.some(u => u.id !== userId && u.username === un.value)) {
      throw new Error('Username sudah dipakai akun lain.');
    }

    users[idx].displayName = dn.value;
    users[idx].username = un.value;
    saveUsers(users);
    return publicUser(users[idx]);
  }

  redeemSubscriptionCode(userId, rawCode) {
    const ref = validateReferralCode(rawCode);
    if (!ref.ok) throw new Error(ref.error);
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) throw new Error('Akun tidak ditemukan.');
    users[idx].subscription = {
      code: ref.code,
      plan: ref.plan,
      expiresAt: ref.expiresAt
    };
    saveUsers(users);
    return publicUser(users[idx]);
  }

  async changePassword(userId, { currentPassword, newPassword }) {
    if (String(newPassword || '').length < 6) {
      throw new Error('Password baru minimal 6 karakter.');
    }
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) throw new Error('Akun tidak ditemukan.');

    const currentHash = await sha256Hex(`${users[idx].salt}:${currentPassword}`);
    if (currentHash !== users[idx].passwordHash) {
      throw new Error('Password lama tidak cocok.');
    }

    const newSalt = randomHex(16);
    users[idx].salt = newSalt;
    users[idx].passwordHash = await sha256Hex(`${newSalt}:${newPassword}`);
    saveUsers(users);
    return true;
  }
}

export const auth = new AuthManager();

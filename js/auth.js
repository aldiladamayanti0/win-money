/**
 * win-money — Cloud Authentication & Session Manager (Supabase PostgreSQL)
 * - Passwords hashed server-side with bcrypt (pgcrypto)
 * - Referral / subscription codes validated server-side (never exposed in frontend)
 * - Server-side revocable sessions + brute-force lockout
 */

import { supabaseRpc } from './supabase.js';

const TOKEN_KEY = 'win_money_cloud_token_v1';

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

class CloudAuthManager {
  getToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  }

  saveToken(token, remember = true) {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (!token) return;
    if (remember) localStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.setItem(TOKEN_KEY, token);
  }

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }

  async restoreSession() {
    const token = this.getToken();
    if (!token) return null;
    try {
      const data = await supabaseRpc('wm_get_session', { p_token: token });
      if (!data || !data.user) {
        this.clearToken();
        return null;
      }
      return data; // { user, state }
    } catch {
      return null;
    }
  }

  async register({ displayName, username, password, referralCode, remember = true }) {
    const data = await supabaseRpc('wm_register', {
      p_referral_code: String(referralCode || ''),
      p_display_name: String(displayName || ''),
      p_username: String(username || ''),
      p_password: String(password || '')
    });
    if (!data?.token || !data?.user) {
      throw new Error('Gagal mendaftar. Silakan coba lagi.');
    }
    this.saveToken(data.token, remember);
    return data; // { token, user, state }
  }

  async login({ username, password, remember = true }) {
    const data = await supabaseRpc('wm_login', {
      p_username: String(username || ''),
      p_password: String(password || '')
    });
    if (!data?.token || !data?.user) {
      throw new Error('Gagal masuk. Silakan coba lagi.');
    }
    this.saveToken(data.token, remember);
    return data; // { token, user, state }
  }

  async loginDemo() {
    const data = await supabaseRpc('wm_login_demo', {});
    if (!data?.token || !data?.user) {
      throw new Error('Gagal membuka akun demo.');
    }
    this.saveToken(data.token, true);
    return data; // { token, user, state }
  }

  async logout() {
    const token = this.getToken();
    this.clearToken();
    if (token) {
      try {
        await supabaseRpc('wm_logout', { p_token: token });
      } catch {
        // Ignore network errors on logout
      }
    }
  }

  async updateProfile({ displayName, username }) {
    const token = this.getToken();
    if (!token) throw new Error('Sesi habis. Silakan masuk kembali.');
    return await supabaseRpc('wm_update_profile', {
      p_token: token,
      p_display_name: String(displayName || ''),
      p_username: String(username || '')
    });
  }

  async redeemSubscriptionCode(rawCode) {
    const token = this.getToken();
    if (!token) throw new Error('Sesi habis. Silakan masuk kembali.');
    return await supabaseRpc('wm_redeem_code', {
      p_token: token,
      p_referral_code: String(rawCode || '')
    });
  }

  async changePassword({ currentPassword, newPassword }) {
    const token = this.getToken();
    if (!token) throw new Error('Sesi habis. Silakan masuk kembali.');
    return await supabaseRpc('wm_change_password', {
      p_token: token,
      p_old_password: String(currentPassword || ''),
      p_new_password: String(newPassword || '')
    });
  }
}

export const auth = new CloudAuthManager();

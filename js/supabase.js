/**
 * win-money — Supabase Cloud RPC Client
 * Connects securely to PostgreSQL in Singapore (ap-southeast-1).
 * All direct table access is blocked by RLS; every operation runs through
 * session-authenticated SECURITY DEFINER RPC functions.
 */

export const SUPABASE_URL = 'https://mjoczsaalljttsxbahlt.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Lg3yMiS04B74pvcELjCCJg_hML2T8as';

export async function supabaseRpc(fnName, params = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY
    },
    body: JSON.stringify(params)
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg = (data && typeof data === 'object' && data.message)
      ? data.message
      : `Gagal terhubung ke server (${res.status}). Coba lagi ya.`;
    throw new Error(msg);
  }

  return data;
}

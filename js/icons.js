/**
 * Money+ Kawaii Pastel Outline SVG Icon Library
 * Crafted to match the soft purple-outline + pastel duotone aesthetic of Money+.
 */

const S = '#7B6687'; // signature pastel purple-brown outline

export const ICONS = {
  // ---- Navigation Bar Icons ----
  'nav-ledger': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="7" y="6" width="22" height="27" rx="3.5" fill="#FDF3E7" stroke="${S}" stroke-width="1.9"/>
      <line x1="18" y1="6" x2="18" y2="33" stroke="#D7C7DC" stroke-width="1.5"/>
      <path d="M11 6V10M15 6V10M21 6V10M25 6V10" stroke="${S}" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="10" y1="15" x2="15" y2="15" stroke="#CBB7D3" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="10" y1="20" x2="15" y2="20" stroke="#CBB7D3" stroke-width="1.6" stroke-linecap="round"/>
      <g transform="rotate(-38 28 26)">
        <rect x="24" y="16" width="7" height="17" rx="2" fill="#F8D89C" stroke="${S}" stroke-width="1.8"/>
        <rect x="24" y="16" width="7" height="4.5" rx="1.5" fill="#F27BA6" stroke="${S}" stroke-width="1.6"/>
        <path d="M24.5 33 L27.5 37.5 L30.5 33 Z" fill="#F5E4D3" stroke="${S}" stroke-width="1.6" stroke-linejoin="round"/>
      </g>
    </svg>`,

  'nav-wallet': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="6" y="8" width="28" height="24" rx="4.5" fill="#FCE2EC" stroke="${S}" stroke-width="1.9"/>
      <rect x="6" y="8" width="28" height="6" rx="3" fill="#89C4F4" stroke="${S}" stroke-width="1.8"/>
      <rect x="6" y="12.5" width="28" height="5.5" fill="#A6E3B7" stroke="${S}" stroke-width="1.8"/>
      <rect x="6" y="17" width="28" height="5.5" fill="#FBE094" stroke="${S}" stroke-width="1.8"/>
      <path d="M6 21 H14.5 C15.8 24.5 24.2 24.5 25.5 21 H34 V28 C34 30.2 32.2 32 30 32 H10 C7.8 32 6 30.2 6 28 Z" fill="#F69AC0" stroke="${S}" stroke-width="1.9" stroke-linejoin="round"/>
      <line x1="11" y1="28.5" x2="29" y2="28.5" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="2 3" stroke-linecap="round"/>
    </svg>`,

  'nav-analysis': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="13.5" fill="#FBD38D" stroke="${S}" stroke-width="1.9"/>
      <path d="M20 6.5 A13.5 13.5 0 0 1 32.5 25 L20 20 Z" fill="#81D4C6" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M20 6.5 A13.5 13.5 0 0 0 8.5 13 L20 20 Z" fill="#F27DA8" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="20" cy="20" r="5.5" fill="#FFFFFF" stroke="${S}" stroke-width="1.9"/>
    </svg>`,

  'nav-more': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="7" y="8" width="26" height="24" rx="4" fill="#D5A6BD" stroke="${S}" stroke-width="1.9"/>
      <circle cx="14" cy="20" r="2.2" fill="#FFF7FA" stroke="${S}" stroke-width="1.4"/>
      <circle cx="20" cy="20" r="2.2" fill="#FFF7FA" stroke="${S}" stroke-width="1.4"/>
      <circle cx="26" cy="20" r="2.2" fill="#FFF7FA" stroke="${S}" stroke-width="1.4"/>
      <line x1="11" y1="28.5" x2="29" y2="28.5" stroke="#8C6E95" stroke-width="1.6" stroke-dasharray="1.8 2.8" stroke-linecap="round"/>
    </svg>`,

  'nav-admin': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M20 6 L32 11 V20 C32 27.5 26.8 32.8 20 35 C13.2 32.8 8 27.5 8 20 V11 Z" fill="#FCE2EC" stroke="${S}" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M13.5 22 L15.5 15 L20 18.5 L24.5 15 L26.5 22 Z" fill="#FDE18D" stroke="${S}" stroke-width="1.6" stroke-linejoin="round"/>
      <line x1="14" y1="25.5" x2="26" y2="25.5" stroke="${S}" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`,

  // ---- Category Icons (Exact Money+ Kawaii Style) ----
  'food': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="14" fill="#F4EFF8" stroke="${S}" stroke-width="1.8"/>
      <circle cx="20" cy="20" r="10.2" fill="#FFFFFF" stroke="#C5B7D0" stroke-width="1.4"/>
      <path d="M12 22 C12 15, 28 15, 28 22 Z" fill="#F9DB8E" stroke="${S}" stroke-width="1.7" stroke-linejoin="round"/>
      <circle cx="16" cy="18.5" r="2.4" fill="#8CD790"/>
      <circle cx="21" cy="17.5" r="2.2" fill="#F57C96"/>
      <circle cx="24.5" cy="19.5" r="2" fill="#8CD790"/>
      <path d="M13 22 C15 26, 25 26, 27 22" fill="#E8B968" stroke="${S}" stroke-width="1.6"/>
    </svg>`,

  'bill': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="10" y="6" width="20" height="22" rx="3" fill="#E6E1F2" stroke="${S}" stroke-width="1.8"/>
      <rect x="13" y="9" width="14" height="6.5" rx="1.5" fill="#BFE4FA" stroke="${S}" stroke-width="1.4"/>
      <text x="20" y="14" text-anchor="middle" font-size="6.2" font-weight="800" fill="${S}" font-family="Nunito,sans-serif">1.11</text>
      <rect x="13" y="18" width="3.2" height="2.4" rx="0.6" fill="#FFFFFF" stroke="${S}" stroke-width="1"/>
      <rect x="18.4" y="18" width="3.2" height="2.4" rx="0.6" fill="#FFFFFF" stroke="${S}" stroke-width="1"/>
      <rect x="23.8" y="18" width="3.2" height="2.4" rx="0.6" fill="#FFFFFF" stroke="${S}" stroke-width="1"/>
      <rect x="13" y="22.2" width="3.2" height="2.4" rx="0.6" fill="#FFFFFF" stroke="${S}" stroke-width="1"/>
      <rect x="18.4" y="22.2" width="3.2" height="2.4" rx="0.6" fill="#FFFFFF" stroke="${S}" stroke-width="1"/>
      <rect x="23.8" y="22.2" width="3.2" height="2.4" rx="0.6" fill="#F49CB8" stroke="${S}" stroke-width="1"/>
      <rect x="14.5" y="28" width="11" height="7" rx="1.5" fill="#88BDF2" stroke="${S}" stroke-width="1.7"/>
      <circle cx="20" cy="31.5" r="1.5" fill="#FFFFFF"/>
    </svg>`,

  'snack': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="7" y="22" width="26" height="3.8" rx="1.5" fill="#F2C6A0" stroke="${S}" stroke-width="1.7"/>
      <path d="M12 25.8 L9.5 34 M28 25.8 L30.5 34 M11 30 H29" stroke="${S}" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Potted plant -->
      <path d="M13 16 H19 L18 22 H14 Z" fill="#F29AA7" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="14.5" cy="12.5" r="2.6" fill="#7FD1A7" stroke="${S}" stroke-width="1.4"/>
      <circle cx="17.8" cy="11.8" r="2.6" fill="#7FD1A7" stroke="${S}" stroke-width="1.4"/>
      <!-- Cute cup -->
      <rect x="22" y="15.5" width="7" height="6.5" rx="1.5" fill="#8CC5F2" stroke="${S}" stroke-width="1.5"/>
      <path d="M29 17 C31 17 31 20 29 20" stroke="${S}" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,

  'transport': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="16" y="8" width="8" height="4" rx="1.5" fill="#FCE08B" stroke="${S}" stroke-width="1.6"/>
      <path d="M10 19 L13 12 H27 L30 19 Z" fill="#BCE3FA" stroke="${S}" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="7" y="19" width="26" height="10" rx="3.5" fill="#FCE08B" stroke="${S}" stroke-width="1.8"/>
      <circle cx="12.5" cy="24" r="2" fill="#FFFFFF" stroke="${S}" stroke-width="1.3"/>
      <circle cx="27.5" cy="24" r="2" fill="#FFFFFF" stroke="${S}" stroke-width="1.3"/>
      <rect x="16.5" y="23" width="7" height="2.4" rx="1" fill="#F29BB8"/>
      <rect x="9.5" y="29" width="5" height="4" rx="1.5" fill="${S}"/>
      <rect x="25.5" y="29" width="5" height="4" rx="1.5" fill="${S}"/>
    </svg>`,

  'medical': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M15 12 V9.5 C15 8.4 15.9 7.5 17 7.5 H23 C24.1 7.5 25 8.4 25 9.5 V12" stroke="${S}" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="7" y="12" width="26" height="20" rx="4" fill="#F48FB1" stroke="${S}" stroke-width="1.8"/>
      <rect x="7" y="12" width="26" height="5.5" rx="2.5" fill="#E8E4F3" stroke="${S}" stroke-width="1.6"/>
      <path d="M20 20 V28 M16 24 H24" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`,

  'gift': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M20 12 C16 7 11 9 14 12.5 M20 12 C24 7 29 9 26 12.5" fill="#F8A5C2" stroke="${S}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="8" y="12.5" width="24" height="5.5" rx="2" fill="#F8A5C2" stroke="${S}" stroke-width="1.8"/>
      <rect x="10" y="18" width="20" height="15" rx="2.5" fill="#9FD3F7" stroke="${S}" stroke-width="1.8"/>
      <path d="M20 29 C20 29 14.5 25.5 14.5 22.4 C14.5 20.6 16.2 19.6 17.8 20.6 C18.8 21.2 19.5 22 20 22.8 C20.5 22 21.2 21.2 22.2 20.6 C23.8 19.6 25.5 20.6 25.5 22.4 C25.5 25.5 20 29 20 29 Z" fill="#F26D96" stroke="${S}" stroke-width="1.3"/>
    </svg>`,

  'shopping': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M13 15 L17 8 M27 15 L23 8" stroke="${S}" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M7 15 H33 L30 29 C29.7 30.3 28.6 31 27.3 31 H12.7 C11.4 31 10.3 30.3 10 29 Z" fill="#82D6B6" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="14" y1="20" x2="14.5" y2="26" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="20" y1="20" x2="20" y2="26" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M24 22 L33 27 L29.2 28.5 L31.2 33 L28.5 34.2 L26.5 29.8 L24 32 Z" fill="#F7E3D4" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,

  'baby': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="9.5" cy="21" r="2.8" fill="#FCE5D8" stroke="${S}" stroke-width="1.6"/>
      <circle cx="30.5" cy="21" r="2.8" fill="#FCE5D8" stroke="${S}" stroke-width="1.6"/>
      <circle cx="20" cy="21" r="11" fill="#FCE5D8" stroke="${S}" stroke-width="1.8"/>
      <path d="M20 10 C18.5 7 22 6 22.5 9.5" stroke="${S}" stroke-width="1.7" stroke-linecap="round"/>
      <circle cx="15.8" cy="19.5" r="1.4" fill="${S}"/>
      <circle cx="24.2" cy="19.5" r="1.4" fill="${S}"/>
      <circle cx="20" cy="25.5" r="3.4" fill="#F6A2BE" stroke="${S}" stroke-width="1.5"/>
      <circle cx="20" cy="26" r="1.3" fill="#FFF3F7"/>
    </svg>`,

  'beauty': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="23" y="8" width="7.5" height="24" rx="2.5" fill="#F5B5C8" stroke="${S}" stroke-width="1.7"/>
      <path d="M23 13 H26.5 M23 17 H26.5 M23 21 H26.5 M23 25 H26.5" stroke="${S}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M12 9 L17 24 M19 9 L14 24" stroke="${S}" stroke-width="1.9" stroke-linecap="round"/>
      <circle cx="12" cy="28" r="3.5" fill="#CBB4F0" stroke="${S}" stroke-width="1.7"/>
      <circle cx="19" cy="28" r="3.5" fill="#CBB4F0" stroke="${S}" stroke-width="1.7"/>
    </svg>`,

  'clothes': `
    <svg viewBox="0 0 40 40" fill="none">
      <line x1="6" y1="12" x2="34" y2="12" stroke="${S}" stroke-width="1.7" stroke-linecap="round"/>
      <!-- Blue shirt -->
      <path d="M9 14 L13 13 L17 14 L18 19 L16 19.5 V26 H10 V19.5 L8 19 Z" fill="#9BD0F5" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
      <!-- Yellow tee -->
      <path d="M17.5 15 L20 14 L22.5 15 L23 23 H17 Z" fill="#FDE191" stroke="${S}" stroke-width="1.4" stroke-linejoin="round"/>
      <!-- Pink dress -->
      <path d="M25 14 H30 L32 27 H23 Z" fill="#F698B8" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
      <line x1="10" y1="31" x2="30" y2="31" stroke="#BFAFD0" stroke-width="1.8" stroke-dasharray="1.5 3" stroke-linecap="round"/>
    </svg>`,

  'arisan': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="22" cy="13.5" r="6.5" fill="#FCE5A8" stroke="${S}" stroke-width="1.8"/>
      <text x="22" y="16.5" text-anchor="middle" font-size="9" font-weight="800" fill="${S}" font-family="Nunito,sans-serif">$</text>
      <path d="M8 24 H14 L18 26 H28 C29.8 26 30.8 27.8 29.2 29 L22 32.5 C20 33.4 17.5 33.4 15.5 32.5 L8 29 Z" fill="#F8E1D4" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="6.5" y="23.5" width="4" height="7" rx="1.2" fill="#D9C5EC" stroke="${S}" stroke-width="1.6"/>
    </svg>`,

  'installment': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M7 19 L20 8 L33 19 Z" fill="#F8A8B8" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="10" y="18.5" width="20" height="14.5" rx="2" fill="#FDF0E6" stroke="${S}" stroke-width="1.8"/>
      <rect x="15" y="22" width="10" height="8" rx="1.8" fill="#B5A4D8" stroke="${S}" stroke-width="1.5"/>
      <path d="M18 22 V20.5 C18 20 18.5 19.5 19 19.5 H21 C21.5 19.5 22 20 22 20.5 V22" stroke="${S}" stroke-width="1.4"/>
    </svg>`,

  'electricity': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="16" y="7" width="8" height="3.5" rx="1" fill="#D5C8E3" stroke="${S}" stroke-width="1.6"/>
      <rect x="11" y="10.5" width="18" height="23" rx="3.5" fill="#B9E2FA" stroke="${S}" stroke-width="1.8"/>
      <path d="M21.5 14.5 L15.5 22.5 H20 L18.5 29.5 L24.5 21.5 H20 Z" fill="#FDE073" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,

  'other': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="8" y="8" width="18" height="24" rx="2.5" fill="#F6F2FA" stroke="${S}" stroke-width="1.7"/>
      <circle cx="15" cy="15" r="3.5" fill="#F49CB8" stroke="${S}" stroke-width="1.4"/>
      <rect x="11" y="22" width="4" height="6" fill="#9BD0F5"/>
      <rect x="17" y="20" width="4" height="8" fill="#8CD790"/>
      <rect x="20" y="16" width="12" height="16" rx="2.2" fill="#D9C7EE" stroke="${S}" stroke-width="1.7"/>
      <rect x="22.5" y="18.5" width="7" height="3.5" rx="0.8" fill="#FFFFFF"/>
      <circle cx="23.8" cy="25" r="1" fill="${S}"/><circle cx="26.5" cy="25" r="1" fill="${S}"/><circle cx="29.2" cy="25" r="1" fill="${S}"/>
      <circle cx="23.8" cy="28.5" r="1" fill="${S}"/><circle cx="26.5" cy="28.5" r="1" fill="${S}"/><circle cx="29.2" cy="28.5" r="1" fill="${S}"/>
    </svg>`,

  // ---- Income Category Icons ----
  'salary': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M14 13 C12 9 16 7 18.5 9.5 C19.5 10.5 20.5 10.5 21.5 9.5 C24 7 28 9 26 13 Z" fill="#F2DFCA" stroke="${S}" stroke-width="1.7"/>
      <path d="M14 15 C8 20 8 30 13 33 C16 35 24 35 27 33 C32 30 32 20 26 15 Z" fill="#F2DFCA" stroke="${S}" stroke-width="1.8"/>
      <rect x="13" y="12.5" width="14" height="3.5" rx="1.7" fill="#F29DB4" stroke="${S}" stroke-width="1.5"/>
      <text x="20" y="28" text-anchor="middle" font-size="12" font-weight="900" fill="${S}" font-family="Nunito,sans-serif">$</text>
    </svg>`,

  'bonus': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="12.5" fill="#FDE49B" stroke="${S}" stroke-width="1.8"/>
      <path d="M20 11.5 L22.6 17 L28.5 17.7 L24.1 21.8 L25.2 27.6 L20 24.7 L14.8 27.6 L15.9 21.8 L11.5 17.7 L17.4 17 Z" fill="#FFFFFF" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,

  'invest': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="7" y="10" width="26" height="20" rx="4" fill="#E6F7EE" stroke="${S}" stroke-width="1.8"/>
      <path d="M11 25 L17 19 L21.5 22.5 L29 14.5" stroke="#45A849" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M24.5 14.5 H29 V19" stroke="#45A849" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

  'business': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M8 15 L10.5 9 H29.5 L32 15 Z" fill="#F69BB9" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="9.5" y="15" width="21" height="17" rx="2" fill="#FFF4E6" stroke="${S}" stroke-width="1.8"/>
      <rect x="16" y="22" width="8" height="10" rx="1.2" fill="#9BD0F5" stroke="${S}" stroke-width="1.6"/>
      <path d="M8 15 C8 18 14 18 14 15 C14 18 20 18 20 15 C20 18 26 18 26 15 C26 18 32 18 32 15" stroke="${S}" stroke-width="1.6"/>
    </svg>`,

  'angpao': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="10" y="7" width="20" height="26" rx="3.5" fill="#F5869C" stroke="${S}" stroke-width="1.8"/>
      <path d="M10 13 Q20 20 30 13" fill="#F9A8B8" stroke="${S}" stroke-width="1.7"/>
      <circle cx="20" cy="17.5" r="3.8" fill="#FDE18D" stroke="${S}" stroke-width="1.5"/>
    </svg>`,

  // ---- Wallet & UI Kawaii Icons ----
  'wallet-cash': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="22" cy="13.5" r="6.5" fill="#FCE5A8" stroke="${S}" stroke-width="1.8"/>
      <text x="22" y="16.5" text-anchor="middle" font-size="9" font-weight="800" fill="${S}" font-family="Nunito,sans-serif">$</text>
      <path d="M8 24 H14 L18 26 H28 C29.8 26 30.8 27.8 29.2 29 L22 32.5 C20 33.4 17.5 33.4 15.5 32.5 L8 29 Z" fill="#F8E1D4" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="6.5" y="23.5" width="4" height="7" rx="1.2" fill="#D9C5EC" stroke="${S}" stroke-width="1.6"/>
    </svg>`,

  'wallet-bank': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="6" y="10" width="28" height="20" rx="4" fill="#9BD0F5" stroke="${S}" stroke-width="1.8"/>
      <rect x="6" y="15" width="28" height="4.5" fill="#70AEE3" stroke="${S}" stroke-width="1.4"/>
      <rect x="10" y="23" width="8" height="3.5" rx="1" fill="#FDE293" stroke="${S}" stroke-width="1.2"/>
      <circle cx="27.5" cy="24.5" r="2.5" fill="#F69BB9"/>
    </svg>`,

  'wallet-ewallet': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="11" y="6" width="18" height="28" rx="4" fill="#CBB8F4" stroke="${S}" stroke-width="1.8"/>
      <rect x="14" y="10" width="12" height="18" rx="2" fill="#FFFFFF" stroke="${S}" stroke-width="1.3"/>
      <circle cx="20" cy="19" r="3.8" fill="#82D6B6" stroke="${S}" stroke-width="1.4"/>
      <circle cx="20" cy="30.8" r="1.2" fill="${S}"/>
    </svg>`,

  'wallet-debt': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="6" y="10" width="28" height="20" rx="4" fill="#F8A5B8" stroke="${S}" stroke-width="1.8"/>
      <line x1="6" y1="16" x2="34" y2="16" stroke="${S}" stroke-width="1.8"/>
      <rect x="10" y="21" width="9" height="4" rx="1.2" fill="#FFFFFF" stroke="${S}" stroke-width="1.3"/>
      <path d="M25 23 H30" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,

  'wallet-piggy': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="10" r="4" fill="#FDE18D" stroke="${S}" stroke-width="1.5"/>
      <ellipse cx="20" cy="23" rx="11.5" ry="9" fill="#FAC1D5" stroke="${S}" stroke-width="1.8"/>
      <circle cx="15" cy="21" r="1.4" fill="${S}"/>
      <ellipse cx="8.5" cy="23.5" rx="2.5" ry="3" fill="#F59AB8" stroke="${S}" stroke-width="1.5"/>
      <path d="M14 31 V34 M25 31 V34" stroke="${S}" stroke-width="2" stroke-linecap="round"/>
      <path d="M31.5 22 C34 20 34.5 24 32 24.5" stroke="${S}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,

  'pencil-fab': `
    <svg viewBox="0 0 40 40" fill="none">
      <g transform="rotate(-42 20 20)">
        <rect x="15.5" y="7" width="9" height="21" rx="2.2" fill="#FBE094" stroke="${S}" stroke-width="2"/>
        <rect x="15.5" y="7" width="9" height="5.5" rx="2" fill="#F27DA8" stroke="${S}" stroke-width="1.8"/>
        <path d="M16 28 L20 35 L24 28 Z" fill="#F5E5D6" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="20" cy="33.5" r="1.2" fill="${S}"/>
      </g>
    </svg>`,

  'plus-book': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M20 9 V31 M9 20 H31" stroke="#7AE0CE" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M20 9 V31 M9 20 H31" stroke="${S}" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`,

  'mailbox': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="18" y="25" width="4" height="9" rx="1" fill="#D2B7DE" stroke="${S}" stroke-width="1.6"/>
      <path d="M8 18 C8 13.5 11.5 11 16 11 H26 C29.5 11 32 13.5 32 17 V25 H8 Z" fill="#B9D7F7" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M10 18 H18 V25 H10 Z" fill="#FFFFFF" stroke="${S}" stroke-width="1.5"/>
      <path d="M24 17 V9 H29 V12 H24" fill="#F48FB1" stroke="${S}" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,

  'eye-check': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M6 20 C10 12.5 30 12.5 34 20 C30 27.5 10 27.5 6 20 Z" fill="#EAF4FE" stroke="${S}" stroke-width="1.8"/>
      <circle cx="20" cy="20" r="5.5" fill="#82BDF2" stroke="${S}" stroke-width="1.7"/>
      <circle cx="20" cy="20" r="2.2" fill="${S}"/>
      <rect x="24" y="23" width="10" height="10" rx="2.5" fill="#77D4A8" stroke="${S}" stroke-width="1.5"/>
      <path d="M26.5 28 L28.5 30 L32 26" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

  'expense-person': `
    <svg viewBox="0 0 36 36" fill="none">
      <circle cx="15" cy="12" r="5.5" fill="#FCE2D2" stroke="${S}" stroke-width="1.7"/>
      <path d="M7 27 C7 21.5 10.5 19 15 19 C19.5 19 23 21.5 23 27 Z" fill="#A5C8F5" stroke="${S}" stroke-width="1.7"/>
      <circle cx="26" cy="24" r="5.5" fill="#FDE18D" stroke="${S}" stroke-width="1.6"/>
      <text x="26" y="27" text-anchor="middle" font-size="8" font-weight="900" fill="${S}">$</text>
    </svg>`,

  'income-bag': `
    <svg viewBox="0 0 36 36" fill="none">
      <path d="M12 11 C10 7.5 14 6 16.5 8 C17.5 8.8 18.5 8.8 19.5 8 C22 6 26 7.5 24 11 Z" fill="#F2DFCA" stroke="${S}" stroke-width="1.6"/>
      <path d="M12 13 C7 17 7 27 11.5 30 C14.5 31.5 21.5 31.5 24.5 30 C29 27 29 17 24 13 Z" fill="#F2DFCA" stroke="${S}" stroke-width="1.7"/>
      <rect x="11" y="10.5" width="14" height="3.2" rx="1.5" fill="#F49DB7" stroke="${S}" stroke-width="1.4"/>
      <text x="18" y="25" text-anchor="middle" font-size="10.5" font-weight="900" fill="${S}">$</text>
    </svg>`,

  'transfer-card': `
    <svg viewBox="0 0 36 36" fill="none">
      <rect x="5" y="9" width="26" height="18" rx="3.5" fill="#89C4F4" stroke="${S}" stroke-width="1.7"/>
      <rect x="5" y="14" width="26" height="4" fill="#6AAEE8"/>
      <rect x="9" y="20.5" width="7" height="3" rx="1" fill="#FDE396"/>
    </svg>`,

  'emoji-member': `
    <svg viewBox="0 0 36 36" fill="none">
      <circle cx="18" cy="18" r="13" fill="#FDE18D" stroke="${S}" stroke-width="1.8"/>
      <path d="M11.5 14 L15 16 L11.5 18 M24.5 14 L21 16 L24.5 18" stroke="${S}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12.5 21.5 C14 25.5 22 25.5 23.5 21.5 Z" fill="#FFFFFF" stroke="${S}" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,

  'coin-plus': `
    <svg viewBox="0 0 36 36" fill="none">
      <circle cx="18" cy="18" r="12" fill="#8CD7BC" stroke="${S}" stroke-width="1.8"/>
      <circle cx="18" cy="18" r="8.5" fill="#A6E4CE" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="2 2"/>
      <path d="M18 13 V23 M13 18 H23" stroke="${S}" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,

  'check-pastel': `
    <svg viewBox="0 0 36 36" fill="none">
      <path d="M8 18.5 L15.5 26 L28.5 11.5" stroke="#8AD5C0" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 18.5 L15.5 26 L28.5 11.5" stroke="${S}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,

  'backspace-pastel': `
    <svg viewBox="0 0 36 36" fill="none">
      <circle cx="18" cy="18" r="12" fill="#F5A69E" stroke="${S}" stroke-width="1.8"/>
      <circle cx="18" cy="18" r="8.5" fill="#F8B9B2" stroke="#FFFFFF" stroke-width="1.2" stroke-dasharray="2 2"/>
      <path d="M14.2 14.2 L21.8 21.8 M21.8 14.2 L14.2 21.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,

  'basket-detail': `
    <svg viewBox="0 0 28 28" fill="none">
      <path d="M8 11 L11 6 M20 11 L17 6" stroke="${S}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M4 11 H24 L22 22 H6 Z" fill="#F49CB8" stroke="${S}" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="14" y="15" width="9" height="6.5" rx="1.4" fill="#FDE18D" stroke="${S}" stroke-width="1.3"/>
    </svg>`,

  // ---- Crisp Header & Action Line Icons ----
  'ui-search': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20 L16.2 16.2"/></svg>`,
  'ui-calendar': `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="17" rx="3" fill="#B6D8FA" stroke="${S}" stroke-width="1.6"/><path d="M3 9 H21" stroke="${S}" stroke-width="1.5"/><path d="M8 2.5 V5.5 M16 2.5 V5.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><rect x="7" y="12" width="3" height="3" rx="0.8" fill="#FFFFFF"/><rect x="12" y="12" width="3" height="3" rx="0.8" fill="#FFFFFF"/><rect x="7" y="16" width="3" height="2.5" rx="0.8" fill="#F49CB8"/></svg>`,
  'ui-collapse': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6 H20 M4 12 H14 M4 18 H10"/><path d="M17 10 L19.5 12.5 L22 10"/><path d="M17 17 L19.5 14.5 L22 17"/></svg>`,
  'profile-user': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="14" r="6.5" fill="#FCE2D2" stroke="${S}" stroke-width="1.8"/>
      <path d="M9 32 C9 25 13.5 22 20 22 C26.5 22 31 25 31 32 Z" fill="#F8A8C2" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`,
  'members-group': `
    <svg viewBox="0 0 40 40" fill="none">
      <circle cx="15" cy="14" r="5" fill="#FCE2D2" stroke="${S}" stroke-width="1.7"/>
      <circle cx="26" cy="15.5" r="4.2" fill="#FCE2D2" stroke="${S}" stroke-width="1.7"/>
      <path d="M6.5 31 C6.5 25.5 10 23 15 23 C20 23 23.5 25.5 23.5 31 Z" fill="#9BD0F5" stroke="${S}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M21 31 C21.5 26.5 23.8 24.5 27 24.5 C30.5 24.5 33.5 26.5 33.5 31 Z" fill="#A6E3B7" stroke="${S}" stroke-width="1.7" stroke-linejoin="round"/>
    </svg>`,
  'excel-sheet': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="8" y="6" width="24" height="28" rx="3.5" fill="#E6F7EE" stroke="${S}" stroke-width="1.8"/>
      <rect x="8" y="6" width="24" height="8" rx="3" fill="#69C779" stroke="${S}" stroke-width="1.7"/>
      <line x1="16" y1="14" x2="16" y2="34" stroke="#A7DFB2" stroke-width="1.5"/>
      <line x1="8" y1="21" x2="32" y2="21" stroke="#A7DFB2" stroke-width="1.5"/>
      <line x1="8" y1="27.5" x2="32" y2="27.5" stroke="#A7DFB2" stroke-width="1.5"/>
    </svg>`,
  'pdf-doc': `
    <svg viewBox="0 0 40 40" fill="none">
      <rect x="8" y="6" width="24" height="28" rx="3.5" fill="#FDECEC" stroke="${S}" stroke-width="1.8"/>
      <rect x="11" y="18" width="18" height="9" rx="2" fill="#F26B8A" stroke="${S}" stroke-width="1.4"/>
      <text x="20" y="25" text-anchor="middle" font-size="7.5" font-weight="900" fill="#FFFFFF" font-family="Nunito,sans-serif">PDF</text>
      <line x1="13" y1="12" x2="27" y2="12" stroke="${S}" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`,
  'cloud-save': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M11 27 H29 C32.3 27 34.5 24.6 34.5 21.6 C34.5 18.8 32.4 16.6 29.7 16.3 C28.8 11.8 24.8 8.5 20 8.5 C15.4 8.5 11.6 11.6 10.6 15.9 C7.7 16.4 5.5 18.8 5.5 21.8 C5.5 24.8 7.9 27 11 27 Z" fill="#E6F2FD" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M20 17 V28 M16 24.5 L20 28.5 L24 24.5" stroke="${S}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  'cloud-restore': `
    <svg viewBox="0 0 40 40" fill="none">
      <path d="M11 27 H29 C32.3 27 34.5 24.6 34.5 21.6 C34.5 18.8 32.4 16.6 29.7 16.3 C28.8 11.8 24.8 8.5 20 8.5 C15.4 8.5 11.6 11.6 10.6 15.9 C7.7 16.4 5.5 18.8 5.5 21.8 C5.5 24.8 7.9 27 11 27 Z" fill="#F2ECFC" stroke="${S}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M20 28 V17 M16 20.5 L20 16.5 L24 20.5" stroke="${S}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  'ui-book': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5 C2 5.5 6 4 12 6.5 C18 4 22 5.5 22 5.5 V18.5 C22 18.5 18 17 12 19.5 C6 17 2 18.5 2 18.5 Z"/><path d="M12 6.5 V19.5"/></svg>`,
  'ui-eye': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12 C5 6.5 19 6.5 22 12 C19 17.5 5 17.5 2 12 Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  'ui-eye-off': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94 A10.9 10.9 0 0 1 12 19.5 C6 19.5 2.5 15 2 12 A11 11 0 0 1 6.2 6.8"/><path d="M9.9 4.4 A10.5 10.5 0 0 1 12 4.5 C18 4.5 21.5 9 22 12 A11 11 0 0 1 19.9 15.5"/><path d="M3 3 L21 21"/></svg>`,
  'ui-currency': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7 V17 M14.8 9.5 C14.8 8.2 9.4 8.2 9.4 10 C9.4 12 15 11.7 15 13.8 C15 15.6 9.2 15.6 9.2 14.2"/></svg>`,
  'ui-sort': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7 H20 M4 12 H15 M4 17 H10"/></svg>`,
  'ui-filter': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5 H20 L14 12.5 V19 L10 17 V12.5 Z"/></svg>`,
  'ui-plus': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5 V19 M5 12 H19"/></svg>`
};

export function icon(name) {
  return ICONS[name] || ICONS['other'];
}

export const PICKABLE_CATEGORY_ICONS = [
  'food', 'bill', 'snack', 'transport', 'medical', 'gift', 'shopping',
  'baby', 'beauty', 'clothes', 'arisan', 'installment', 'electricity',
  'other', 'salary', 'bonus', 'invest', 'business', 'angpao', 'wallet-piggy'
];

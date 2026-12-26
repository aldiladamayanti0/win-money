/**
 * win-money — Interactive SVG Charts
 * 1. Draggable / Rotatable Donut Chart with Non-Overlapping Floating Kawaii Badges
 * 2. Daily Cashflow Sparkline Chart for Buku Kas Summary Card
 */

import { icon } from './icons.js';
import { store, formatMoney, escapeHTML, safeHexColor } from './store.js';

export function renderSparklineSVG(transactions, monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const daily = new Array(daysInMonth).fill(0);

  for (const tx of transactions) {
    const day = Number(tx.date.slice(8, 10));
    if (day >= 1 && day <= daysInMonth && tx.type === 'expense') {
      daily[day - 1] += store.getTxAmountIDR(tx);
    }
  }

  const maxVal = Math.max(...daily, 1);
  const w = 120;
  const h = 38;
  const padY = 6;
  const points = daily.map((v, i) => {
    const x = (i / Math.max(daysInMonth - 1, 1)) * (w - 8) + 4;
    const yPos = h - padY - (v / maxVal) * (h - padY * 2);
    return [x, yPos];
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${(w - 4).toFixed(1)} ${(h - 2).toFixed(1)} L 4 ${(h - 2).toFixed(1)} Z`;
  const last = points[points.length - 1] || [w - 4, h - padY];

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#45A849" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#45A849" stop-opacity="0.01"/>
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#sparkGrad)"/>
      <path d="${linePath}" fill="none" stroke="#B7DDB9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3" fill="#EC558F" stroke="#FFFFFF" stroke-width="1.2"/>
    </svg>
  `;
}

function angularDiff(a, b) {
  const diff = Math.abs((a - b) % 360);
  return diff > 180 ? 360 - diff : diff;
}

export function mountRotatableDonut(container, {
  items,
  total,
  centerLabel,
  centerColor,
  hideBalances,
  currency,
  selectedId = null,
  onSelect = null
}) {
  if (!container) return;

  if (!items.length || total <= 0) {
    container.innerHTML = `
      <svg viewBox="0 0 320 320" width="100%" height="100%">
        <circle cx="160" cy="160" r="102" fill="none" stroke="#EFEAF0" stroke-width="46"/>
        <text x="160" y="152" text-anchor="middle" font-size="13" font-weight="700" fill="#8E8796">${escapeHTML(centerLabel)}</text>
        <text x="160" y="176" text-anchor="middle" font-size="16" font-weight="800" fill="#B2ABB9">Belum ada data</text>
      </svg>
    `;
    return;
  }

  let rotation = 0;
  const cx = 160;
  const cy = 160;
  const outerR = 112;
  const innerR = 54;
  const badgeR = 117;

  function polar(r, deg) {
    const rad = (deg - 90) * (Math.PI / 180);
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function donutSlicePath(startDeg, endDeg, rOuter, rInner) {
    if (endDeg - startDeg >= 359.9) {
      const p1 = polar(rOuter, 0);
      const p2 = polar(rOuter, 180);
      const i1 = polar(rInner, 180);
      const i2 = polar(rInner, 0);
      return `M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 1 1 ${p2.x} ${p2.y} A ${rOuter} ${rOuter} 0 1 1 ${p1.x} ${p1.y}
              M ${i2.x} ${i2.y} A ${rInner} ${rInner} 0 1 0 ${i1.x} ${i1.y} A ${rInner} ${rInner} 0 1 0 ${i2.x} ${i2.y} Z`;
    }
    const startOuter = polar(rOuter, startDeg);
    const endOuter = polar(rOuter, endDeg);
    const startInner = polar(rInner, endDeg);
    const endInner = polar(rInner, startDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return [
      `M ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
      `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
      `L ${startInner.x.toFixed(2)} ${startInner.y.toFixed(2)}`,
      `A ${rInner} ${rInner} 0 ${largeArc} 0 ${endInner.x.toFixed(2)} ${endInner.y.toFixed(2)}`,
      'Z'
    ].join(' ');
  }

  let cursor = 90;
  const slices = items.map(item => {
    const pct = (item.amount / total) * 100;
    const sweep = (item.amount / total) * 360;
    const s = {
      ...item,
      color: safeHexColor(item.color, '#EC558F'),
      pct,
      startDeg: cursor,
      endDeg: cursor + sweep,
      midDeg: cursor + sweep / 2
    };
    cursor += sweep;
    return s;
  });

  // Select top badges without angular overlap (minimum 26° separation)
  const badgedSlices = [];
  for (const s of slices) {
    if (s.pct < 5 || badgedSlices.length >= 6) continue;
    const overlaps = badgedSlices.some(other => angularDiff(other.midDeg, s.midDeg) < 26);
    if (!overlaps) badgedSlices.push(s);
  }

  function render() {
    const slicePaths = slices.map(s => {
      const isSelected = selectedId && selectedId === s.id;
      const rOut = isSelected ? outerR + 6 : outerR;
      const d = donutSlicePath(s.startDeg + rotation, s.endDeg + rotation, rOut, innerR);
      return `
        <path
          d="${d}"
          fill="${s.color}"
          stroke="var(--surface)"
          stroke-width="2"
          data-slice-id="${escapeHTML(s.id)}"
          style="cursor:pointer; transition: opacity 0.15s;"
          opacity="${selectedId && !isSelected ? 0.58 : 1}"
        />
      `;
    }).join('');

    const pctLabels = slices
      .filter(s => s.pct >= 4.8)
      .map(s => {
        const pos = polar((outerR + innerR) / 2, s.midDeg + rotation);
        return `
          <text
            x="${pos.x.toFixed(1)}"
            y="${(pos.y + 4).toFixed(1)}"
            text-anchor="middle"
            font-size="12"
            font-weight="800"
            fill="#FFFFFF"
            font-family="Nunito, sans-serif"
            pointer-events="none"
          >${Math.round(s.pct)}%</text>
        `;
      }).join('');

    const floatingBadges = badgedSlices.map(s => {
      const pos = polar(badgeR, s.midDeg + rotation);
      return `
        <div
          class="donut-floating-badge"
          data-slice-id="${escapeHTML(s.id)}"
          title="${escapeHTML(s.name)} (${Math.round(s.pct)}%)"
          style="
            position:absolute;
            left:${((pos.x / 320) * 100).toFixed(2)}%;
            top:${((pos.y / 320) * 100).toFixed(2)}%;
            transform:translate(-50%,-50%);
            width:38px;height:38px;
            border-radius:50%;
            background:var(--surface);
            border:2.5px solid ${s.color};
            box-shadow:0 4px 12px rgba(90,60,80,0.16);
            display:flex;align-items:center;justify-content:center;
            cursor:pointer;
            z-index:3;
          "
        >
          <div style="width:25px;height:25px;display:flex;align-items:center;justify-content:center;">
            ${icon(s.icon)}
          </div>
        </div>
      `;
    }).join('');

    const totalText = formatMoney(total, { currency, hide: hideBalances, fromIDR: true });
    const safeCenterColor = safeHexColor(centerColor, '#E55353');

    container.innerHTML = `
      <svg viewBox="0 0 320 320" width="100%" height="100%" style="display:block;overflow:visible;">
        ${slicePaths}
        ${pctLabels}
        <circle cx="${cx}" cy="${cy}" r="${innerR - 1}" fill="var(--surface)"/>
        <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--text-sub)" font-family="Plus Jakarta Sans, sans-serif">${escapeHTML(centerLabel)}</text>
        <line x1="${cx - 10}" y1="${cy - 5}" x2="${cx + 10}" y2="${cy - 5}" stroke="${safeCenterColor}" stroke-width="2.5" stroke-linecap="round"/>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="${totalText.length > 11 ? 13 : 15}" font-weight="900" fill="${safeCenterColor}" font-family="Nunito, sans-serif">${escapeHTML(totalText)}</text>
      </svg>
      ${floatingBadges}
    `;
  }

  render();

  let isDragging = false;
  let moved = false;
  let startAngle = 0;
  let startRotation = 0;

  function getPointerAngle(e) {
    const rect = container.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
  }

  container.onpointerdown = (e) => {
    isDragging = true;
    moved = false;
    startAngle = getPointerAngle(e);
    startRotation = rotation;
    container.setPointerCapture?.(e.pointerId);
  };

  container.onpointermove = (e) => {
    if (!isDragging) return;
    const currentAngle = getPointerAngle(e);
    const delta = currentAngle - startAngle;
    if (Math.abs(delta) > 3) moved = true;
    rotation = startRotation + delta;
    render();
  };

  container.onpointerup = (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (!moved && onSelect) {
      const target = e.target.closest('[data-slice-id]');
      if (target) onSelect(target.getAttribute('data-slice-id'));
    }
  };

  container.onpointercancel = () => {
    isDragging = false;
  };
}

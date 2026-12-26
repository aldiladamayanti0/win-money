/**
 * win-money — Professional Styled Excel (.xlsx) & PDF (.pdf) Report Exporters
 * - Uses bundled offline lib/exceljs.min.js for real multi-sheet styled .xlsx workbooks
 * - Uses bundled offline lib/jspdf.umd.min.js + jspdf.plugin.autotable.min.js for crisp .pdf reports
 * - Protects against CSV/Excel formula injection (=, +, -, @ prefixes)
 */

import {
  store,
  ACCOUNT_GROUPS,
  CURRENCIES,
  toBaseIDR,
  formatMoney,
  formatMonthFullID,
  todayISO
} from './store.js';

function safeExcelText(val) {
  const s = String(val ?? '').trim();
  if (/^[=+\-@\t\r]/.test(s)) return `'${s}`;
  return s;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function collectReportData(scope = 'month') {
  const { settings } = store.state;
  const activeBook = store.getActiveBook();
  const isMonth = scope === 'month';

  const transactions = isMonth
    ? store.getMonthTransactions(settings.selectedMonth, activeBook.id)
    : store.state.transactions
        .filter(t => t.bookId === activeBook.id)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date));

  let totalIncomeIDR = 0;
  let totalExpenseIDR = 0;
  let totalTransferIDR = 0;
  const catMap = new Map();

  for (const tx of transactions) {
    const idr = store.getTxAmountIDR(tx);
    if (tx.type === 'income') totalIncomeIDR += idr;
    else if (tx.type === 'expense') {
      totalExpenseIDR += idr;
      const cat = store.getCategoryById(tx.categoryId);
      const key = cat?.id || 'other';
      if (!catMap.has(key)) {
        catMap.set(key, { name: cat?.name || 'Lainnya', count: 0, totalIDR: 0 });
      }
      const entry = catMap.get(key);
      entry.count += 1;
      entry.totalIDR += idr;
    } else if (tx.type === 'transfer') {
      totalTransferIDR += idr;
    }
  }

  const categoryBreakdown = Array.from(catMap.values()).sort((a, b) => b.totalIDR - a.totalIDR);
  const walletTotals = store.getWalletTotalsIDR();
  const periodLabel = isMonth ? formatMonthFullID(settings.selectedMonth) : 'Semua Periode';
  const periodSlug = isMonth ? settings.selectedMonth : 'semua-periode';

  return {
    activeBook,
    periodLabel,
    periodSlug,
    transactions,
    totalIncomeIDR,
    totalExpenseIDR,
    totalTransferIDR,
    netBalanceIDR: totalIncomeIDR - totalExpenseIDR,
    categoryBreakdown,
    walletTotals,
    currency: settings.currency
  };
}

/**
 * Generates a neat, styled multi-sheet Microsoft Excel (.xlsx) workbook.
 */
export async function exportToExcelXLSX({ scope = 'month', user = null } = {}) {
  const ExcelJS = window.ExcelJS;
  if (!ExcelJS) {
    throw new Error('Library ExcelJS belum termuat. Muat ulang halaman dan coba lagi.');
  }

  const data = collectReportData(scope);
  const ownerName = user?.displayName || store.ownerName || 'Pemilik';
  const curObj = CURRENCIES[data.currency] || CURRENCIES.IDR;
  const numFmt = curObj.decimals > 0
    ? `"${curObj.symbol}"#,##0.00`
    : `"${curObj.symbol}"#,##0`;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'win-money';
  wb.created = new Date();

  const PINK_HEADER = 'FFEC558F';
  const PINK_SOFT = 'FFFCEBF2';
  const ZEBRA = 'FFFDF8FA';
  const BORDER_CLR = 'FFE7DCEB';

  const thinBorder = {
    top: { style: 'thin', color: { argb: BORDER_CLR } },
    left: { style: 'thin', color: { argb: BORDER_CLR } },
    bottom: { style: 'thin', color: { argb: BORDER_CLR } },
    right: { style: 'thin', color: { argb: BORDER_CLR } }
  };

  // =========================================================================
  // SHEET 1: RINGKASAN
  // =========================================================================
  const wsSum = wb.addWorksheet('Ringkasan', { views: [{ showGridLines: true }] });
  wsSum.columns = [
    { width: 28 },
    { width: 22 },
    { width: 16 },
    { width: 22 }
  ];

  // Title Banner
  wsSum.mergeCells('A1:D1');
  const titleCell = wsSum.getCell('A1');
  titleCell.value = 'LAPORAN KEUANGAN — WIN-MONEY';
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  wsSum.getRow(1).height = 32;

  // Meta Info
  const metaRows = [
    ['Pemilik Akun', safeExcelText(ownerName), 'Periode Laporan', data.periodLabel],
    ['Buku Kas', safeExcelText(data.activeBook.name), 'Tanggal Ekspor', todayISO()],
    ['Mata Uang Laporan', `${data.currency} (${curObj.symbol})`, 'Jumlah Transaksi', data.transactions.length]
  ];
  metaRows.forEach((vals, idx) => {
    const r = wsSum.getRow(idx + 2);
    r.values = vals;
    r.height = 20;
    [1, 3].forEach(c => {
      r.getCell(c).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF6B5868' } };
      r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_SOFT } };
    });
    [2, 4].forEach(c => {
      r.getCell(c).font = { name: 'Calibri', size: 10.5, bold: false, color: { argb: 'FF2F2A35' } };
    });
    for (let c = 1; c <= 4; c++) r.getCell(c).border = thinBorder;
  });

  // Financial Summary Table
  wsSum.getCell('A6').value = 'RINGKASAN ARUS KAS';
  wsSum.getCell('A6').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFD9427B' } };

  const sumHeader = wsSum.getRow(7);
  sumHeader.values = ['Indikator Keuangan', 'Nominal', 'Keterangan', 'Status'];
  sumHeader.height = 24;
  for (let c = 1; c <= 4; c++) {
    const cell = sumHeader.getCell(c);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
    cell.alignment = { vertical: 'middle', horizontal: c === 2 ? 'right' : 'left' };
    cell.border = thinBorder;
  }

  const rate = curObj.rate;
  const kpiRows = [
    ['Total Pemasukan', data.totalIncomeIDR / rate, 'Akumulasi pemasukan periode ini', 'Masuk', 'FF2E7D32'],
    ['Total Pengeluaran', data.totalExpenseIDR / rate, 'Akumulasi pengeluaran periode ini', 'Keluar', 'FFC62828'],
    ['Saldo Bersih Periode', data.netBalanceIDR / rate, 'Selisih Pemasukan - Pengeluaran', data.netBalanceIDR >= 0 ? 'Surplus' : 'Defisit', data.netBalanceIDR >= 0 ? 'FF2E7D32' : 'FFC62828'],
    ['Total Aset Bersih (Semua Dompet)', data.walletTotals.netWorth / rate, 'Total Aset dikurangi Hutang', 'Dompet', 'FF2F2A35']
  ];

  kpiRows.forEach((item, idx) => {
    const r = wsSum.getRow(8 + idx);
    r.values = [item[0], item[1], item[2], item[3]];
    r.height = 22;
    r.getCell(1).font = { name: 'Calibri', size: 11, bold: true };
    r.getCell(2).numFmt = numFmt;
    r.getCell(2).font = { name: 'Calibri', size: 11, bold: true, color: { argb: item[4] } };
    r.getCell(2).alignment = { horizontal: 'right', vertical: 'middle' };
    r.getCell(3).font = { name: 'Calibri', size: 10, color: { argb: 'FF6B5868' } };
    r.getCell(4).font = { name: 'Calibri', size: 10, bold: true, color: { argb: item[4] } };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).border = thinBorder;
      if (idx % 2 === 1) r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
    }
  });

  // Category Breakdown Table
  const catStart = 14;
  wsSum.getCell(`A${catStart}`).value = 'RINCIAN PENGELUARAN PER KATEGORI';
  wsSum.getCell(`A${catStart}`).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFD9427B' } };

  const catHead = wsSum.getRow(catStart + 1);
  catHead.values = ['Kategori', 'Total Pengeluaran', 'Transaksi', 'Porsi (%)'];
  catHead.height = 24;
  for (let c = 1; c <= 4; c++) {
    const cell = catHead.getCell(c);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
    cell.alignment = { vertical: 'middle', horizontal: c === 1 ? 'left' : 'right' };
    cell.border = thinBorder;
  }

  data.categoryBreakdown.forEach((cat, idx) => {
    const r = wsSum.getRow(catStart + 2 + idx);
    const pct = data.totalExpenseIDR > 0 ? cat.totalIDR / data.totalExpenseIDR : 0;
    r.values = [safeExcelText(cat.name), cat.totalIDR / rate, cat.count, pct];
    r.height = 20;
    r.getCell(2).numFmt = numFmt;
    r.getCell(3).alignment = { horizontal: 'right' };
    r.getCell(4).numFmt = '0.0%';
    r.getCell(4).alignment = { horizontal: 'right' };
    for (let c = 1; c <= 4; c++) {
      r.getCell(c).border = thinBorder;
      if (idx % 2 === 1) r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
    }
  });

  // =========================================================================
  // SHEET 2: DAFTAR TRANSAKSI
  // =========================================================================
  const wsTx = wb.addWorksheet('Daftar Transaksi', {
    views: [{ state: 'frozen', ySplit: 4 }]
  });

  wsTx.columns = [
    { width: 6 },  // No
    { width: 13 }, // Tanggal
    { width: 14 }, // Tipe
    { width: 18 }, // Kategori
    { width: 16 }, // Dompet
    { width: 14 }, // Anggota
    { width: 28 }, // Catatan
    { width: 18 }, // Pemasukan
    { width: 18 }, // Pengeluaran
    { width: 16 }  // Transfer
  ];

  wsTx.mergeCells('A1:J1');
  const txTitle = wsTx.getCell('A1');
  txTitle.value = `DAFTAR TRANSAKSI WIN-MONEY — ${data.activeBook.name.toUpperCase()} (${data.periodLabel.toUpperCase()})`;
  txTitle.font = { name: 'Calibri', size: 13.5, bold: true, color: { argb: 'FFFFFFFF' } };
  txTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
  txTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  wsTx.getRow(1).height = 28;

  wsTx.mergeCells('A2:J2');
  wsTx.getCell('A2').value = `Pemilik: ${safeExcelText(ownerName)}   |   Mata Uang: ${data.currency}   |   Diekspor: ${todayISO()}`;
  wsTx.getCell('A2').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF6B5868' } };
  wsTx.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };
  wsTx.getRow(2).height = 19;

  const txHead = wsTx.getRow(4);
  txHead.values = ['No', 'Tanggal', 'Tipe', 'Kategori', 'Dompet', 'Anggota', 'Catatan', 'Pemasukan', 'Pengeluaran', 'Transfer'];
  txHead.height = 25;
  for (let c = 1; c <= 10; c++) {
    const cell = txHead.getCell(c);
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
    cell.alignment = { vertical: 'middle', horizontal: c >= 8 ? 'right' : (c === 1 ? 'center' : 'left') };
    cell.border = thinBorder;
  }

  wsTx.autoFilter = { from: 'A4', to: 'J4' };

  data.transactions.forEach((tx, idx) => {
    const r = wsTx.getRow(5 + idx);
    const acc = store.getAccountById(tx.accountId);
    const toAcc = tx.toAccountId ? store.getAccountById(tx.toAccountId) : null;
    const cat = store.getCategoryById(tx.categoryId);
    const mem = store.getMemberById(tx.memberId);

    const valConverted = store.getTxAmountIDR(tx) / rate;
    const tipeLabel = tx.type === 'income' ? 'Pemasukan' : tx.type === 'transfer' ? 'Transfer' : 'Pengeluaran';
    const catLabel = tx.type === 'transfer' ? `Transfer → ${toAcc?.name || 'Akun'}` : (cat?.name || 'Lainnya');

    r.values = [
      idx + 1,
      tx.date,
      tipeLabel,
      safeExcelText(catLabel),
      safeExcelText(acc?.name || '-'),
      safeExcelText(mem?.name || '-'),
      safeExcelText(tx.note || '-'),
      tx.type === 'income' ? valConverted : null,
      tx.type === 'expense' ? valConverted : null,
      tx.type === 'transfer' ? valConverted : null
    ];
    r.height = 20;
    r.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };

    r.getCell(8).numFmt = numFmt;
    r.getCell(8).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF2E7D32' } };
    r.getCell(9).numFmt = numFmt;
    r.getCell(9).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFC62828' } };
    r.getCell(10).numFmt = numFmt;
    r.getCell(10).font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF1976D2' } };

    for (let c = 1; c <= 10; c++) {
      r.getCell(c).border = thinBorder;
      if (idx % 2 === 1) r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
    }
  });

  // Total Footer Row with Real Excel SUM Formulas!
  const lastDataRow = 4 + data.transactions.length;
  const totalRowNum = lastDataRow + 1;
  const totRow = wsTx.getRow(totalRowNum);
  totRow.height = 25;
  wsTx.mergeCells(`A${totalRowNum}:G${totalRowNum}`);
  totRow.getCell(1).value = 'TOTAL KESELURUHAN';
  totRow.getCell(1).alignment = { horizontal: 'right', vertical: 'middle' };

  if (data.transactions.length > 0) {
    totRow.getCell(8).value = { formula: `SUM(H5:H${lastDataRow})`, result: data.totalIncomeIDR / rate };
    totRow.getCell(9).value = { formula: `SUM(I5:I${lastDataRow})`, result: data.totalExpenseIDR / rate };
    totRow.getCell(10).value = { formula: `SUM(J5:J${lastDataRow})`, result: data.totalTransferIDR / rate };
  } else {
    totRow.getCell(8).value = 0;
    totRow.getCell(9).value = 0;
    totRow.getCell(10).value = 0;
  }

  for (let c = 1; c <= 10; c++) {
    const cell = totRow.getCell(c);
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF2F2A35' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_SOFT } };
    cell.border = {
      top: { style: 'medium', color: { argb: PINK_HEADER } },
      bottom: { style: 'medium', color: { argb: PINK_HEADER } },
      left: { style: 'thin', color: { argb: BORDER_CLR } },
      right: { style: 'thin', color: { argb: BORDER_CLR } }
    };
    if (c >= 8) cell.numFmt = numFmt;
  }

  // =========================================================================
  // SHEET 3: DOMPET & SALDO
  // =========================================================================
  const wsWal = wb.addWorksheet('Dompet & Saldo');
  wsWal.columns = [
    { width: 22 },
    { width: 22 },
    { width: 12 },
    { width: 20 },
    { width: 20 },
    { width: 28 }
  ];

  wsWal.mergeCells('A1:F1');
  wsWal.getCell('A1').value = 'DAFTAR DOMPET & SALDO — WIN-MONEY';
  wsWal.getCell('A1').font = { name: 'Calibri', size: 13.5, bold: true, color: { argb: 'FFFFFFFF' } };
  wsWal.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
  wsWal.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
  wsWal.getRow(1).height = 28;

  const wHead = wsWal.getRow(3);
  wHead.values = ['Nama Dompet', 'Grup', 'Mata Uang', 'Saldo Asli', `Setara (${data.currency})`, 'Catatan'];
  wHead.height = 24;
  for (let c = 1; c <= 6; c++) {
    const cell = wHead.getCell(c);
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK_HEADER } };
    cell.alignment = { vertical: 'middle', horizontal: c === 4 || c === 5 ? 'right' : 'left' };
    cell.border = thinBorder;
  }

  store.state.accounts.forEach((acc, idx) => {
    const grp = ACCOUNT_GROUPS.find(g => g.id === acc.group);
    const bal = store.getAccountBalance(acc.id);
    const balIDR = toBaseIDR(bal, acc.currency);
    const r = wsWal.getRow(4 + idx);
    r.values = [
      safeExcelText(acc.name),
      grp?.label || acc.group,
      acc.currency,
      bal,
      balIDR / rate,
      safeExcelText(acc.note || '-')
    ];
    r.height = 20;
    const accCur = CURRENCIES[acc.currency] || CURRENCIES.IDR;
    r.getCell(4).numFmt = accCur.decimals > 0 ? `"${accCur.symbol}"#,##0.00` : `"${accCur.symbol}"#,##0`;
    r.getCell(5).numFmt = numFmt;
    for (let c = 1; c <= 6; c++) {
      r.getCell(c).border = thinBorder;
      if (idx % 2 === 1) r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } };
    }
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  triggerBlobDownload(blob, `win-money-laporan-${data.periodSlug}.xlsx`);
  return true;
}

/**
 * Generates a neat, branded PDF financial report (.pdf) using jsPDF + autoTable.
 */
export function exportToPDF({ scope = 'month', user = null } = {}) {
  const jspdfNS = window.jspdf;
  if (!jspdfNS?.jsPDF) {
    throw new Error('Library PDF (jsPDF) belum termuat. Muat ulang halaman dan coba lagi.');
  }

  const data = collectReportData(scope);
  const ownerName = user?.displayName || store.ownerName || 'Pemilik';
  const doc = new jspdfNS.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const fmt = (idr) => formatMoney(idr, { currency: data.currency, fromIDR: true, hide: false });

  // ---- Top Rose-Pink Branded Banner ----
  doc.setFillColor(236, 85, 143);
  doc.rect(0, 0, pageW, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('win-money', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Laporan Keuangan Pribadi', 14, 22);
  doc.text(`Buku Kas: ${data.activeBook.name}  |  Periode: ${data.periodLabel}`, 14, 28);

  doc.setFontSize(9.5);
  doc.text(`Pemilik: ${ownerName}`, pageW - 14, 15, { align: 'right' });
  doc.text(`Dicetak: ${todayISO()}`, pageW - 14, 22, { align: 'right' });
  doc.text(`Mata Uang: ${data.currency}`, pageW - 14, 28, { align: 'right' });

  // ---- 3 KPI Summary Cards ----
  const cardY = 40;
  const cardW = (pageW - 28 - 8) / 3;
  const cardH = 20;

  const cards = [
    { label: 'TOTAL PEMASUKAN', value: fmt(data.totalIncomeIDR), bg: [233, 247, 234], fg: [46, 125, 50] },
    { label: 'TOTAL PENGELUARAN', value: fmt(data.totalExpenseIDR), bg: [253, 236, 236], fg: [198, 40, 40] },
    { label: 'SALDO BERSIH', value: fmt(data.netBalanceIDR), bg: [252, 235, 242], fg: data.netBalanceIDR >= 0 ? [46, 125, 50] : [198, 40, 40] }
  ];

  cards.forEach((c, i) => {
    const x = 14 + i * (cardW + 4);
    doc.setFillColor(...c.bg);
    doc.roundedRect(x, cardY, cardW, cardH, 3, 3, 'F');
    doc.setTextColor(110, 95, 110);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(c.label, x + 4, cardY + 6.5);
    doc.setTextColor(...c.fg);
    doc.setFontSize(12);
    doc.text(c.value, x + 4, cardY + 14.5);
  });

  let yPos = cardY + cardH + 8;

  // ---- Section 1: Category Breakdown ----
  if (data.categoryBreakdown.length > 0) {
    doc.setTextColor(217, 66, 123);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Ringkasan Pengeluaran per Kategori', 14, yPos);

    doc.autoTable({
      startY: yPos + 3,
      margin: { left: 14, right: 14 },
      head: [['Kategori', 'Transaksi', 'Porsi', 'Total']],
      body: data.categoryBreakdown.map(c => [
        c.name,
        `${c.count}x`,
        `${data.totalExpenseIDR > 0 ? ((c.totalIDR / data.totalExpenseIDR) * 100).toFixed(1) : '0.0'}%`,
        fmt(c.totalIDR)
      ]),
      styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [47, 42, 53] },
      headStyles: { fillColor: [236, 85, 143], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [253, 246, 249] },
      columnStyles: {
        1: { halign: 'center', cellWidth: 24 },
        2: { halign: 'right', cellWidth: 22 },
        3: { halign: 'right', fontStyle: 'bold', cellWidth: 38 }
      }
    });
    yPos = doc.lastAutoTable.finalY + 9;
  }

  // ---- Section 2: Detailed Transactions Table ----
  if (yPos > pageH - 45) {
    doc.addPage();
    yPos = 18;
  }

  doc.setTextColor(217, 66, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Daftar Transaksi (${data.transactions.length} Catatan)`, 14, yPos);

  const txRows = data.transactions.map((tx, idx) => {
    const acc = store.getAccountById(tx.accountId);
    const toAcc = tx.toAccountId ? store.getAccountById(tx.toAccountId) : null;
    const cat = store.getCategoryById(tx.categoryId);
    const mem = store.getMemberById(tx.memberId);
    const idr = store.getTxAmountIDR(tx);
    const tipe = tx.type === 'income' ? 'Masuk' : tx.type === 'transfer' ? 'Transfer' : 'Keluar';
    const catName = tx.type === 'transfer' ? `Transfer -> ${toAcc?.name || 'Akun'}` : (cat?.name || 'Lainnya');
    const signedVal = tx.type === 'expense' ? `-${fmt(idr)}` : tx.type === 'income' ? `+${fmt(idr)}` : fmt(idr);
    return [
      String(idx + 1),
      tx.date,
      tipe,
      catName,
      acc?.name || '-',
      mem?.name || '-',
      tx.note || '-',
      signedVal
    ];
  });

  doc.autoTable({
    startY: yPos + 3,
    margin: { left: 14, right: 14 },
    head: [['No', 'Tanggal', 'Tipe', 'Kategori', 'Dompet', 'Anggota', 'Catatan', 'Nominal']],
    body: txRows.length ? txRows : [['-', '-', '-', 'Belum ada transaksi pada periode ini', '-', '-', '-', '-']],
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [47, 42, 53], overflow: 'linebreak' },
    headStyles: { fillColor: [236, 85, 143], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [253, 246, 249] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { halign: 'center', cellWidth: 21 },
      2: { halign: 'center', cellWidth: 16 },
      3: { cellWidth: 25 },
      4: { cellWidth: 21 },
      5: { cellWidth: 18 },
      6: { cellWidth: 'auto' },
      7: { halign: 'right', fontStyle: 'bold', cellWidth: 30 }
    },
    didParseCell: (hook) => {
      if (hook.section === 'body' && hook.column.index === 7) {
        const text = String(hook.cell.raw || '');
        if (text.startsWith('-')) hook.cell.styles.textColor = [198, 40, 40];
        else if (text.startsWith('+')) hook.cell.styles.textColor = [46, 125, 50];
        else hook.cell.styles.textColor = [25, 118, 210];
      }
    }
  });

  yPos = doc.lastAutoTable.finalY + 9;

  // ---- Section 3: Wallet Summary ----
  if (yPos > pageH - 42) {
    doc.addPage();
    yPos = 18;
  }

  doc.setTextColor(217, 66, 123);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Ringkasan Dompet & Aset', 14, yPos);

  doc.autoTable({
    startY: yPos + 3,
    margin: { left: 14, right: 14 },
    head: [['Nama Dompet', 'Grup', 'Mata Uang', 'Saldo']],
    body: store.state.accounts.map(acc => {
      const grp = ACCOUNT_GROUPS.find(g => g.id === acc.group);
      const bal = store.getAccountBalance(acc.id);
      return [
        acc.name,
        grp?.label || acc.group,
        acc.currency,
        formatMoney(bal, { currency: acc.currency, fromIDR: false, hide: false })
      ];
    }),
    foot: [['Total Aset Bersih', '', data.currency, fmt(data.walletTotals.netWorth)]],
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [236, 85, 143], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [252, 235, 242], textColor: [47, 42, 53], fontStyle: 'bold' },
    columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } }
  });

  // ---- Page Numbers Footer ----
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(145, 135, 150);
    doc.text(
      `win-money — Laporan Keuangan Pribadi (${ownerName})`,
      14,
      pageH - 8
    );
    doc.text(
      `Halaman ${p} dari ${pageCount}`,
      pageW - 14,
      pageH - 8,
      { align: 'right' }
    );
  }

  doc.save(`win-money-laporan-${data.periodSlug}.pdf`);
  return true;
}

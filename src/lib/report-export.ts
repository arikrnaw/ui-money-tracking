import * as XLSX from 'xlsx'
import type { AnalyticsReportData } from '@/services/api'
import { formatCurrency } from './format'

interface TrendPoint {
  month: string
  label: string
  income: number
  expense: number
  net: number
}

const escapeHtml = (input: string) =>
  String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const safeFilename = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '')

export function exportReportToExcel(
  report: AnalyticsReportData,
  trend: TrendPoint[],
  periodLabel: string,
) {
  const wb = XLSX.utils.book_new()

  // Sheet 1: Ringkasan
  const summaryRows: Array<Array<string | number>> = [
    ['LAPORAN KEUANGAN — CHILO MONEY'],
    ['Buku Kas', report.household_name],
    ['Periode', periodLabel],
    ['Mata Uang', report.currency],
    ['Dicetak Pada', new Date(report.generated_at).toLocaleString('id-ID')],
    [],
    ['Metrik', 'Nilai'],
    ['Total Pemasukan', report.summary.total_income],
    ['Total Pengeluaran', report.summary.total_expense],
    ['Arus Kas Bersih (Surplus/Defisit)', report.summary.net_cashflow],
    ['Rasio Tabungan (%)', `${report.summary.savings_rate_pct}%`],
    ['Total Transfer', report.summary.total_transfer],
    ['Total Net Worth Saat Ini', report.summary.net_worth],
    ['Jumlah Transaksi', report.summary.transaction_count],
  ]
  if (report.behavior) {
    summaryRows.push(
      [],
      ['Perilaku Belanja', 'Nilai'],
      ['Rata-rata Pengeluaran / Hari', report.behavior.avg_daily_expense],
      ['Rata-rata per Transaksi Keluar', report.behavior.avg_expense_tx],
      ['Hari Terboros', report.behavior.peak_expense_day ? `${report.behavior.peak_expense_day.date} (${report.behavior.peak_expense_day.total})` : '-'],
    )
    if (report.behavior.forecast) {
      summaryRows.push(['Proyeksi Pengeluaran Akhir Bulan', report.behavior.forecast.projected_with_recurring])
    }
  }
  if (report.comparison) {
    summaryRows.push(
      [],
      ['Perbandingan vs Periode Sebelumnya', 'Selisih', 'Perubahan (%)'],
      ['Pemasukan', report.comparison.delta.income_diff, report.comparison.delta.income_pct !== null ? `${report.comparison.delta.income_pct}%` : '-'],
      ['Pengeluaran', report.comparison.delta.expense_diff, report.comparison.delta.expense_pct !== null ? `${report.comparison.delta.expense_pct}%` : '-'],
      ['Arus Kas Bersih', report.comparison.delta.net_diff, report.comparison.delta.net_pct !== null ? `${report.comparison.delta.net_pct}%` : '-'],
    )
  }
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows)
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 24 }, { wch: 16 }]
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan')

  // Sheet 2: Arus Kas
  const trendRows = [
    ['Periode / Tanggal', 'Pemasukan', 'Pengeluaran', 'Arus Kas Bersih'],
    ...trend.map((t) => [t.month, t.income, t.expense, t.net]),
  ]
  const wsTrend = XLSX.utils.aoa_to_sheet(trendRows)
  wsTrend['!cols'] = [{ wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }]
  XLSX.utils.book_append_sheet(wb, wsTrend, 'Arus Kas')

  // Sheet 3: Breakdown Kategori
  const catRows = [
    ['Tipe', 'Kategori', 'Jumlah Transaksi', 'Total', 'Porsi (%)'],
    ...report.expense_breakdown.map((c) => ['Pengeluaran', c.category_name, c.tx_count, c.total, c.share_pct]),
    ...report.income_breakdown.map((c) => ['Pemasukan', c.category_name, c.tx_count, c.total, c.share_pct]),
  ]
  const wsCat = XLSX.utils.aoa_to_sheet(catRows)
  wsCat['!cols'] = [{ wch: 14 }, { wch: 26 }, { wch: 18 }, { wch: 18 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, wsCat, 'Kategori')

  // Sheet 4: Per Dompet
  if (report.wallet_breakdown && report.wallet_breakdown.length > 0) {
    const walletRows = [
      ['Dompet', 'Tipe', 'Pemasukan', 'Pengeluaran', 'Arus Bersih', 'Transaksi', 'Porsi Pengeluaran (%)'],
      ...report.wallet_breakdown.map((w) => [
        w.wallet_name,
        w.wallet_type,
        w.income,
        w.expense,
        w.net,
        w.tx_count,
        w.expense_share_pct,
      ]),
    ]
    const wsWallet = XLSX.utils.aoa_to_sheet(walletRows)
    wsWallet['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 20 }]
    XLSX.utils.book_append_sheet(wb, wsWallet, 'Per Dompet')
  }

  // Sheet 5: Top Merchant
  if (report.top_merchants && report.top_merchants.length > 0) {
    const merchantRows = [
      ['Merchant / Pos', 'Frekuensi', 'Rata-rata', 'Total Pengeluaran', 'Porsi (%)'],
      ...report.top_merchants.map((m) => [m.name, m.tx_count, m.avg_amount, m.total, m.share_pct]),
    ]
    const wsMerchant = XLSX.utils.aoa_to_sheet(merchantRows)
    wsMerchant['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 18 }, { wch: 20 }, { wch: 12 }]
    XLSX.utils.book_append_sheet(wb, wsMerchant, 'Top Merchant')
  }

  // Sheet 6: Daftar Transaksi
  const txRows = [
    ['Tanggal', 'Tipe', 'Judul', 'Dompet', 'Dompet Tujuan', 'Kategori', 'Nominal', 'Biaya Admin', 'Merchant', 'Catatan'],
    ...report.transactions.map((tx) => [
      tx.date,
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : 'Transfer',
      tx.title,
      tx.wallet_name,
      tx.target_wallet_name || '',
      tx.category_name,
      tx.amount,
      tx.admin_fee,
      tx.merchant,
      tx.notes,
    ]),
  ]
  const wsTx = XLSX.utils.aoa_to_sheet(txRows)
  wsTx['!cols'] = [
    { wch: 12 },
    { wch: 13 },
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 16 },
    { wch: 13 },
    { wch: 18 },
    { wch: 30 },
  ]
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi')

  const filename = `Laporan-Chilo-Money-${safeFilename(periodLabel)}.xlsx`
  XLSX.writeFile(wb, filename)
}

export function exportReportToPdf(
  report: AnalyticsReportData,
  trend: TrendPoint[],
  periodLabel: string,
) {
  const fmt = (val: number) => formatCurrency(val, report.currency || 'IDR')
  const printedAt = new Date(report.generated_at).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  })

  const renderCategoryRows = (items: AnalyticsReportData['expense_breakdown']) => {
    if (!items.length) {
      return '<tr><td colspan="4" class="empty">Tidak ada data pada periode ini.</td></tr>'
    }
    return items
      .map(
        (c) => `
          <tr>
            <td><span class="dot" style="background:${escapeHtml(c.category_color)}"></span>${escapeHtml(c.category_name)}</td>
            <td class="num">${c.tx_count}x</td>
            <td class="num">${c.share_pct}%</td>
            <td class="num bold">${escapeHtml(fmt(c.total))}</td>
          </tr>
        `,
      )
      .join('')
  }

  const renderTrendRows = () =>
    trend
      .filter((t) => t.income > 0 || t.expense > 0)
      .map(
        (t) => `
          <tr>
            <td>${escapeHtml(t.month)}</td>
            <td class="num green">${escapeHtml(fmt(t.income))}</td>
            <td class="num red">${escapeHtml(fmt(t.expense))}</td>
            <td class="num bold ${t.net >= 0 ? 'green' : 'red'}">${t.net >= 0 ? '+' : '-'}${escapeHtml(fmt(Math.abs(t.net)))}</td>
          </tr>
        `,
      )
      .join('') || '<tr><td colspan="4" class="empty">Belum ada arus kas tercatat.</td></tr>'

  const renderWalletRows = () => {
    const list = report.wallet_breakdown || []
    if (!list.length) return '<tr><td colspan="4" class="empty">Belum ada aktivitas dompet.</td></tr>'
    return list
      .map(
        (w) => `
          <tr>
            <td><strong>${escapeHtml(w.wallet_name)}</strong> <span class="sub">(${w.tx_count}x)</span></td>
            <td class="num green">${escapeHtml(fmt(w.income))}</td>
            <td class="num red">${escapeHtml(fmt(w.expense))}</td>
            <td class="num bold ${w.net >= 0 ? 'green' : 'red'}">${w.net >= 0 ? '+' : '-'}${escapeHtml(fmt(Math.abs(w.net)))}</td>
          </tr>
        `,
      )
      .join('')
  }

  const renderMerchantRows = () => {
    const list = report.top_merchants || []
    if (!list.length) return '<tr><td colspan="4" class="empty">Belum ada data merchant.</td></tr>'
    return list
      .map(
        (m) => `
          <tr>
            <td>${escapeHtml(m.name)}</td>
            <td class="num">${m.tx_count}x</td>
            <td class="num">${m.share_pct}%</td>
            <td class="num bold red">${escapeHtml(fmt(m.total))}</td>
          </tr>
        `,
      )
      .join('')
  }

  const renderTxRows = () => {
    if (!report.transactions.length) {
      return '<tr><td colspan="5" class="empty">Tidak ada transaksi pada periode ini.</td></tr>'
    }
    return report.transactions
      .map((tx) => {
        const walletLabel = tx.target_wallet_name ? `${tx.wallet_name} → ${tx.target_wallet_name}` : tx.wallet_name
        const cls = tx.type === 'income' ? 'green' : tx.type === 'expense' ? 'red' : ''
        const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''
        return `
          <tr>
            <td class="nowrap">${escapeHtml(tx.date)}</td>
            <td><strong>${escapeHtml(tx.title)}</strong>${tx.merchant ? `<div class="sub">${escapeHtml(tx.merchant)}</div>` : ''}</td>
            <td>${escapeHtml(walletLabel)}</td>
            <td>${escapeHtml(tx.category_name)}</td>
            <td class="num bold nowrap ${cls}">${sign}${escapeHtml(fmt(tx.amount))}</td>
          </tr>
        `
      })
      .join('')
  }

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan Keuangan — ${escapeHtml(periodLabel)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 20px;
      font-size: 11px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #059669;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand { font-size: 18px; font-weight: 800; color: #047857; letter-spacing: -0.02em; }
    .subtitle { font-size: 12px; color: #475569; margin-top: 2px; }
    .meta { text-align: right; font-size: 10px; color: #64748b; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 18px;
    }
    .kpi {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .kpi-label { font-size: 9.5px; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-val { font-size: 14px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .green { color: #059669; }
    .red { color: #dc2626; }
    h2 {
      font-size: 12.5px;
      font-weight: 700;
      margin: 18px 0 8px;
      color: #0f172a;
      border-left: 3px solid #059669;
      padding-left: 8px;
    }
    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      break-inside: avoid;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    th, td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-size: 10px; font-weight: 700; color: #334155; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .bold { font-weight: 700; }
    .nowrap { white-space: nowrap; }
    .sub { font-size: 9.5px; color: #64748b; }
    .empty { text-align: center; color: #94a3b8; padding: 14px; }
    .dot { display: inline-block; width: 8px; height: 8px; border-radius: 99px; margin-right: 6px; }
    tr { break-inside: avoid; }
    .footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 9.5px; color: #94a3b8; display: flex; justify-content: space-between; }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Chilo Money — Laporan Keuangan</div>
      <div class="subtitle">${escapeHtml(report.household_name)} · Periode: <strong>${escapeHtml(periodLabel)}</strong></div>
    </div>
    <div class="meta">
      <div>Dicetak: ${escapeHtml(printedAt)}</div>
      <div>Total Transaksi: ${report.summary.transaction_count}</div>
      <div>Net Worth Saat Ini: <strong>${escapeHtml(fmt(report.summary.net_worth))}</strong></div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-label">Total Pemasukan</div>
      <div class="kpi-val green">${escapeHtml(fmt(report.summary.total_income))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Total Pengeluaran</div>
      <div class="kpi-val red">${escapeHtml(fmt(report.summary.total_expense))}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Arus Kas Bersih</div>
      <div class="kpi-val ${report.summary.net_cashflow >= 0 ? 'green' : 'red'}">
        ${report.summary.net_cashflow >= 0 ? '+' : '-'}${escapeHtml(fmt(Math.abs(report.summary.net_cashflow)))}
      </div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Rasio Tabungan</div>
      <div class="kpi-val">${report.summary.savings_rate_pct}%</div>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h2>Breakdown Pengeluaran</h2>
      <table>
        <thead><tr><th>Kategori</th><th class="num">Jml</th><th class="num">Porsi</th><th class="num">Total</th></tr></thead>
        <tbody>${renderCategoryRows(report.expense_breakdown)}</tbody>
      </table>
    </div>
    <div>
      <h2>Breakdown Pemasukan</h2>
      <table>
        <thead><tr><th>Kategori</th><th class="num">Jml</th><th class="num">Porsi</th><th class="num">Total</th></tr></thead>
        <tbody>${renderCategoryRows(report.income_breakdown)}</tbody>
      </table>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h2>Breakdown per Dompet</h2>
      <table>
        <thead><tr><th>Dompet</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Bersih</th></tr></thead>
        <tbody>${renderWalletRows()}</tbody>
      </table>
    </div>
    <div>
      <h2>Top Merchant Pengeluaran</h2>
      <table>
        <thead><tr><th>Merchant / Pos</th><th class="num">Jml</th><th class="num">Porsi</th><th class="num">Total</th></tr></thead>
        <tbody>${renderMerchantRows()}</tbody>
      </table>
    </div>
  </div>

  <h2>Ringkasan Arus Kas (${escapeHtml(periodLabel)})</h2>
  <table>
    <thead><tr><th>Tanggal / Bulan</th><th class="num">Pemasukan</th><th class="num">Pengeluaran</th><th class="num">Surplus / Defisit</th></tr></thead>
    <tbody>${renderTrendRows()}</tbody>
  </table>

  <h2>Rincian Transaksi (${report.transactions.length})</h2>
  <table>
    <thead><tr><th>Tanggal</th><th>Transaksi</th><th>Dompet</th><th>Kategori</th><th class="num">Nominal</th></tr></thead>
    <tbody>${renderTxRows()}</tbody>
  </table>

  <div class="footer">
    <span>Chilo Money — Personal &amp; Family Finance</span>
    <span>${escapeHtml(periodLabel)}</span>
  </div>
</body>
</html>`

  // Render via hidden iframe so popup blockers never interrupt printing/saving as PDF
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    throw new Error('Browser tidak mendukung preview cetak PDF.')
  }
  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 1500)
  }, 250)
}

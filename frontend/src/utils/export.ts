import type { ComparisonResponse } from '../types/comparison'

function fmtNum(v: number | null): string {
  if (v === null) return 'N/A'
  return v.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

// ── CSV ─────────────────────────────────────────────────────────────────────

export function exportComparisonCSV(data: ComparisonResponse): void {
  const headers = ['Upazila', 'Old Value (A)', 'New Value (B)', 'Difference', 'Growth %']
  const rows = data.rows.map(r => [
    r.upazila,
    fmtNum(r.value_a),
    fmtNum(r.value_b),
    fmtNum(r.difference),
    r.growth_percent !== null ? fmtNum(r.growth_percent) + '%' : 'N/A',
  ])

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, `comparison_${data.column}.csv`)
}

// ── Excel ────────────────────────────────────────────────────────────────────

export async function exportComparisonExcel(data: ComparisonResponse): Promise<void> {
  const XLSX = await import('xlsx')

  const sheetData: (string | number | null)[][] = [
    ['Upazila', 'Old Value (A)', 'New Value (B)', 'Difference', 'Growth %'],
    ...data.rows.map(r => [
      r.upazila,
      r.value_a,
      r.value_b,
      r.difference,
      r.growth_percent,
    ]),
  ]

  const ws = XLSX.utils.aoa_to_sheet(sheetData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Comparison')

  // Stats sheet
  const statsRows: (string | number | null)[][] = [
    ['Metric', 'Upazila', 'Value'],
    ['Avg Growth %', '', data.stats.avg_growth],
    ['Highest Growth', data.stats.highest_growth?.upazila ?? '', data.stats.highest_growth?.growth_percent ?? null],
    ['Lowest Growth', data.stats.lowest_growth?.upazila ?? '', data.stats.lowest_growth?.growth_percent ?? null],
    ['Max Increase', data.stats.max_increase?.upazila ?? '', data.stats.max_increase?.difference ?? null],
    ['Max Decrease', data.stats.max_decrease?.upazila ?? '', data.stats.max_decrease?.difference ?? null],
  ]
  const ws2 = XLSX.utils.aoa_to_sheet(statsRows)
  XLSX.utils.book_append_sheet(wb, ws2, 'Stats')

  XLSX.writeFile(wb, `comparison_${data.column}.xlsx`)
}

// ── PDF ──────────────────────────────────────────────────────────────────────

export async function exportComparisonPDF(data: ComparisonResponse): Promise<void> {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const doc = new jsPDF({ orientation: 'landscape' })

  doc.setFontSize(14)
  doc.text(
    `Dataset Comparison — ${data.column}`,
    doc.internal.pageSize.getWidth() / 2,
    15,
    { align: 'center' },
  )
  doc.setFontSize(10)
  doc.text(
    `${data.dataset_a.name} (A)  vs  ${data.dataset_b.name} (B)`,
    doc.internal.pageSize.getWidth() / 2,
    22,
    { align: 'center' },
  )

  autoTable(doc, {
    startY: 28,
    head: [['Upazila', 'Old Value (A)', 'New Value (B)', 'Difference', 'Growth %']],
    body: data.rows.map(r => [
      r.upazila,
      fmtNum(r.value_a),
      fmtNum(r.value_b),
      fmtNum(r.difference),
      r.growth_percent !== null ? fmtNum(r.growth_percent) + '%' : 'N/A',
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [88, 28, 135] },
    alternateRowStyles: { fillColor: [245, 245, 255] },
  })

  doc.save(`comparison_${data.column}.pdf`)
}

// ── Helper ───────────────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}


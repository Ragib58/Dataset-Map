import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowUp,
  BarChart2,
  Calculator,
  Minus,
  Sigma,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { datasetsApi } from '../api/datasets'
import { DatasetSelector, ColumnSelector } from '../components/DatasetColumnSelector'
import TopNavbar from '../components/layout/TopNavbar'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import { fmt } from '../utils/choropleth'

// ── Stat computation ──────────────────────────────────────────────────────────

interface Stats {
  max: number
  min: number
  avg: number
  median: number
  total: number
  count: number
}

function computeStats(values: number[]): Stats | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const n = sorted.length
  const total = values.reduce((s, v) => s + v, 0)
  const avg = total / n
  const median =
    n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)]
  return { max: sorted[n - 1], min: sorted[0], avg, median, total, count: n }
}

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: string
  icon: typeof Calculator
  gradient: string
  glow: string
}

function StatCard({ label, value, icon: Icon, gradient, glow }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/[0.055] border border-slate-200 dark:border-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.12] rounded-2xl p-5 transition-all duration-300 group">
      <div
        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg ${glow} group-hover:scale-110 transition-transform duration-300 mb-4`}
      >
        <Icon size={18} className="text-white" />
      </div>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-slate-500 dark:text-white/40 text-sm mt-0.5">{label}</p>
    </div>
  )
}

// ── Ranking table ─────────────────────────────────────────────────────────────

interface RankTableProps {
  title: string
  icon: typeof TrendingUp
  rows: { upazila: string; value: number }[]
  accentClass: string
  badgeClass: string
}

function RankTable({ title, icon: Icon, rows, accentClass, badgeClass }: RankTableProps) {
  return (
    <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
      <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.05]">
        <Icon size={15} className={accentClass} />
        <h3 className="text-slate-900 dark:text-white font-medium text-sm">{title}</h3>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 dark:border-white/[0.04]">
            <th className="text-left px-5 py-2.5 text-slate-400 dark:text-white/25 text-xs font-medium uppercase tracking-wider w-8">#</th>
            <th className="text-left px-5 py-2.5 text-slate-400 dark:text-white/25 text-xs font-medium uppercase tracking-wider">Upazila</th>
            <th className="text-right px-5 py-2.5 text-slate-400 dark:text-white/25 text-xs font-medium uppercase tracking-wider">Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 dark:divide-white/[0.03]">
          {rows.map((row, i) => (
            <tr key={row.upazila} className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors">
              <td className="px-5 py-3 text-slate-400 dark:text-white/25 text-xs tabular-nums">{i + 1}</td>
              <td className="px-5 py-3 text-slate-700 dark:text-white/80 font-medium">{row.upazila}</td>
              <td className="px-5 py-3 text-right">
                <span className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-semibold tabular-nums ${badgeClass}`}>
                  {fmt(row.value)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [datasetId, setDatasetId] = useState<number | null>(null)
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null)

  const { data: dataset } = useQuery({
    queryKey: ['dataset', datasetId],
    queryFn: () => datasetsApi.getById(datasetId!),
    enabled: datasetId !== null,
  })

  const { data: rows, isLoading } = useQuery({
    queryKey: ['dataset-all-rows', datasetId],
    queryFn: () => datasetsApi.getAllRows(datasetId!),
    enabled: datasetId !== null,
    staleTime: 5 * 60_000,
  })

  const entries = useMemo(() => {
    if (!rows || !selectedColumn) return []
    return rows
      .map((r) => ({ upazila: r.upazila, value: Number(r.data[selectedColumn]) }))
      .filter((e) => !isNaN(e.value))
  }, [rows, selectedColumn])

  const values = useMemo(() => entries.map((e) => e.value), [entries])
  const stats = useMemo(() => computeStats(values), [values])

  const top10 = useMemo(
    () => [...entries].sort((a, b) => b.value - a.value).slice(0, 10),
    [entries],
  )
  const bottom10 = useMemo(
    () => [...entries].sort((a, b) => a.value - b.value).slice(0, 10),
    [entries],
  )

  const statCards: StatCardProps[] = stats
    ? [
        {
          label: 'Maximum',
          value: fmt(stats.max),
          icon: ArrowUp,
          gradient: 'from-emerald-500 to-emerald-700',
          glow: 'shadow-emerald-500/20',
        },
        {
          label: 'Minimum',
          value: fmt(stats.min),
          icon: ArrowDown,
          gradient: 'from-rose-500 to-rose-700',
          glow: 'shadow-rose-500/20',
        },
        {
          label: 'Average',
          value: fmt(stats.avg),
          icon: Calculator,
          gradient: 'from-blue-500 to-blue-700',
          glow: 'shadow-blue-500/20',
        },
        {
          label: 'Median',
          value: fmt(stats.median),
          icon: Minus,
          gradient: 'from-purple-500 to-purple-700',
          glow: 'shadow-purple-500/20',
        },
        {
          label: 'Total',
          value: fmt(stats.total),
          icon: Sigma,
          gradient: 'from-amber-500 to-amber-700',
          glow: 'shadow-amber-500/20',
        },
        {
          label: 'Upazilas',
          value: stats.count.toLocaleString(),
          icon: BarChart2,
          gradient: 'from-slate-500 to-slate-700',
          glow: 'shadow-slate-500/20',
        },
      ]
    : []

  const handleDatasetChange = (id: number) => {
    setDatasetId(id)
    setSelectedColumn(null)
  }

  const ready = !!selectedColumn && !isLoading && stats !== null

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <DatasetSelector value={datasetId} onChange={handleDatasetChange} />
          {dataset?.columns && (
            <ColumnSelector
              columns={dataset.columns}
              value={selectedColumn}
              onChange={setSelectedColumn}
            />
          )}
          {isLoading && <Spinner size="sm" />}
        </div>

        {!datasetId ? (
          <EmptyState
            icon={BarChart2}
            title="Select a dataset"
            description="Choose a dataset and a numeric column to compute statistics."
          />
        ) : !selectedColumn ? (
          <EmptyState
            icon={BarChart2}
            title="Select a column"
            description="Choose a numeric column to analyse."
          />
        ) : isLoading ? (
          <div className="flex justify-center py-20"><Spinner size="md" /></div>
        ) : !ready ? (
          <EmptyState
            icon={BarChart2}
            title="No numeric data"
            description="The selected column has no valid numeric values."
          />
        ) : (
          <>
            {/* Stat cards */}
            <section>
              <h2 className="text-slate-900 dark:text-white font-semibold mb-4">
                Statistics —{' '}
                <span className="text-purple-600 dark:text-purple-400">{selectedColumn}</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
                {statCards.map((c) => <StatCard key={c.label} {...c} />)}
              </div>
            </section>

            {/* Top / Bottom tables */}
            <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <RankTable
                title="Top 10 Upazilas"
                icon={TrendingUp}
                rows={top10}
                accentClass="text-emerald-500 dark:text-emerald-400"
                badgeClass="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              />
              <RankTable
                title="Bottom 10 Upazilas"
                icon={TrendingDown}
                rows={bottom10}
                accentClass="text-rose-500 dark:text-rose-400"
                badgeClass="bg-rose-500/15 text-rose-700 dark:text-rose-300"
              />
            </section>
          </>
        )}
      </main>
    </div>
  )
}

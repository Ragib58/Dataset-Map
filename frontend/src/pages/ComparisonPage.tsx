import { useState, useMemo, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart2,
  TrendingUp,
  Activity,
  Table2,
  Map as MapIcon,
  Download,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Minus,
} from 'lucide-react'
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet'
import type { StyleFunction, LeafletMouseEvent } from 'leaflet'
import L from 'leaflet'
import { datasetsApi } from '../api/datasets'
import { extractUpazilaName, normalizeName } from '../utils/choropleth'
import {
  exportComparisonCSV,
  exportComparisonExcel,
  exportComparisonPDF,
} from '../utils/export'
import type { ComparisonRow } from '../types/comparison'
import SideBySideBarChart from '../components/charts/SideBySideBarChart'
import TrendLineChart from '../components/charts/TrendLineChart'
import GrowthChart from '../components/charts/GrowthChart'

// ── Types ────────────────────────────────────────────────────────────────────

interface GeoJsonData {
  type: string
  features: Array<{
    type: string
    properties: Record<string, unknown>
    geometry: unknown
  }>
}

type TabId = 'bar' | 'trend' | 'growth' | 'map' | 'table'

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'bar',    label: 'Side-by-Side',  icon: BarChart2  },
  { id: 'trend',  label: 'Trend Lines',   icon: TrendingUp },
  { id: 'growth', label: 'Growth',        icon: Activity   },
  { id: 'map',    label: 'Diff Map',      icon: MapIcon    },
  { id: 'table',  label: 'Table',         icon: Table2     },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function getDiffColor(growthPercent: number | null, maxAbsGrowth: number): string {
  if (growthPercent === null) return '#1f2937'
  if (Math.abs(growthPercent) < 0.001) return '#374151'
  const ratio = Math.min(Math.abs(growthPercent) / Math.max(maxAbsGrowth, 0.001), 1)
  if (growthPercent > 0) return `hsl(142, 70%, ${Math.round(25 + ratio * 30)}%)`
  return `hsl(0, 70%, ${Math.round(25 + ratio * 30)}%)`
}

function fmtNum(v: number | null, decimals = 2): string {
  if (v === null) return '—'
  if (Math.abs(v) >= 1_000_000) return (v / 1_000_000).toFixed(2) + 'M'
  if (Math.abs(v) >= 1_000) return (v / 1_000).toFixed(1) + 'K'
  return v.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

function GrowthBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-slate-400">—</span>
  const pos = value > 0.001
  const neg = value < -0.001
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono text-xs ${
        pos ? 'text-green-500 dark:text-green-400' : neg ? 'text-red-500 dark:text-red-400' : 'text-slate-400'
      }`}
    >
      {pos ? <ArrowUp size={11} /> : neg ? <ArrowDown size={11} /> : <Minus size={11} />}
      {Math.abs(value).toFixed(2)}%
    </span>
  )
}

// ── Dataset + Column selectors ────────────────────────────────────────────────

function DatasetSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | null
  onChange: (id: number) => void
}) {
  const { data } = useQuery({
    queryKey: ['datasets-all'],
    queryFn: () => datasetsApi.list(1, 100, ''),
    staleTime: 60_000,
  })

  return (
    <div className="flex flex-col gap-1.5 flex-1 min-w-0">
      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</label>
      <select
        value={value ?? ''}
        onChange={e => onChange(Number(e.target.value))}
        className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40 truncate"
      >
        <option value="">Select dataset…</option>
        {data?.data.map(ds => (
          <option key={ds.id} value={ds.id}>
            {ds.name} {ds.year ? `(${ds.year})` : ''}
          </option>
        ))}
      </select>
    </div>
  )
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  title,
  upazila,
  value,
  suffix = '',
  accent,
}: {
  title: string
  upazila?: string | null
  value?: number | null
  suffix?: string
  accent: string
}) {
  return (
    <div className={`rounded-2xl border p-4 ${accent}`}>
      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">{title}</p>
      {upazila && <p className="text-sm text-slate-900 dark:text-white font-semibold truncate">{upazila}</p>}
      {value !== undefined && value !== null && (
        <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
          {fmtNum(value)}{suffix}
        </p>
      )}
    </div>
  )
}

// ── Export dropdown ───────────────────────────────────────────────────────────

function ExportMenu({ onCSV, onExcel, onPDF }: { onCSV(): void; onExcel(): void; onPDF(): void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-white/10 rounded-xl text-sm text-slate-900 dark:text-white transition-colors"
      >
        <Download size={15} />
        Export
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl z-10 overflow-hidden">
          {[
            { label: 'CSV', action: onCSV },
            { label: 'Excel (.xlsx)', action: onExcel },
            { label: 'PDF', action: onPDF },
          ].map(item => (
            <button
              key={item.label}
              onClick={() => { item.action(); setOpen(false) }}
              className="w-full px-4 py-2.5 text-left text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ComparisonPage() {
  const [datasetAId, setDatasetAId] = useState<number | null>(null)
  const [datasetBId, setDatasetBId] = useState<number | null>(null)
  const [column, setColumn] = useState<string>('')
  const [activeTab, setActiveTab] = useState<TabId>('bar')
  const [tablePage, setTablePage] = useState(1)
  const [geoJson, setGeoJson] = useState<GeoJsonData | null>(null)
  const TABLE_PER_PAGE = 20

  const { data: dsA } = useQuery({
    queryKey: ['dataset', datasetAId],
    queryFn: () => datasetsApi.getById(datasetAId!),
    enabled: !!datasetAId,
  })
  const { data: dsB } = useQuery({
    queryKey: ['dataset', datasetBId],
    queryFn: () => datasetsApi.getById(datasetBId!),
    enabled: !!datasetBId,
  })

  const commonColumns = useMemo(() => {
    if (!dsA || !dsB) return []
    const bNumeric = new Set(
      dsB.columns.filter(c => c.data_type === 'numeric').map(c => c.column_name),
    )
    return dsA.columns.filter(
      c => c.data_type === 'numeric' && bNumeric.has(c.column_name),
    )
  }, [dsA, dsB])

  useEffect(() => {
    if (commonColumns.length > 0 && !column) {
      setColumn(commonColumns[0].column_name)
    }
  }, [commonColumns, column])

  const {
    data: result,
    isFetching,
    isError,
  } = useQuery({
    queryKey: ['comparison', datasetAId, datasetBId, column],
    queryFn: () => datasetsApi.comparison(datasetAId!, datasetBId!, column),
    enabled: !!(datasetAId && datasetBId && column),
    staleTime: 60_000,
  })

  useEffect(() => {
    if (activeTab !== 'map') return
    fetch('/bangladesh-upazilas.geojson')
      .then(r => r.ok ? r.json() : null)
      .then(d => setGeoJson(d))
      .catch(() => {})
  }, [activeTab])

  const valueMap = useMemo(() => {
    const m = new Map<string, number | null>()
    result?.rows.forEach(r => m.set(normalizeName(r.upazila), r.growth_percent))
    return m
  }, [result])

  const maxAbsGrowth = useMemo(() => {
    if (!result) return 1
    return Math.max(
      1,
      ...result.rows.map(r => Math.abs(r.growth_percent ?? 0)),
    )
  }, [result])

  const styleFunc: StyleFunction = useMemo(() => (feature) => {
    if (!feature?.properties) return { fillColor: '#1f2937', weight: 0.5, color: '#374155', fillOpacity: 0.85 }
    const name = normalizeName(extractUpazilaName(feature.properties as Record<string, unknown>))
    const val = valueMap.get(name) ?? null
    return {
      fillColor: getDiffColor(val, maxAbsGrowth),
      weight: 0.5,
      color: '#374155',
      fillOpacity: 0.85,
    }
  }, [valueMap, maxAbsGrowth])

  function onEachFeature(feature: GeoJsonData['features'][0], layer: L.Layer) {
    if (!feature.properties) return
    const name = extractUpazilaName(feature.properties as Record<string, unknown>)
    const key = normalizeName(name)
    const val = valueMap.get(key)
    const growth = val !== undefined && val !== null ? `${val.toFixed(2)}%` : 'No data'
    ;(layer as L.Path).bindTooltip(
      `<div style="font-size:12px"><strong>${name}</strong><br/>Growth: ${growth}</div>`,
      { sticky: true, opacity: 0.9 },
    )
    layer.on({
      mouseover: (e: LeafletMouseEvent) => {
        const target = e.target as L.Path
        target.setStyle({ weight: 2, color: '#fff', fillOpacity: 0.95 })
        target.bringToFront()
      },
      mouseout: (e: LeafletMouseEvent) => {
        const target = e.target as L.Path
        target.setStyle({ weight: 0.5, color: '#374155', fillOpacity: 0.85 })
      },
    })
  }

  const labelA = result?.dataset_a.name ?? 'Dataset A'
  const labelB = result?.dataset_b.name ?? 'Dataset B'

  const pagedRows = result?.rows.slice((tablePage - 1) * TABLE_PER_PAGE, tablePage * TABLE_PER_PAGE) ?? []
  const totalPages = Math.ceil((result?.rows.length ?? 0) / TABLE_PER_PAGE)

  const canCompare = !!(datasetAId && datasetBId && column)
  const ready = !!result && !isFetching

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
      <div className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dataset Comparison</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Compare two datasets across all upazilas for any shared numeric column.
          </p>
        </div>

        {/* Selectors */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.06] rounded-2xl p-5">
          <div className="flex flex-wrap gap-4">
            <DatasetSelect label="Dataset A (Old)" value={datasetAId} onChange={id => { setDatasetAId(id); setColumn('') }} />
            <DatasetSelect label="Dataset B (New)" value={datasetBId} onChange={id => { setDatasetBId(id); setColumn('') }} />

            <div className="flex flex-col gap-1.5 flex-1 min-w-[180px]">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Metric Column</label>
              <select
                value={column}
                onChange={e => setColumn(e.target.value)}
                disabled={commonColumns.length === 0}
                className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/40 disabled:opacity-40"
              >
                <option value="">
                  {!datasetAId || !datasetBId
                    ? 'Select both datasets first'
                    : commonColumns.length === 0
                    ? 'No common numeric columns'
                    : 'Select column…'}
                </option>
                {commonColumns.map(c => (
                  <option key={c.column_name} value={c.column_name}>
                    {c.column_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {datasetAId && datasetBId && datasetAId === datasetBId && (
            <p className="mt-3 text-sm text-amber-500 dark:text-amber-400/80">
              Dataset A and B are the same — comparison will show zero difference.
            </p>
          )}
        </div>

        {/* Loading / error / empty */}
        {isFetching && canCompare && (
          <div className="flex items-center justify-center h-40 text-slate-500 dark:text-slate-400">
            <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mr-3" />
            Loading comparison…
          </div>
        )}
        {isError && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 text-red-600 dark:text-red-300 text-sm">
            Failed to load comparison. Check that both datasets have the selected column.
          </div>
        )}

        {/* Results */}
        {ready && result && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
              <StatCard
                title="Avg Growth"
                value={result.stats.avg_growth}
                suffix="%"
                accent="bg-purple-500/10 border-purple-500/20"
              />
              <StatCard
                title="Highest Growth"
                upazila={result.stats.highest_growth?.upazila}
                value={result.stats.highest_growth?.growth_percent}
                suffix="%"
                accent="bg-green-500/10 border-green-500/20"
              />
              <StatCard
                title="Lowest Growth"
                upazila={result.stats.lowest_growth?.upazila}
                value={result.stats.lowest_growth?.growth_percent}
                suffix="%"
                accent="bg-red-500/10 border-red-500/20"
              />
              <StatCard
                title="Max Increase"
                upazila={result.stats.max_increase?.upazila}
                value={result.stats.max_increase?.difference}
                accent="bg-cyan-500/10 border-cyan-500/20"
              />
              <StatCard
                title="Max Decrease"
                upazila={result.stats.max_decrease?.upazila}
                value={result.stats.max_decrease?.difference}
                accent="bg-orange-500/10 border-orange-500/20"
              />
            </div>

            {/* Chart / map / table panel */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
              {/* Tab bar + export */}
              <div className="flex items-center justify-between px-5 pt-4 border-b border-slate-100 dark:border-white/[0.06] pb-0">
                <div className="flex gap-1 overflow-x-auto">
                  {TABS.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'border-purple-500 text-purple-700 dark:text-white bg-purple-500/10'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <tab.icon size={13} />
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="ml-4 mb-2 shrink-0">
                  <ExportMenu
                    onCSV={() => exportComparisonCSV(result)}
                    onExcel={() => exportComparisonExcel(result)}
                    onPDF={() => exportComparisonPDF(result)}
                  />
                </div>
              </div>

              <div className="p-5">
                {activeTab === 'bar' && (
                  <SideBySideBarChart rows={result.rows} labelA={labelA} labelB={labelB} topN={20} />
                )}

                {activeTab === 'trend' && (
                  <TrendLineChart rows={result.rows} labelA={labelA} labelB={labelB} />
                )}

                {activeTab === 'growth' && (
                  <GrowthChart rows={result.rows} topN={30} />
                )}

                {activeTab === 'map' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-green-600 inline-block" /> Increase
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-red-600 inline-block" /> Decrease
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-slate-400 dark:bg-slate-700 inline-block" /> No change
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-slate-300 dark:bg-slate-800 inline-block" /> No data
                      </span>
                    </div>

                    {geoJson ? (
                      <div className="rounded-xl overflow-hidden" style={{ height: 500 }}>
                        <MapContainer
                          center={[23.685, 90.356]}
                          zoom={7}
                          style={{ height: '100%', width: '100%' }}
                          scrollWheelZoom
                        >
                          <TileLayer
                            attribution='&copy; <a href="https://carto.com">CartoDB</a>'
                            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                          />
                          <GeoJSON
                            key={`diffmap-${column}-${valueMap.size}`}
                            data={geoJson as never}
                            style={styleFunc as never}
                            onEachFeature={onEachFeature as never}
                          />
                        </MapContainer>
                      </div>
                    ) : (
                      <div className="h-64 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 text-sm gap-2 bg-slate-100 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-300 dark:border-white/10">
                        <MapIcon size={32} className="opacity-30" />
                        <p>Place <code className="text-slate-600 dark:text-slate-300 text-xs">bangladesh-upazilas.geojson</code> in <code className="text-slate-600 dark:text-slate-300 text-xs">frontend/public/</code></p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'table' && (
                  <div className="space-y-4">
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.06]">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-slate-800/60">
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">#</th>
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Upazila</th>
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Old Value (A)</th>
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">New Value (B)</th>
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Difference</th>
                            <th className="px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">Growth %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagedRows.map((row: ComparisonRow, i: number) => (
                            <tr
                              key={row.upazila}
                              className="border-b border-slate-100 dark:border-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
                            >
                              <td className="px-4 py-3 text-slate-400 dark:text-slate-500 font-mono text-xs">
                                {(tablePage - 1) * TABLE_PER_PAGE + i + 1}
                              </td>
                              <td className="px-4 py-3 text-slate-900 dark:text-white font-medium">{row.upazila}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtNum(row.value_a)}</td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono text-xs">{fmtNum(row.value_b)}</td>
                              <td className={`px-4 py-3 font-mono text-xs ${
                                (row.difference ?? 0) > 0 ? 'text-green-600 dark:text-green-400' :
                                (row.difference ?? 0) < 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400'
                              }`}>
                                {row.difference !== null && row.difference > 0 ? '+' : ''}{fmtNum(row.difference)}
                              </td>
                              <td className="px-4 py-3">
                                <GrowthBadge value={row.growth_percent} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between text-sm">
                        <p className="text-slate-400 dark:text-slate-400 text-xs">
                          Showing {(tablePage - 1) * TABLE_PER_PAGE + 1}–{Math.min(tablePage * TABLE_PER_PAGE, result.rows.length)} of {result.rows.length}
                        </p>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setTablePage(p => Math.max(1, p - 1))}
                            disabled={tablePage === 1}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                          >
                            Prev
                          </button>
                          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                            const p = totalPages <= 7 ? i + 1 : tablePage <= 4 ? i + 1 : tablePage + i - 3
                            if (p < 1 || p > totalPages) return null
                            return (
                              <button
                                key={p}
                                onClick={() => setTablePage(p)}
                                className={`px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                                  tablePage === p
                                    ? 'bg-purple-600 border-purple-500 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                              >
                                {p}
                              </button>
                            )
                          })}
                          <button
                            onClick={() => setTablePage(p => Math.min(totalPages, p + 1))}
                            disabled={tablePage === totalPages}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Empty state */}
        {!canCompare && !isFetching && (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
            <BarChart2 size={40} className="opacity-20" />
            <p className="text-sm">Select two datasets and a column to compare.</p>
          </div>
        )}
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart2, TrendingUp, PieChart, Activity } from 'lucide-react'
import { datasetsApi } from '../api/datasets'
import { DatasetSelector, ColumnSelector } from '../components/DatasetColumnSelector'
import TopNavbar from '../components/layout/TopNavbar'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import BarChartWidget from '../components/charts/BarChartWidget'
import LineChartWidget from '../components/charts/LineChartWidget'
import AreaChartWidget from '../components/charts/AreaChartWidget'
import PieChartWidget from '../components/charts/PieChartWidget'
import type { ChartEntry } from '../components/charts/BarChartWidget'

type ChartType = 'bar' | 'line' | 'area' | 'pie'
type CountOption = 10 | 20 | 30 | 50

const CHART_TABS: { type: ChartType; label: string; Icon: typeof BarChart2 }[] = [
  { type: 'bar',  label: 'Bar',   Icon: BarChart2 },
  { type: 'line', label: 'Line',  Icon: TrendingUp },
  { type: 'area', label: 'Area',  Icon: Activity },
  { type: 'pie',  label: 'Pie',   Icon: PieChart },
]

const selectCls = 'bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500/60 transition-all'

export default function ChartsPage() {
  const [datasetId, setDatasetId] = useState<number | null>(null)
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null)
  const [chartType, setChartType] = useState<ChartType>('bar')
  const [topN, setTopN] = useState<CountOption>(20)
  const [sortMode, setSortMode] = useState<'value' | 'name'>('value')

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

  const allEntries = useMemo((): ChartEntry[] => {
    if (!rows || !selectedColumn) return []
    return rows
      .map((r) => ({ upazila: r.upazila, value: Number(r.data[selectedColumn]) }))
      .filter((e) => !isNaN(e.value))
  }, [rows, selectedColumn])

  const chartData = useMemo((): ChartEntry[] => {
    const sorted =
      sortMode === 'value'
        ? [...allEntries].sort((a, b) => b.value - a.value)
        : [...allEntries].sort((a, b) => a.upazila.localeCompare(b.upazila))
    return chartType === 'pie' ? sorted.slice(0, 10) : sorted.slice(0, topN)
  }, [allEntries, sortMode, chartType, topN])

  const pieData = useMemo(
    () => chartData.map((d) => ({ name: d.upazila, value: d.value })),
    [chartData],
  )

  const handleDatasetChange = (id: number) => {
    setDatasetId(id)
    setSelectedColumn(null)
  }

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Controls row */}
        <div className="flex flex-wrap items-center gap-3">
          <DatasetSelector value={datasetId} onChange={handleDatasetChange} />

          {dataset?.columns && (
            <ColumnSelector
              columns={dataset.columns}
              value={selectedColumn}
              onChange={setSelectedColumn}
              label="Select column…"
            />
          )}

          {/* Count selector (not for pie) */}
          {chartType !== 'pie' && selectedColumn && (
            <select
              className={selectCls}
              value={topN}
              onChange={(e) => setTopN(Number(e.target.value) as CountOption)}
            >
              {([10, 20, 30, 50] as CountOption[]).map((n) => (
                <option key={n} value={n}>Top {n}</option>
              ))}
            </select>
          )}

          {/* Sort mode (not for pie) */}
          {chartType !== 'pie' && selectedColumn && (
            <select
              className={selectCls}
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as 'value' | 'name')}
            >
              <option value="value">Sort by value</option>
              <option value="name">Sort by name</option>
            </select>
          )}

          {isLoading && <Spinner size="sm" />}
        </div>

        {/* Chart type tabs + chart card */}
        <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
          {/* Tab bar */}
          <div className="flex items-center gap-1 p-2 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.01]">
            {CHART_TABS.map(({ type, label, Icon }) => (
              <button
                key={type}
                onClick={() => setChartType(type)}
                className={[
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                  chartType === type
                    ? 'bg-purple-500/15 text-purple-700 dark:text-white border border-purple-500/20'
                    : 'text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-transparent',
                ].join(' ')}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
            {chartType === 'pie' && (
              <span className="ml-auto text-slate-400 dark:text-white/25 text-xs pr-2">Top 10 only</span>
            )}
          </div>

          {/* Chart area */}
          <div className="p-4 sm:p-6">
            {!datasetId ? (
              <EmptyState
                icon={BarChart2}
                title="Select a dataset"
                description="Choose a dataset and a numeric column to view charts."
              />
            ) : !selectedColumn ? (
              <EmptyState
                icon={BarChart2}
                title="Select a column"
                description="Choose a numeric column to visualize."
              />
            ) : isLoading ? (
              <div className="flex justify-center py-20"><Spinner size="md" /></div>
            ) : chartData.length === 0 ? (
              <EmptyState
                icon={BarChart2}
                title="No numeric data"
                description="The selected column has no valid numeric values."
              />
            ) : chartType === 'bar' ? (
              <BarChartWidget data={chartData} columnName={selectedColumn} />
            ) : chartType === 'line' ? (
              <LineChartWidget data={chartData} columnName={selectedColumn} />
            ) : chartType === 'area' ? (
              <AreaChartWidget data={chartData} columnName={selectedColumn} />
            ) : (
              <PieChartWidget data={pieData} columnName={selectedColumn} />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

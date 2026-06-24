import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import type { ChartEntry } from './BarChartWidget'
import { useThemeStore } from '../../store/themeStore'

interface Props {
  data: ChartEntry[]
  columnName: string
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 shadow-2xl">
      <p className="text-slate-600 dark:text-white/80 text-xs font-medium">{label}</p>
      <p className="text-cyan-500 dark:text-cyan-300 text-sm font-bold mt-0.5">
        {Number(payload[0].value).toLocaleString()}
      </p>
    </div>
  )
}

export default function LineChartWidget({ data, columnName }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const grid = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'
  const tick = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.5)'
  const axis = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)'

  const avg = data.length
    ? data.reduce((s, d) => s + d.value, 0) / data.length
    : 0

  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 80 }}>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis
          dataKey="upazila"
          tick={{ fill: tick, fontSize: 10 }}
          axisLine={{ stroke: axis }}
          tickLine={false}
          angle={-45}
          textAnchor="end"
          interval={0}
        />
        <YAxis
          tick={{ fill: tick, fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : String(v)}
          width={50}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine
          y={avg}
          stroke="rgba(251,191,36,0.4)"
          strokeDasharray="4 4"
          label={{ value: 'avg', fill: 'rgba(251,191,36,0.6)', fontSize: 10 }}
        />
        <Line
          type="monotone"
          dataKey="value"
          name={columnName}
          stroke="#22d3ee"
          strokeWidth={2}
          dot={{ fill: '#22d3ee', r: 2, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: '#67e8f9' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

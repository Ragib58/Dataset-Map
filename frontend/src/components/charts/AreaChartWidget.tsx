import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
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
      <p className="text-emerald-600 dark:text-emerald-300 text-sm font-bold mt-0.5">
        {Number(payload[0].value).toLocaleString()}
      </p>
    </div>
  )
}

export default function AreaChartWidget({ data, columnName }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const grid = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'
  const tick = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.5)'
  const axis = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)'

  return (
    <ResponsiveContainer width="100%" height={420}>
      <AreaChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 80 }}>
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
          </linearGradient>
        </defs>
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
        <Area
          type="monotone"
          dataKey="value"
          name={columnName}
          stroke="#10b981"
          strokeWidth={2}
          fill="url(#areaGrad)"
          dot={false}
          activeDot={{ r: 5, fill: '#34d399', strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

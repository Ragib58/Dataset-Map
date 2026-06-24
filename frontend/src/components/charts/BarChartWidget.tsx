import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useThemeStore } from '../../store/themeStore'

export interface ChartEntry {
  upazila: string
  value: number
}

interface Props {
  data: ChartEntry[]
  columnName: string
}

const PURPLE = '#8b5cf6'
const PURPLE_BRIGHT = '#c084fc'

function CustomTooltip({ active, payload, label }: {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 shadow-2xl">
      <p className="text-slate-600 dark:text-white/80 text-xs font-medium">{label}</p>
      <p className="text-purple-600 dark:text-purple-300 text-sm font-bold mt-0.5">
        {Number(payload[0].value).toLocaleString()}
      </p>
    </div>
  )
}

export default function BarChartWidget({ data, columnName }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const grid = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'
  const tick = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.5)'
  const axis = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)'
  const cursor = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)'

  return (
    <ResponsiveContainer width="100%" height={420}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 80 }}>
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
        <Tooltip content={<CustomTooltip />} cursor={{ fill: cursor }} />
        <Bar dataKey="value" name={columnName} radius={[4, 4, 0, 0]} maxBarSize={28}>
          {data.map((_, i) => (
            <Cell
              key={i}
              fill={i === 0 ? PURPLE_BRIGHT : PURPLE}
              fillOpacity={1 - i * 0.008}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

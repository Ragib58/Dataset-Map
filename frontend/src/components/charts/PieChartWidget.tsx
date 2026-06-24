import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { useThemeStore } from '../../store/themeStore'

export interface PieEntry {
  name: string
  value: number
}

interface Props {
  data: PieEntry[]
  columnName: string
}

const PALETTE = [
  '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#a78bfa', '#67e8f9',
  '#6ee7b7', '#fcd34d',
]

function CustomTooltip({ active, payload }: {
  active?: boolean
  payload?: Array<{ name: string; value: number; payload: { name: string } }>
}) {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 shadow-2xl">
      <p className="text-slate-600 dark:text-white/80 text-xs font-medium">{d.payload.name}</p>
      <p className="text-purple-600 dark:text-purple-300 text-sm font-bold mt-0.5">
        {Number(d.value).toLocaleString()}
      </p>
    </div>
  )
}

import type { PieLabelRenderProps } from 'recharts'

function CustomLabel(props: PieLabelRenderProps) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props
  if (!cx || !cy || !midAngle || !innerRadius || !outerRadius || !percent) return null
  if (percent < 0.04) return null
  const RADIAN = Math.PI / 180
  const r = Number(innerRadius) + (Number(outerRadius) - Number(innerRadius)) * 0.5
  const x = Number(cx) + r * Math.cos(-Number(midAngle) * RADIAN)
  const y = Number(cy) + r * Math.sin(-Number(midAngle) * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11}>
      {`${(Number(percent) * 100).toFixed(0)}%`}
    </text>
  )
}

export default function PieChartWidget({ data }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'
  const legendColor = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'

  return (
    <ResponsiveContainer width="100%" height={420}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="45%"
          outerRadius={150}
          dataKey="value"
          nameKey="name"
          labelLine={false}
          label={CustomLabel}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} stroke="rgba(0,0,0,0.2)" />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ color: legendColor, fontSize: '11px', paddingTop: '8px' }}
          formatter={(value: string) =>
            value.length > 14 ? value.slice(0, 13) + '…' : value
          }
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

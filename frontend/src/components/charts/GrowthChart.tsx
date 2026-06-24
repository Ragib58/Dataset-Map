import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts'
import type { ComparisonRow } from '../../types/comparison'
import { useThemeStore } from '../../store/themeStore'

interface Props {
  rows: ComparisonRow[]
  topN?: number
}

export default function GrowthChart({ rows, topN = 30 }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const grid = isDark ? '#334155' : '#e2e8f0'
  const tick = isDark ? '#94a3b8' : '#64748b'
  const tooltipBg = isDark ? '#1e293b' : '#ffffff'
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0'
  const tooltipLabel = isDark ? '#e2e8f0' : '#1e293b'
  const refLine = isDark ? '#475569' : '#94a3b8'

  const data = [...rows]
    .filter(r => r.growth_percent !== null)
    .sort((a, b) => (b.growth_percent ?? 0) - (a.growth_percent ?? 0))
    .slice(0, topN)
    .map(r => ({
      name: r.upazila,
      growth: r.growth_percent ?? 0,
    }))

  return (
    <ResponsiveContainer width="100%" height={Math.max(400, data.length * 22)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 10, right: 60, left: 120, bottom: 10 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: tick, fontSize: 11 }}
          tickFormatter={v => `${v.toFixed(1)}%`}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fill: tick, fontSize: 11 }}
          width={110}
        />
        <Tooltip
          contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }}
          labelStyle={{ color: tooltipLabel }}
          formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Growth']}
        />
        <ReferenceLine x={0} stroke={refLine} />
        <Bar dataKey="growth" radius={[0, 3, 3, 0]}>
          {data.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={entry.growth >= 0 ? '#16a34a' : '#dc2626'}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

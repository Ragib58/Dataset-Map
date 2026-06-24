import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import type { ComparisonRow } from '../../types/comparison'
import { useThemeStore } from '../../store/themeStore'

interface Props {
  rows: ComparisonRow[]
  labelA: string
  labelB: string
  topN?: number
}

function fmt(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return n.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

export default function SideBySideBarChart({ rows, labelA, labelB, topN = 20 }: Props) {
  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const grid = isDark ? '#334155' : '#e2e8f0'
  const tick = isDark ? '#94a3b8' : '#64748b'
  const tooltipBg = isDark ? '#1e293b' : '#ffffff'
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0'
  const tooltipLabel = isDark ? '#e2e8f0' : '#1e293b'
  const legendColor = isDark ? '#94a3b8' : '#64748b'

  const data = [...rows]
    .sort((a, b) => {
      const maxA = Math.max(Math.abs(a.value_a ?? 0), Math.abs(a.value_b ?? 0))
      const maxB = Math.max(Math.abs(b.value_a ?? 0), Math.abs(b.value_b ?? 0))
      return maxB - maxA
    })
    .slice(0, topN)
    .map(r => ({
      name: r.upazila,
      [labelA]: r.value_a,
      [labelB]: r.value_b,
    }))

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 80 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={grid} />
        <XAxis
          dataKey="name"
          tick={{ fill: tick, fontSize: 11 }}
          angle={-45}
          textAnchor="end"
          interval={0}
        />
        <YAxis tick={{ fill: tick, fontSize: 11 }} tickFormatter={fmt} />
        <Tooltip
          contentStyle={{ background: tooltipBg, border: `1px solid ${tooltipBorder}`, borderRadius: 8 }}
          labelStyle={{ color: tooltipLabel }}
          formatter={(value) => [fmt(Number(value)), '']}
        />
        <Legend wrapperStyle={{ color: legendColor, paddingTop: 12 }} />
        <Bar dataKey={labelA} fill="#7c3aed" radius={[3, 3, 0, 0]} />
        <Bar dataKey={labelB} fill="#06b6d4" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

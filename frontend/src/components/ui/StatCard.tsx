import type { LucideIcon } from 'lucide-react'
import Spinner from './Spinner'

interface Props {
  label: string
  value: string | number
  icon: LucideIcon
  gradient: string
  glow: string
  loading?: boolean
  sub?: string
}

export default function StatCard({ label, value, icon: Icon, gradient, glow, loading, sub }: Props) {
  return (
    <div className="group bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/[0.055] border border-slate-200 dark:border-white/[0.06] hover:border-slate-300 dark:hover:border-white/[0.12] rounded-2xl p-5 transition-all duration-300">
      <div className="flex items-start justify-between">
        <div
          className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg ${glow} group-hover:scale-110 transition-transform duration-300`}
        >
          <Icon size={20} className="text-white" />
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <Spinner size="sm" className="my-1" />
        ) : (
          <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        )}
        <p className="text-slate-500 dark:text-white/40 text-sm mt-0.5">{label}</p>
        {sub && <p className="text-slate-400 dark:text-white/25 text-xs mt-1">{sub}</p>}
      </div>
    </div>
  )
}

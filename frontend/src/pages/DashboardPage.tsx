import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Database, Rows3, Upload, Users } from 'lucide-react'
import { datasetsApi } from '../api/datasets'
import TopNavbar from '../components/layout/TopNavbar'
import StatCard from '../components/ui/StatCard'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function DashboardPage() {
  const navigate = useNavigate()

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: datasetsApi.stats,
  })

  const { data: recent, isLoading: recentLoading } = useQuery({
    queryKey: ['datasets', { page: 1, perPage: 5, search: '' }],
    queryFn: () => datasetsApi.list(1, 5, ''),
  })

  const statCards = [
    {
      label: 'Total Datasets',
      value: stats?.total_datasets ?? 0,
      icon: Database,
      gradient: 'from-purple-500 to-purple-700',
      glow: 'shadow-purple-500/20',
    },
    {
      label: 'Total Rows',
      value: (stats?.total_rows ?? 0).toLocaleString(),
      icon: Rows3,
      gradient: 'from-blue-500 to-blue-700',
      glow: 'shadow-blue-500/20',
    },
    {
      label: 'Latest Upload',
      value: stats?.latest_upload ? formatDate(stats.latest_upload) : '—',
      icon: Upload,
      gradient: 'from-emerald-500 to-emerald-700',
      glow: 'shadow-emerald-500/20',
      sub: stats?.latest_upload ? formatRelative(stats.latest_upload) : undefined,
    },
    {
      label: 'Total Users',
      value: stats?.total_users ?? 0,
      icon: Users,
      gradient: 'from-amber-500 to-amber-700',
      glow: 'shadow-amber-500/20',
    },
  ]

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8">
        {/* Stat cards */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {statCards.map((card) => (
              <StatCard key={card.label} {...card} loading={statsLoading} />
            ))}
          </div>
        </section>

        {/* Recent datasets */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-slate-900 dark:text-white font-semibold text-base">Recent Datasets</h2>
              <p className="text-slate-400 dark:text-white/30 text-sm mt-0.5">Latest uploaded datasets</p>
            </div>
            <button
              onClick={() => navigate('/datasets')}
              className="flex items-center gap-1.5 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
            >
              View all <ArrowRight size={14} />
            </button>
          </div>

          <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
            {recentLoading ? (
              <div className="flex justify-center py-16">
                <Spinner size="md" />
              </div>
            ) : !recent?.data?.length ? (
              <EmptyState
                icon={Database}
                title="No datasets yet"
                description="Upload your first CSV to get started."
                action={{ label: 'Upload Dataset', onClick: () => navigate('/datasets/upload') }}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/[0.05]">
                      {['Name', 'Category', 'Year', 'Rows', 'Uploaded'].map((h) => (
                        <th
                          key={h}
                          className="text-left px-5 py-3.5 text-slate-400 dark:text-white/30 text-xs font-medium uppercase tracking-wider"
                        >
                          {h}
                        </th>
                      ))}
                      <th className="px-5 py-3.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {recent.data.map((ds) => (
                      <tr
                        key={ds.id}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors cursor-pointer"
                        onClick={() => navigate(`/datasets/${ds.id}`)}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/20 flex items-center justify-center shrink-0">
                              <Database size={12} className="text-purple-500 dark:text-purple-400" />
                            </div>
                            <span className="text-slate-900 dark:text-white font-medium truncate max-w-[180px]">{ds.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {ds.category ? (
                            <Badge variant="purple">{ds.category}</Badge>
                          ) : (
                            <span className="text-slate-300 dark:text-white/25">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-slate-600 dark:text-white/60">{ds.year ?? '—'}</td>
                        <td className="px-5 py-3.5 text-slate-600 dark:text-white/60">
                          {(ds.row_count ?? 0).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-slate-400 dark:text-white/40 text-xs">
                          {formatDate(ds.created_at)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <ArrowRight size={14} className="text-slate-300 dark:text-white/20 ml-auto" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

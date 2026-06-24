import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Database, Eye, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { datasetsApi } from '../api/datasets'
import { useDebounce } from '../hooks/useDebounce'
import TopNavbar from '../components/layout/TopNavbar'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import Pagination from '../components/ui/Pagination'
import ConfirmModal from '../components/ui/ConfirmModal'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

const PER_PAGE = 10

export default function DatasetListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  const debouncedSearch = useDebounce(search, 400)

  const { data, isLoading } = useQuery({
    queryKey: ['datasets', { page, perPage: PER_PAGE, search: debouncedSearch }],
    queryFn: () => datasetsApi.list(page, PER_PAGE, debouncedSearch),
  })

  const { mutate: deleteDataset, isPending: deleting } = useMutation({
    mutationFn: (id: number) => datasetsApi.delete(id),
    onSuccess: () => {
      toast.success('Dataset deleted')
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      setDeleteId(null)
      if (data?.data.length === 1 && page > 1) setPage(page - 1)
    },
    onError: () => {
      toast.error('Failed to delete dataset')
    },
  })

  const handleSearchChange = (val: string) => {
    setSearch(val)
    setPage(1)
  }

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar
        showSearch
        searchValue={search}
        onSearchChange={handleSearchChange}
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-slate-900 dark:text-white font-semibold text-xl">All Datasets</h2>
            <p className="text-slate-400 dark:text-white/30 text-sm mt-0.5">
              {data?.total != null ? `${data.total} total` : ''}
            </p>
          </div>
          <button
            onClick={() => navigate('/datasets/upload')}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all shadow-lg shadow-purple-500/20"
          >
            <Plus size={15} />
            Upload
          </button>
        </div>

        {/* Table card */}
        <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Spinner size="md" />
            </div>
          ) : !data?.data?.length ? (
            <EmptyState
              icon={Database}
              title={search ? 'No matching datasets' : 'No datasets yet'}
              description={
                search
                  ? `No datasets found for "${search}"`
                  : 'Upload your first CSV to get started.'
              }
              action={
                !search
                  ? { label: 'Upload Dataset', onClick: () => navigate('/datasets/upload') }
                  : undefined
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/[0.05]">
                      {['Name', 'Category', 'Year', 'Rows', 'Columns', 'Uploaded', ''].map((h, i) => (
                        <th
                          key={i}
                          className={`text-left px-5 py-3.5 text-slate-400 dark:text-white/30 text-xs font-medium uppercase tracking-wider ${i === 6 ? 'text-right' : ''}`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {data.data.map((ds) => (
                      <tr
                        key={ds.id}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors group"
                      >
                        {/* Name */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/20 flex items-center justify-center shrink-0">
                              <Database size={12} className="text-purple-500 dark:text-purple-400" />
                            </div>
                            <button
                              onClick={() => navigate(`/datasets/${ds.id}`)}
                              className="text-slate-900 dark:text-white font-medium hover:text-purple-600 dark:hover:text-purple-300 transition-colors truncate max-w-[180px] text-left"
                            >
                              {ds.name}
                            </button>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-5 py-3.5">
                          {ds.category ? (
                            <Badge variant="purple">{ds.category}</Badge>
                          ) : (
                            <span className="text-slate-300 dark:text-white/25">—</span>
                          )}
                        </td>

                        {/* Year */}
                        <td className="px-5 py-3.5 text-slate-600 dark:text-white/60">{ds.year ?? '—'}</td>

                        {/* Rows */}
                        <td className="px-5 py-3.5 text-slate-600 dark:text-white/60">
                          {(ds.row_count ?? 0).toLocaleString()}
                        </td>

                        {/* Columns */}
                        <td className="px-5 py-3.5 text-slate-600 dark:text-white/60">
                          {ds.columns?.length ?? 0}
                        </td>

                        {/* Date */}
                        <td className="px-5 py-3.5 text-slate-400 dark:text-white/40 text-xs">
                          {formatDate(ds.created_at)}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => navigate(`/datasets/${ds.id}`)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 dark:text-white/40 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-all"
                              title="View"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteId(ds.id)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-400/60 hover:text-rose-500 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                            <button
                              onClick={() => navigate(`/datasets/${ds.id}`)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 dark:text-white/25 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all"
                            >
                              <ArrowRight size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {data.total > PER_PAGE && (
                <div className="px-5 py-4 border-t border-slate-100 dark:border-white/[0.05]">
                  <Pagination
                    page={page}
                    total={data.total}
                    perPage={PER_PAGE}
                    onChange={setPage}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Dataset"
        description="This will permanently delete the dataset and all its rows. This action cannot be undone."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => deleteId !== null && deleteDataset(deleteId)}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}

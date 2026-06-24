import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Database,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { datasetsApi } from '../api/datasets'
import type { DatasetColumn } from '../types/dataset'
import TopNavbar from '../components/layout/TopNavbar'
import Badge from '../components/ui/Badge'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'
import Pagination from '../components/ui/Pagination'
import ConfirmModal from '../components/ui/ConfirmModal'

const PER_PAGE = 20

function SortIcon({ column, sortBy, order }: { column: string; sortBy: string; order: string }) {
  if (sortBy !== column) return <ArrowUpDown size={12} className="text-slate-300 dark:text-white/20 ml-1 shrink-0" />
  return order === 'asc'
    ? <ChevronUp size={12} className="text-purple-500 dark:text-purple-400 ml-1 shrink-0" />
    : <ChevronDown size={12} className="text-purple-500 dark:text-purple-400 ml-1 shrink-0" />
}

export default function DatasetDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState('upazila')
  const [order, setOrder] = useState<'asc' | 'desc'>('asc')
  const [deleteOpen, setDeleteOpen] = useState(false)

  const datasetId = Number(id)

  const { data: dataset, isLoading: dsLoading } = useQuery({
    queryKey: ['dataset', datasetId],
    queryFn: () => datasetsApi.getById(datasetId),
    enabled: !isNaN(datasetId),
  })

  const { data: rowsData, isLoading: rowsLoading } = useQuery({
    queryKey: ['dataset-rows', datasetId, page, sortBy, order],
    queryFn: () => datasetsApi.getRows(datasetId, page, PER_PAGE, sortBy, order),
    enabled: !isNaN(datasetId),
  })

  const { mutate: deleteDataset, isPending: deleting } = useMutation({
    mutationFn: () => datasetsApi.delete(datasetId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      toast.success('Dataset deleted')
      navigate('/datasets')
    },
    onError: () => toast.error('Failed to delete dataset'),
  })

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(col)
      setOrder('asc')
    }
    setPage(1)
  }

  const columns: DatasetColumn[] = dataset
    ? [
        { id: 0, column_name: 'upazila', data_type: 'string' },
        ...(dataset.columns ?? []).filter((c) => c.column_name !== 'upazila'),
      ]
    : []

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Back + header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <button
              onClick={() => navigate('/datasets')}
              className="mt-0.5 w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/[0.08] transition-all shrink-0"
            >
              <ArrowLeft size={15} />
            </button>

            <div>
              {dsLoading ? (
                <div className="h-7 w-48 bg-slate-200 dark:bg-white/[0.06] rounded-lg animate-pulse" />
              ) : (
                <h2 className="text-slate-900 dark:text-white font-semibold text-xl">{dataset?.name}</h2>
              )}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                {dataset?.category && <Badge variant="purple">{dataset.category}</Badge>}
                {dataset?.year && <Badge variant="blue">{dataset.year}</Badge>}
                {dataset?.row_count != null && (
                  <Badge variant="slate">{dataset.row_count.toLocaleString()} rows</Badge>
                )}
                {columns.length > 0 && (
                  <Badge variant="amber">{columns.length} columns</Badge>
                )}
              </div>
              {dataset?.description && (
                <p className="text-slate-500 dark:text-white/35 text-sm mt-2 max-w-xl">{dataset.description}</p>
              )}
            </div>
          </div>

          <button
            onClick={() => setDeleteOpen(true)}
            className="flex items-center gap-2 text-sm text-rose-500 dark:text-rose-400/70 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 hover:border-rose-300 dark:hover:border-rose-400/30 px-3 py-2 rounded-xl transition-all"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>

        {/* Data table */}
        <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden">
          {dsLoading || rowsLoading ? (
            <div className="flex justify-center py-20">
              <Spinner size="md" />
            </div>
          ) : !rowsData?.data?.length ? (
            <EmptyState
              icon={Database}
              title="No data"
              description="This dataset has no rows."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/[0.05]">
                      <th className="sticky left-0 bg-white/95 dark:bg-slate-950/90 px-5 py-3.5 text-slate-400 dark:text-white/30 text-xs font-medium uppercase tracking-wider text-left whitespace-nowrap">
                        #
                      </th>
                      {columns.map((col) => (
                        <th
                          key={col.column_name}
                          className="px-5 py-3.5 text-left whitespace-nowrap"
                        >
                          <button
                            onClick={() => handleSort(col.column_name)}
                            className="flex items-center text-slate-400 dark:text-white/30 text-xs font-medium uppercase tracking-wider hover:text-slate-700 dark:hover:text-white/70 transition-colors"
                          >
                            {col.column_name}
                            <SortIcon column={col.column_name} sortBy={sortBy} order={order} />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {rowsData.data.map((row, idx) => {
                      const rowNum = (page - 1) * PER_PAGE + idx + 1
                      return (
                        <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                          <td className="sticky left-0 bg-white/90 dark:bg-slate-950/80 px-5 py-3 text-slate-300 dark:text-white/20 text-xs tabular-nums">
                            {rowNum}
                          </td>
                          {columns.map((col) => {
                            const val =
                              col.column_name === 'upazila'
                                ? row.upazila
                                : row.data?.[col.column_name]
                            return (
                              <td
                                key={col.column_name}
                                className="px-5 py-3 whitespace-nowrap"
                              >
                                {col.column_name === 'upazila' ? (
                                  <span className="text-slate-900 dark:text-white font-medium">{val ?? '—'}</span>
                                ) : col.data_type === 'numeric' ? (
                                  <span className="text-blue-600 dark:text-blue-300/80 tabular-nums">
                                    {val != null ? Number(val).toLocaleString() : '—'}
                                  </span>
                                ) : (
                                  <span className="text-slate-600 dark:text-white/60">{val != null ? String(val) : '—'}</span>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {(rowsData.total ?? 0) > PER_PAGE && (
                <div className="px-5 py-4 border-t border-slate-100 dark:border-white/[0.05]">
                  <Pagination
                    page={page}
                    total={rowsData.total}
                    perPage={PER_PAGE}
                    onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <ConfirmModal
        open={deleteOpen}
        title="Delete Dataset"
        description={`Delete "${dataset?.name ?? ''}" and all its rows? This cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => deleteDataset()}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}

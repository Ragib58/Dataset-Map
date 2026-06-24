import { useQuery } from '@tanstack/react-query'
import { datasetsApi } from '../api/datasets'
import type { DatasetColumn } from '../types/dataset'
import Spinner from './ui/Spinner'

const selectCls =
  'bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500/60 focus:bg-white dark:focus:bg-white/[0.08] transition-all disabled:opacity-40 cursor-pointer'

// ── Dataset selector ──────────────────────────────────────────────────────────

interface DatasetSelectorProps {
  value: number | null
  onChange: (id: number) => void
}

export function DatasetSelector({ value, onChange }: DatasetSelectorProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['datasets', { page: 1, perPage: 100, search: '' }],
    queryFn: () => datasetsApi.list(1, 100, ''),
  })

  if (isLoading) return <Spinner size="sm" />

  return (
    <select
      className={selectCls}
      value={value ?? ''}
      onChange={(e) => e.target.value && onChange(Number(e.target.value))}
    >
      <option value="">Select dataset…</option>
      {data?.data.map((ds) => (
        <option key={ds.id} value={ds.id}>
          {ds.name} {ds.year ? `(${ds.year})` : ''}
        </option>
      ))}
    </select>
  )
}

// ── Column selector ───────────────────────────────────────────────────────────

interface ColumnSelectorProps {
  columns: DatasetColumn[]
  value: string | null
  onChange: (col: string) => void
  onlyNumeric?: boolean
  label?: string
}

export function ColumnSelector({
  columns,
  value,
  onChange,
  onlyNumeric = true,
  label = 'Select column…',
}: ColumnSelectorProps) {
  const filtered = onlyNumeric ? columns.filter((c) => c.data_type === 'numeric') : columns

  return (
    <select
      className={selectCls}
      value={value ?? ''}
      onChange={(e) => e.target.value && onChange(e.target.value)}
      disabled={filtered.length === 0}
    >
      <option value="">{filtered.length === 0 ? 'No numeric columns' : label}</option>
      {filtered.map((c) => (
        <option key={c.column_name} value={c.column_name}>
          {c.column_name}
        </option>
      ))}
    </select>
  )
}

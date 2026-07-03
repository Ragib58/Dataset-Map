import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { datasetsApi } from '../api/datasets'
import TopNavbar from '../components/layout/TopNavbar'
import Spinner from '../components/ui/Spinner'

const schema = z.object({
  name:        z.string().min(1, 'Name is required').max(200),
  year:        z.string().optional(),
  category:    z.string().optional(),
  description: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function UploadPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const { mutate, isPending } = useMutation({
    mutationFn: (fd: FormData) => {
      if (!file) throw new Error('No file selected')
      const form = new FormData()
      form.append('name', fd.name)
      if (fd.year)        form.append('year', fd.year)
      if (fd.category)    form.append('category', fd.category)
      if (fd.description) form.append('description', fd.description)
      form.append('file', file)
      return datasetsApi.upload(form)
    },
    onSuccess: (dataset) => {
      queryClient.invalidateQueries({ queryKey: ['datasets'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      toast.success('Dataset uploaded successfully!')
      navigate(`/datasets/${dataset.id}`)
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : 'Upload failed'
      const friendlyMessage = message.includes('403') || message.includes('insufficient permissions')
        ? 'Only admin users can upload datasets.'
        : message
      toast.error(friendlyMessage)
    },
  })

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped && dropped.name.endsWith('.csv')) {
      setFile(dropped)
    } else {
      toast.error('Please drop a CSV file')
    }
  }, [])

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    if (picked) setFile(picked)
  }

  const onSubmit = (fd: FormData) => mutate(fd)

  const inputCls = (hasError: boolean) =>
    `w-full bg-slate-100 dark:bg-white/[0.04] border ${
      hasError ? 'border-rose-500/50' : 'border-slate-200 dark:border-white/[0.08]'
    } rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-white/25 focus:outline-none focus:border-purple-500/60 focus:bg-white dark:focus:bg-white/[0.06] transition-all`

  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h2 className="text-slate-900 dark:text-white font-semibold text-xl">Upload Dataset</h2>
            <p className="text-slate-500 dark:text-white/35 text-sm mt-1">
              Upload a CSV file. The <span className="text-purple-600 dark:text-purple-400 font-medium">upazila</span> column is required — names must match Bangladesh upazila names exactly.
            </p>
          </div>

          {/* Template download card */}
          <div className="mb-6 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-2xl p-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <Download size={18} className="text-purple-500 dark:text-purple-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-slate-900 dark:text-white font-medium text-sm">Download Template First</h3>
                <p className="text-slate-500 dark:text-white/45 text-xs mt-1 leading-relaxed">
                  The template contains all <span className="text-purple-600 dark:text-purple-300 font-medium">544 Bangladesh upazila</span> names with correct spelling. Fill in your own data and upload — no name mismatch!
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-white/35">
                  <span className="bg-white/70 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] rounded-lg px-2 py-1">✓ 544 upazilas</span>
                  <span className="bg-white/70 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] rounded-lg px-2 py-1">✓ GeoJSON-matched names</span>
                  <span className="bg-white/70 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] rounded-lg px-2 py-1">✓ Demo data included</span>
                </div>
              </div>
              <a
                href="/demo-upazila-template.csv"
                download="bangladesh-upazila-template.csv"
                className="shrink-0 flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-lg shadow-purple-500/20 whitespace-nowrap"
              >
                <Download size={13} />
                Download CSV
              </a>
            </div>

            {/* Column preview */}
            <div className="mt-4 bg-black/10 dark:bg-black/20 rounded-xl p-3 overflow-x-auto">
              <p className="text-slate-500 dark:text-white/30 text-[10px] font-mono mb-2">Preview — first 3 rows:</p>
              <table className="text-[10px] font-mono w-full min-w-max">
                <thead>
                  <tr className="text-purple-600 dark:text-purple-400">
                    <th className="text-left pr-4 pb-1 font-semibold">upazila</th>
                    <th className="text-right pr-4 pb-1 font-semibold">Population</th>
                    <th className="text-right pr-4 pb-1 font-semibold">Literacy_Rate</th>
                    <th className="text-right pr-4 pb-1 font-semibold">Poverty_Rate</th>
                    <th className="text-right pb-1 font-semibold">GDP_Per_Capita</th>
                  </tr>
                </thead>
                <tbody className="text-slate-500 dark:text-white/40">
                  <tr><td className="pr-4 py-0.5">Abhaynagar</td><td className="text-right pr-4">128,200</td><td className="text-right pr-4">70.4</td><td className="text-right pr-4">11.7</td><td className="text-right">51,200</td></tr>
                  <tr><td className="pr-4 py-0.5">Adabor</td><td className="text-right pr-4">517,200</td><td className="text-right pr-4">76.7</td><td className="text-right pr-4">35.9</td><td className="text-right">69,400</td></tr>
                  <tr><td className="pr-4 py-0.5">Adamdighi</td><td className="text-right pr-4">228,200</td><td className="text-right pr-4">67.7</td><td className="text-right pr-4">45.3</td><td className="text-right">120,500</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Metadata card */}
            <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl p-6 space-y-4">
              <h3 className="text-slate-500 dark:text-white/70 text-sm font-medium uppercase tracking-wider">Dataset Info</h3>

              {/* Name */}
              <div>
                <label className="block text-slate-600 dark:text-white/60 text-xs font-medium mb-1.5">
                  Name <span className="text-rose-400">*</span>
                </label>
                <input
                  {...register('name')}
                  placeholder="e.g. Population Survey 2023"
                  className={inputCls(!!errors.name)}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
                )}
              </div>

              {/* Year + Category */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-600 dark:text-white/60 text-xs font-medium mb-1.5">Year</label>
                  <input
                    {...register('year')}
                    placeholder="2023"
                    type="number"
                    className={inputCls(!!errors.year)}
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-white/60 text-xs font-medium mb-1.5">Category</label>
                  <input
                    {...register('category')}
                    placeholder="e.g. Demographics"
                    className={inputCls(!!errors.category)}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-600 dark:text-white/60 text-xs font-medium mb-1.5">Description</label>
                <textarea
                  {...register('description')}
                  placeholder="Optional description..."
                  rows={3}
                  className={`${inputCls(false)} resize-none`}
                />
              </div>
            </div>

            {/* CSV drop zone */}
            <div className="bg-white dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] rounded-2xl p-6">
              <h3 className="text-slate-500 dark:text-white/70 text-sm font-medium uppercase tracking-wider mb-4">CSV File</h3>

              {file ? (
                <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-emerald-700 dark:text-emerald-300 text-sm font-medium truncate">{file.name}</p>
                    <p className="text-emerald-600/50 dark:text-emerald-400/50 text-xs mt-0.5">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label
                  onDragEnter={() => setDragActive(true)}
                  onDragLeave={() => setDragActive(false)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={onDrop}
                  className={[
                    'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-8 py-12 cursor-pointer transition-all',
                    dragActive
                      ? 'border-purple-500/60 bg-purple-500/10'
                      : 'border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/[0.025]',
                  ].join(' ')}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${dragActive ? 'bg-purple-500/20' : 'bg-slate-100 dark:bg-white/[0.04]'}`}>
                    <FileSpreadsheet size={22} className={dragActive ? 'text-purple-500 dark:text-purple-400' : 'text-slate-400 dark:text-white/30'} />
                  </div>
                  <div className="text-center">
                    <p className="text-slate-600 dark:text-white/60 text-sm font-medium">
                      Drop your CSV here, or{' '}
                      <span className="text-purple-600 dark:text-purple-400 underline underline-offset-2">browse</span>
                    </p>
                    <p className="text-slate-400 dark:text-white/25 text-xs mt-1">CSV files only</p>
                  </div>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={onFileInput}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isPending || !file}
              className="w-full flex items-center justify-center gap-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-purple-800 disabled:to-pink-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-purple-500/20"
            >
              {isPending ? (
                <>
                  <Spinner size="sm" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload size={16} />
                  Upload Dataset
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

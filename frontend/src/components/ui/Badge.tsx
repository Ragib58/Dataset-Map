type Variant = 'purple' | 'blue' | 'green' | 'amber' | 'red' | 'slate'

interface Props {
  children: React.ReactNode
  variant?: Variant
  className?: string
}

const variants: Record<Variant, string> = {
  purple: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/20',
  blue:   'bg-blue-500/15   text-blue-700   dark:text-blue-300   border-blue-500/20',
  green:  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  amber:  'bg-amber-500/15  text-amber-700   dark:text-amber-300   border-amber-500/20',
  red:    'bg-rose-500/15   text-rose-700    dark:text-rose-300    border-rose-500/20',
  slate:  'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-white/60 border-slate-200 dark:border-white/10',
}

export default function Badge({ children, variant = 'slate', className = '' }: Props) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}

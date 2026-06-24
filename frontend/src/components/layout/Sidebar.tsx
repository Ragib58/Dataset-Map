import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart2,
  ChevronLeft,
  ChevronRight,
  Database,
  GitCompare,
  LayoutDashboard,
  LineChart,
  LogOut,
  Map,
  Shield,
  Upload,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { useSidebarStore } from '../../store/sidebarStore'

const navSections = [
  {
    label: 'Main',
    items: [
      { to: '/dashboard',       icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/datasets',        icon: Database,         label: 'Datasets' },
      { to: '/datasets/upload', icon: Upload,           label: 'Upload' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/map',        icon: Map,        label: 'Map' },
      { to: '/charts',     icon: BarChart2,  label: 'Charts' },
      { to: '/analytics',  icon: LineChart,  label: 'Analytics' },
      { to: '/comparison', icon: GitCompare, label: 'Comparison' },
    ],
  },
]

function Tooltip({ label }: { label: string }) {
  return (
    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 bg-slate-800 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-slate-900 dark:text-white text-xs font-medium whitespace-nowrap opacity-0 invisible group-hover/item:opacity-100 group-hover/item:visible transition-all duration-150 pointer-events-none z-50 shadow-xl">
      {label}
      <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-800" />
    </div>
  )
}

export default function Sidebar() {
  const { collapsed, mobileOpen, toggle, closeMobile } = useSidebarStore()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const handleLogout = () => {
    logout()
    toast.success('Signed out')
    navigate('/login')
  }

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
        />
      )}

      <aside
        className={[
          'fixed inset-y-0 left-0 z-50 flex flex-col',
          'bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-white/[0.06]',
          'transition-all duration-300 ease-in-out',
          collapsed ? 'w-16' : 'w-60',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
      >
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-4 border-b border-slate-200 dark:border-white/[0.06] shrink-0">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center shrink-0 shadow-lg shadow-purple-500/20">
            <Database size={15} className="text-white" />
          </div>
          {!collapsed && (
            <span className="text-slate-900 dark:text-white font-semibold tracking-tight text-sm truncate">
              Dataset<span className="text-purple-500 dark:text-purple-400">API</span>
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto p-2 space-y-3">
          {navSections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-white/20">
                  {section.label}
                </p>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <div key={item.to} className="relative group/item">
                    <NavLink
                      to={item.to}
                      end={item.to === '/dashboard'}
                      onClick={closeMobile}
                      className={({ isActive }) =>
                        [
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                          isActive
                            ? 'bg-purple-500/15 text-purple-700 dark:text-white border border-purple-500/20'
                            : 'text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-transparent',
                          collapsed ? 'justify-center' : '',
                        ].join(' ')
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon
                            size={18}
                            className={`shrink-0 transition-colors ${isActive ? 'text-purple-500 dark:text-purple-400' : ''}`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                    {collapsed && <Tooltip label={item.label} />}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom: user + collapse */}
        <div className="border-t border-slate-200 dark:border-white/[0.06] p-2 space-y-1 shrink-0">
          {/* User info */}
          {!collapsed && (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.03]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-slate-900 dark:text-white text-xs font-medium truncate">{user?.name}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Shield size={9} className="text-purple-500 dark:text-purple-400 shrink-0" />
                  <span className="text-purple-600 dark:text-purple-300/70 text-[10px] capitalize">{user?.role}</span>
                </div>
              </div>
            </div>
          )}

          {/* Logout */}
          <div className="relative group/item">
            <button
              onClick={handleLogout}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-500 dark:text-rose-400/70 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all duration-150 ${collapsed ? 'justify-center' : ''}`}
            >
              <LogOut size={16} className="shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
            {collapsed && <Tooltip label="Sign out" />}
          </div>

          {/* Collapse toggle */}
          <button
            onClick={toggle}
            className="hidden lg:flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs text-slate-400 dark:text-white/30 hover:text-slate-600 dark:hover:text-white/60 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-all duration-150"
          >
            {collapsed ? (
              <ChevronRight size={14} className="shrink-0 mx-auto" />
            ) : (
              <>
                <ChevronLeft size={14} className="shrink-0" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}

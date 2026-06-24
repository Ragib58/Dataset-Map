import { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, LogOut, Menu, Moon, Search, Shield, Sun, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { useSidebarStore } from '../../store/sidebarStore'
import { useThemeStore } from '../../store/themeStore'

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard':        'Dashboard',
  '/datasets':         'Datasets',
  '/datasets/upload':  'Upload Dataset',
  '/map':              'Choropleth Map',
  '/charts':           'Charts',
  '/analytics':        'Analytics',
  '/comparison':       'Dataset Comparison',
}

function getTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname]
  if (pathname.startsWith('/datasets/') && pathname !== '/datasets/upload') return 'Dataset Details'
  return 'Dashboard'
}

interface Props {
  searchValue?: string
  onSearchChange?: (value: string) => void
  showSearch?: boolean
}

export default function TopNavbar({ searchValue, onSearchChange, showSearch = false }: Props) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { toggleMobile } = useSidebarStore()
  const { theme, toggleTheme } = useThemeStore()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const title = getTitle(location.pathname)
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    toast.success('Signed out')
    navigate('/login')
    setDropdownOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 h-16 flex items-center gap-4 px-4 sm:px-6 bg-white/90 dark:bg-slate-950/80 backdrop-blur-xl border-b border-slate-200 dark:border-white/[0.06]">
      {/* Mobile hamburger */}
      <button
        onClick={toggleMobile}
        className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 dark:text-white/50 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all"
      >
        <Menu size={20} />
      </button>

      {/* Page title */}
      <h1 className="text-slate-900 dark:text-white font-semibold text-base flex-shrink-0">{title}</h1>

      {/* Search bar */}
      {showSearch && (
        <div className="relative flex-1 max-w-sm ml-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/25 pointer-events-none" />
          <input
            type="text"
            value={searchValue ?? ''}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search datasets..."
            className="w-full bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.08] rounded-xl pl-9 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-white/25 focus:outline-none focus:border-purple-500/50 focus:bg-slate-50 dark:focus:bg-white/[0.07] transition-all"
          />
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 dark:text-white/40 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Notification bell */}
        <button className="relative flex items-center justify-center w-9 h-9 rounded-xl text-slate-400 dark:text-white/40 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all">
          <Bell size={17} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-500" />
        </button>

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
              {initials}
            </div>
            <span className="hidden sm:block text-slate-900 dark:text-white text-sm font-medium max-w-[110px] truncate">
              {user?.name}
            </span>
            <ChevronDown
              size={14}
              className={`text-slate-400 dark:text-white/40 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-2xl overflow-hidden">
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-white/[0.06]">
                <p className="text-slate-900 dark:text-white text-sm font-medium truncate">{user?.name}</p>
                <p className="text-slate-400 dark:text-white/40 text-xs mt-0.5 truncate">{user?.email}</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Shield size={10} className="text-purple-500 dark:text-purple-400" />
                  <span className="text-purple-600 dark:text-purple-300/70 text-[10px] capitalize font-medium">
                    {user?.role}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="p-1.5 space-y-0.5">
                <button
                  onClick={() => setDropdownOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all"
                >
                  <User size={15} />
                  Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-500 dark:text-rose-400/80 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

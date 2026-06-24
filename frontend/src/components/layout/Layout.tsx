import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useSidebarStore } from '../../store/sidebarStore'

export default function Layout() {
  const { collapsed } = useSidebarStore()

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      {/* Main content — offset by sidebar width */}
      <div
        className={[
          'flex flex-col min-h-screen transition-all duration-300',
          collapsed ? 'lg:pl-16' : 'lg:pl-60',
        ].join(' ')}
      >
        <Outlet />
      </div>
    </div>
  )
}

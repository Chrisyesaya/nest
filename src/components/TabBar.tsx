import { NavLink } from 'react-router'
import { tabs } from '../tabs'
import { Icon } from './Icon'

/** Tab bar di bawah layar HP dengan tempat kosong di tengah untuk tombol Catat, sidebar di layar lebar. */
export function TabBar() {
  return (
    <nav
      aria-label="Utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-separator bg-surface pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1">
        {tabs.map(({ path, label, icon }) => (
          <li key={path} className="min-w-0 nth-3:col-start-4">
            <NavLink
              to={path}
              end
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-group text-label font-medium text-ink-secondary -outline-offset-2 hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-ink md:min-h-12 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-body md:aria-[current=page]:bg-surface"
            >
              <Icon path={icon} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

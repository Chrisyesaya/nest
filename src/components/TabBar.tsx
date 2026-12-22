import { NavLink } from 'react-router'
import { tabs } from '../tabs'

/** Tab bar di bawah layar HP, sidebar di layar lebar. */
export function TabBar() {
  return (
    <nav
      aria-label="Utama"
      className="fixed inset-x-0 bottom-0 border-t border-separator bg-surface pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="flex md:flex-col md:gap-1">
        {tabs.map(({ path, label }) => (
          <li key={path} className="min-w-0 flex-1">
            <NavLink
              to={path}
              end
              className="flex min-h-14 items-center justify-center rounded-group px-1 text-caption text-ink-secondary -outline-offset-2 aria-[current=page]:font-semibold aria-[current=page]:text-ink md:min-h-touch md:justify-start md:px-3 md:text-body md:aria-[current=page]:bg-surface"
            >
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

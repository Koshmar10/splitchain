import { Link, NavLink, Outlet } from 'react-router'
import { useTheme } from '../theme/useTheme.ts'
import './AppLayout.css'

const navItems = [
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/portfolio', label: 'Portofoliu' },
  { to: '/sell', label: 'Panou vânzător' },
]

export function AppLayout() {
  const { theme, toggleTheme } = useTheme()
  const nextTheme = theme === 'dark' ? 'luminoasă' : 'întunecată'

  return (
    <>
      <header className="header">
        <div className="header__inner">
          <Link to="/" className="header__logo">
            Splitchain
          </Link>

          <nav className="header__nav" aria-label="Navigare principală">
            {navItems.map((item) => (
              // `end`: /sell nu e activ și pe /sell/new
              <NavLink key={item.to} to={item.to} end className="header__link">
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="header__theme"
            onClick={toggleTheme}
            aria-label={`Treci la tema ${nextTheme}`}
            title={`Treci la tema ${nextTheme}`}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>
    </>
  )
}

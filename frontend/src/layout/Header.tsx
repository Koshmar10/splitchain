import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router'
import headerChev from '../assets/icons/header-chev.svg'
import headerChevDark from '../assets/icons/header-chev-dark.svg'
import headerCube from '../assets/icons/header-cube.svg'
import headerCubeDark from '../assets/icons/header-cube-dark.svg'
import headerUser from '../assets/icons/header-user.svg'
import headerUserDark from '../assets/icons/header-user-dark.svg'
import { Button } from '../components/ui/Button.tsx'
import { useTheme } from '../theme/useTheme.ts'
import { UserMenu, type FocusAfterClose } from '../wallet/UserMenu.tsx'
import { useWallet } from '../wallet/useWallet.ts'
import './Header.css'

const navItems = [
  { to: '/marketplace', label: 'Marketplace' },
  { to: '/portfolio', label: 'Portofoliu' },
  { to: '/sell', label: 'Panou vânzător' },
]

export function Header() {
  const { status, connect } = useWallet()
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const avatarRef = useRef<HTMLButtonElement>(null)
  const connectRef = useRef<HTMLButtonElement>(null)
  const focusConnect = useRef(false)
  const nextTheme = theme === 'dark' ? 'luminoasă' : 'întunecată'
  const hasAccount = status === 'connected' || status === 'wrong-network'

  // Contul a dispărut (ex. din MetaMask): închidem meniul.
  if (!hasAccount && menuOpen) setMenuOpen(false)

  // După Deconectare avatarul dispare, deci mutăm focusul pe butonul de conectare.
  useEffect(() => {
    if (!hasAccount && focusConnect.current) {
      focusConnect.current = false
      connectRef.current?.focus()
    }
  }, [hasAccount])

  const closeMenu = useCallback((focus?: FocusAfterClose) => {
    setMenuOpen(false)
    if (focus === 'avatar') avatarRef.current?.focus()
    if (focus === 'connect') focusConnect.current = true
  }, [])

  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__zone header__zone--logo">
          <Link to="/" className="header__logo" aria-label="Splitchain">
            <img className="header__icon--light" src={headerCube} alt="" />
            <img className="header__icon--dark" src={headerCubeDark} alt="" />
          </Link>
        </div>

        <nav className="header__nav" aria-label="Navigare principală">
          {navItems.map((item) => (
            // `end`: /sell nu e activ și pe /sell/new
            <NavLink key={item.to} to={item.to} end className="header__link">
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="header__zone header__zone--user">
          <button
            type="button"
            className="header__theme"
            onClick={toggleTheme}
            aria-label={`Treci la tema ${nextTheme}`}
            title={`Treci la tema ${nextTheme}`}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>

          {hasAccount ? (
            <div className="header__account" ref={accountRef}>
              <button
                type="button"
                ref={avatarRef}
                className="header__avatar-button"
                aria-label="Meniul contului"
                aria-expanded={menuOpen}
                aria-controls="user-menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className="header__avatar">
                  <img className="header__icon--light" src={headerUser} alt="" />
                  <img className="header__icon--dark" src={headerUserDark} alt="" />
                </span>
                <img className="header__icon--light" src={headerChev} alt="" />
                <img className="header__icon--dark" src={headerChevDark} alt="" />
              </button>
              {menuOpen && <UserMenu containerRef={accountRef} onClose={closeMenu} />}
            </div>
          ) : (
            <Button ref={connectRef} onClick={connect} disabled={status === 'connecting' || status === 'no-metamask'}>
              {status === 'connecting' ? 'Se conectează…' : 'Conectează portofelul'}
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}

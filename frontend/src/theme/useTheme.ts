import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

// Aceeași cheie ca în scriptul din index.html.
const STORAGE_KEY = 'splitchain-theme'
const darkQuery = '(prefers-color-scheme: dark)'

function storedTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY)
  return value === 'light' || value === 'dark' ? value : null
}

function systemTheme(): Theme {
  return window.matchMedia(darkQuery).matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => storedTheme() ?? systemTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Fără o alegere salvată, tema urmează sistemul și când acesta se schimbă.
  useEffect(() => {
    const query = window.matchMedia(darkQuery)
    const onChange = () => {
      if (!storedTheme()) setThemeState(systemTheme())
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const setTheme = useCallback((next: Theme) => {
    localStorage.setItem(STORAGE_KEY, next)
    setThemeState(next)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [theme, setTheme])

  return { theme, setTheme, toggleTheme }
}

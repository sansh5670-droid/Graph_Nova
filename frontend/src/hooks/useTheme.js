import { useState, useEffect } from 'react'

/**
 * Manages the app-wide dark/light theme.
 * - Persists to localStorage under 'gn-theme'
 * - Applies/removes the 'light' class on <html>
 * - Any component that imports useTheme() gets reactive updates
 *   when the sidebar toggle fires (via MutationObserver).
 */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'dark'
    return localStorage.getItem('gn-theme') || 'dark'
  })

  // Apply class to <html> and persist whenever state changes
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light')
    localStorage.setItem('gn-theme', theme)
  }, [theme])

  // Watch <html> class so all consumers stay in sync when any
  // component calls toggle() — no prop-drilling needed
  useEffect(() => {
    const obs = new MutationObserver(() => {
      const isLight = document.documentElement.classList.contains('light')
      setTheme(prev => {
        const next = isLight ? 'light' : 'dark'
        return next === prev ? prev : next
      })
    })
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => obs.disconnect()
  }, [])

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.classList.toggle('light', next === 'light')
    localStorage.setItem('gn-theme', next)
  }

  return { theme, toggle }
}

import { useEffect } from 'react'
import type { Theme } from '../types'

const KEY = 'theme'
const lightQuery = window.matchMedia('(prefers-color-scheme: light)')

function apply(theme: Theme): void {
  const light = theme === 'light' || (theme === 'system' && lightQuery.matches)
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f3f5f3' : '#101312')
}

/** Runs before the first paint. The database is slower, so the last theme is also kept here. */
export const applySavedTheme = () => apply((localStorage.getItem(KEY) as Theme | null) ?? 'dark')

export function useTheme(theme: Theme | undefined): void {
  useEffect(() => {
    if (!theme) return
    localStorage.setItem(KEY, theme)
    const update = () => apply(theme)
    update()
    lightQuery.addEventListener('change', update)
    return () => lightQuery.removeEventListener('change', update)
  }, [theme])
}

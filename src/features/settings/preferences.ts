export type Theme = 'system' | 'light' | 'dark'

const THEME = 'focus-flow-theme'
const SOUND = 'focus-flow-sound'

export function getTheme(): Theme {
  const theme = localStorage.getItem(THEME)
  return theme === 'light' || theme === 'dark' ? theme : 'system'
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(THEME, theme)
  applyTheme()
}

export function applyTheme(): void {
  document.documentElement.dataset.theme = getTheme()
}

export function isSoundOn(): boolean {
  return localStorage.getItem(SOUND) !== 'off'
}

export function setSoundOn(on: boolean): void {
  localStorage.setItem(SOUND, on ? 'on' : 'off')
}

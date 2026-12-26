import { useEffect, useState } from 'react'
import { isDemo } from './data/demo'
import { FocusPage } from './features/focus/FocusPage'
import { HistoryPage } from './features/history/HistoryPage'
import { InsightsPage } from './features/insights/InsightsPage'
import { SettingsPage } from './features/settings/SettingsPage'

// Addresses after a # work on any static host, without rules for unknown paths.
const pages = [
  { hash: '#/focus', name: 'Focus', Page: FocusPage },
  { hash: '#/insights', name: 'Insights', Page: InsightsPage },
  { hash: '#/history', name: 'History', Page: HistoryPage },
  { hash: '#/settings', name: 'Settings', Page: SettingsPage },
]

export function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const update = () => {
      setHash(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  const current = pages.find((page) => page.hash === hash) ?? pages[0]!

  return (
    <>
      <header>
        <a className="brand" href="#/focus">
          Focus-Flow
        </a>
        <nav aria-label="Pages">
          {pages.map((page) => (
            <a key={page.hash} href={page.hash} aria-current={page === current ? 'page' : undefined}>
              {page.name}
            </a>
          ))}
        </nav>
      </header>
      {isDemo && (
        <p className="demo">
          You are looking at sample data. <a href="./">Use the app yourself</a>
        </p>
      )}
      <main>
        <current.Page />
      </main>
    </>
  )
}

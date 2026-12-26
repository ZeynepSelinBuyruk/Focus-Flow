import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ChangeEvent } from 'react'
import { BackupError, createBackup, deleteEverything, restoreBackup } from '../../data/backup'
import { isDemo } from '../../data/demo'
import { listSubjects } from '../../data/subjects'
import { ConfirmButton } from '../../ui/ConfirmButton'
import { plural } from '../../ui/format'
import { getTheme, isSoundOn, setSoundOn, setTheme, type Theme } from './preferences'
import { SubjectName } from './SubjectName'

const themes: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

async function downloadBackup() {
  const now = new Date()
  const url = URL.createObjectURL(new Blob([await createBackup(now)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `focus-flow-${now.toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export function SettingsPage() {
  const subjects = useLiveQuery(listSubjects)
  const [theme, setThemeState] = useState(getTheme)
  const [sound, setSound] = useState(isSoundOn)
  const [permission, setPermission] = useState(() => ('Notification' in window ? Notification.permission : undefined))
  const [message, setMessage] = useState('')

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    try {
      setMessage(`Restored ${plural(await restoreBackup(await file.text()), 'session')}.`)
    } catch (error) {
      setMessage(error instanceof BackupError ? error.message : 'The backup could not be restored.')
    }
    // Lets the same file be chosen again.
    input.value = ''
  }

  return (
    <div className="stack">
      <h1>Settings</h1>

      <section className="card stack">
        <h2>Appearance</h2>
        <fieldset>
          <legend className="visually-hidden">Theme</legend>
          <div className="segments">
            {themes.map(({ value, label }) => (
              <label key={value}>
                <input
                  type="radio"
                  name="theme"
                  checked={theme === value}
                  onChange={() => {
                    setTheme(value)
                    setThemeState(value)
                  }}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="card stack">
        <h2>When a timer ends</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={sound}
            onChange={(event) => {
              setSoundOn(event.target.checked)
              setSound(event.target.checked)
            }}
          />
          Play a sound
        </label>
        {permission === 'default' && (
          <button
            type="button"
            className="button"
            onClick={() => void Notification.requestPermission().then(setPermission)}
          >
            Allow notifications
          </button>
        )}
        {permission === 'granted' && <p>Notifications are on.</p>}
        {permission === 'denied' && <p>Notifications are blocked in your browser settings.</p>}
        <p className="hint">
          The app has to stay open. If your device puts it to sleep, the alert can come late, but the recorded time is
          still right.
        </p>
      </section>

      {subjects && subjects.length > 0 && (
        <section className="card stack">
          <h2>Subjects</h2>
          <ul className="stack-small">
            {subjects.map((subject) => (
              <li key={subject.id}>
                <SubjectName key={subject.name} subject={subject} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card stack">
        <h2>Your data</h2>
        <p className="muted">
          Everything stays in this browser. Clearing the browser data deletes it, so save a backup now and then.
        </p>
        <div className="row">
          <button type="button" className="button" onClick={() => void downloadBackup()}>
            Download backup
          </button>
          <label className="button">
            Restore backup
            <input className="visually-hidden" type="file" accept=".json,application/json" onChange={restore} />
          </label>
          <ConfirmButton
            label="Delete everything"
            confirmLabel="Delete all sessions"
            onConfirm={() => void deleteEverything().then(() => setMessage('Everything was deleted.'))}
          />
        </div>
        <p role="status">{message}</p>
        {!isDemo && (
          <p className="hint">
            Just looking? <a href="?demo#/insights">Open the app with sample data</a>. Your own sessions are not touched.
          </p>
        )}
      </section>
    </div>
  )
}

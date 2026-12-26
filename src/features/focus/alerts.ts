import { isSoundOn } from '../settings/preferences'

let audio: AudioContext | undefined

/** Browsers only allow sound after a click, so this runs when a timer is started. */
export function prepareSound(): void {
  audio ??= new AudioContext()
  void audio.resume()
}

/** Two soft notes, made here so there is no sound file to load. */
function playChime(): void {
  if (!audio || !isSoundOn()) return
  for (const [index, frequency] of [523.25, 783.99].entries()) {
    const start = audio.currentTime + index * 0.25
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.2, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 1.2)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 1.2)
  }
}

async function showNotification(title: string): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return
  // Android only shows notifications that come from the service worker.
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration) await registration.showNotification(title, { icon: 'icon-192.png', tag: 'timer' })
  else new Notification(title, { tag: 'timer' })
}

export function alertUser(title: string): void {
  playChime()
  void showNotification(title)
}

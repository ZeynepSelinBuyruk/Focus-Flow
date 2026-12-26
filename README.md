# Focus-Flow

A focus timer that shows when you concentrate best and for how long. Tap a button whenever your mind wanders, and after a few sessions the app suggests a session length that suits you.

It runs in the browser, works offline and can be installed on a phone. There is no account and no server: everything stays on your device.

**[Open the app](https://zeynepselinbuyruk.github.io/Focus-Flow/)** or [look around with sample data](https://zeynepselinbuyruk.github.io/Focus-Flow/?demo#/insights).

| Focus | Insights | Patterns |
| --- | --- | --- |
| <img src="docs/images/focus.png" width="250" alt="A running session: a ring that fills up, with a notch at each distraction"> | <img src="docs/images/insights.png" width="250" alt="The suggested session length, totals and focus time per day"> | <img src="docs/images/patterns.png" width="250" alt="A map of focus time by weekday and hour, and the average rating by time of day"> |

The sessions in the pictures are sample data.

## Features

- Focus sessions of 25, 50 or any number of minutes, with pauses and breaks
- One tap to record a distraction, with an optional reason, while the timer keeps going
- A focus rating and a note at the end of each session
- Insights: focus time per day and subject, the hours you study, the time of day you focus best and the minute your attention drifts
- A suggested session length based on your own sessions
- Editing, deleting, backup and restore
- Light and dark mode
- A demo with sample data

## How it works

- **The timer does not count down.** It stores when a session started and when it was paused, and calculates the rest from the clock. The time is still right after a reload, in a background tab or when the device was asleep.
- **The running session is in the database.** A reload does not lose it, and two open tabs show the same session.
- **Sessions are cut at every full hour for the statistics.** One that runs past midnight counts for both days.
- **Distractions are compared with the sessions that lasted that long.** Few sessions reach minute 45, so counting distractions alone would make late minutes look calm.
- **The suggestion uses the Kaplan-Meier estimate.** A 25-minute session without distractions only says that attention lasted longer than 25 minutes. The estimate takes that into account and finds the minute by which attention has drifted in half of the sessions. The result is rounded down to five minutes and stays between 10 and 60. It needs at least 8 sessions.
- **Sample data has its own database,** so it never mixes with real sessions.

## Built with

- React 19 and TypeScript, built with Vite
- IndexedDB through Dexie
- vite-plugin-pwa for offline use and installing
- Vitest and Playwright for tests

The charts are small components in `src/features/insights`, without a chart library.

## Project structure

```
src/
  timer/      timer calculations
  data/       database, the running session, backup and sample data
  insights/   statistics and the suggested length
  features/   the pages: focus, insights, history and settings
  ui/         small shared pieces
e2e/          tests in a real browser
```

`timer` and `insights` only take data and return results, so they are tested without a browser.

## Run it

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/ZeynepSelinBuyruk/Focus-Flow.git
cd Focus-Flow
npm install
npm run dev
```

## Tests

```bash
npm test
npx playwright install chromium
npm run e2e
```

`npm run e2e` builds the app and tests it in Chromium at desktop and phone size.

## Limits

- The sound and the notification at the end of a session need the app to be open. If the phone puts it to sleep, they can come late, but the recorded time is still right.
- Sessions are not synced between devices. A backup can be moved by hand.

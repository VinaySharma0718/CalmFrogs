# Calm Frogs

A stress-management web app that helps TCU students turn stress into energy by breaking down assignments, focusing, tracking mood, and finding real campus support.

**Live demo:** https://calmfrogs.onrender.com (free hosting: the first visit after a quiet period can take up to a minute to wake up)

## What it does

College students say exams and assignments are their biggest stressors, and most have 30 minutes or less a day to deal with stress. Calm Frogs puts the tools for that in one place:

- **Plan your work:** add assignments, split them into small steps with templates, and let auto-plan spread the steps across the days before the deadline. List, calendar and week views.
- **Sync D2L and your calendars:** paste your TCU Online (D2L), Google, Outlook or Apple calendar feed link, or upload an `.ics` file. Assignments and exams show up on the dashboard and can become tasks automatically.
- **Focus:** a Pomodoro-style timer that keeps running while you move between pages, plus background music from a Spotify, Apple Music, YouTube or SoundCloud link.
- **Check in and reflect:** one-tap stress and mood check-ins, a weekly progress chart, a semester heatmap, a private journal and notes.
- **Calm down fast:** guided breathing, 5-4-3-2-1 grounding and short lessons on the "stress is energy" mindset.
- **Get real help:** official TCU counseling, health and student-support links, with crisis numbers always visible.

Everything is saved in your own browser. There is no account, no database and no AI chat. Calm Frogs is a wellness and organization tool, **not** therapy or medical care.

## Screenshot

![screenshot](screenshot.png)

## How to run it

You need **Node.js 18 or newer** ([download it here](https://nodejs.org/), the LTS version is fine) and **Git**.

1. Open a terminal (PowerShell on Windows, Terminal on Mac).
2. Download the project:
   ```bash
   git clone https://github.com/VinaySharma0718/CalmFrogs.git
   ```
3. Go into the folder:
   ```bash
   cd CalmFrogs
   ```
4. Install the dependencies (this takes a minute the first time):
   ```bash
   npm install
   ```
5. Start the app:
   ```bash
   npm run dev
   ```
6. Open **http://localhost:5173** in your browser.
7. Click **"Or explore with sample data →"** on the landing page to see every page filled with example tasks, check-ins and a sample D2L calendar. Or click **Get started** to set it up as a new student.
8. To stop the app, go back to the terminal and press **Ctrl + C**.

To run the 127 automated tests:

```bash
npm test
```

## What I'd add next

- **Accounts and sync across devices.** Right now data lives in one browser. A small backend (for example Supabase with row-level security and encrypted journal entries) would let a student use it on their phone and laptop.
- **Real reminders.** Push notifications for deadlines and check-ins that work even when the tab is closed.
- **Test D2L sync with a real TCU account.** The feed import works with real iCal feeds (tested with a public Google Calendar), but I couldn't confirm the exact D2L "Subscribe" steps for every course setup.
- **Live campus events** from TCU's event calendar, in place of the current placeholder.
- **A mobile app version** so the focus timer and music keep working with the screen locked.

---

## Features in detail

| Area | What it does |
|---|---|
| **Landing page** | Branding, the "stress is energy" idea, survey findings, feature preview, and an "explore with sample data" option. |
| **Onboarding assessment** | 8 optional questions from the student survey, a personalized summary, and recommended features. It can be skipped or retaken. It is not a diagnosis. |
| **Dashboard** | Matches the Calm Frogs design: plum sidebar with campus skyline, a hero ("Good morning! ☀ You've got this…"), one-tap **Your Stress Today** mood faces (with undo), **Today's Recommendation** (with its reason), **Weekly Progress** chart (stress vs. mood, Mon–Sun), a **Focus Timer** ring, **Quick Access** tiles, **Upcoming Assignments** (your tasks + D2L items) and an encouragement card. Bell (deadlines in 48 h, overdue, exams this week, sync errors), music and account menus on every page. |
| **Background music** | Paste any Spotify, Apple Music, YouTube or SoundCloud link (track, album, playlist, video or live stream) or pick a study preset. The official player docks in the corner and **keeps playing while you move between pages**; minimize or stop it any time. Recently played links are remembered. |
| **D2L & calendar sync** | Connect **TCU Online (D2L)**, Google, Outlook or Apple calendars with their private iCal/“Subscribe” feed link, or upload an `.ics` file. Assignments, quizzes and exams are recognised automatically and appear on the dashboard, task calendar and bell, and can be turned into tasks automatically (due-date changes update; deleted tasks stay deleted). Feeds refresh about hourly. Export your deadlines as `.ics` (with day-before reminders) or add any task to Google Calendar in one click. |
| **Tasks** | Full CRUD for assignments: course, priority, due date and time, description. Subtasks with breakdown templates (research paper, exam prep…). Auto-plan spreads steps across the days before the deadline. List view (search, filter, sort, course filter), **Calendar** view, and **Week plan** view with catch-up and unscheduled steps. Overdue markers, progress bars, completion percentages. |
| **Focus timer** | Quick (10), Pomodoro (25), Deep work (50), or a custom length. Start, pause, resume and reset. A circular progress ring. Optional automatic break. A completion chime and optional browser notification. Ambient sounds (rain, ocean, deep hum, soft static) are generated in the browser. Session history. The timer keeps running across pages and survives a refresh. |
| **Journal & notes** | Private journal with optional prompts, mood labels, dates, search, edit and delete. Ctrl/⌘+S saves. A separate color-coded Notes board with pinning. |
| **Stress education** | Six short lessons with quick-check questions and reflections. A guided **"Walk Through the Stress-Enhancing Mindset"** (notice it, own it, use it) that writes a personal reframe. Reframe practice cards. |
| **Mood tracker** | Stress (1–5) and mood check-ins with tags and notes. Week, month and semester summaries, a trend chart (with a table view), average stress by weekday, a semester **heatmap**, and a "possible patterns" section (clearly labeled as observations, not conclusions). |
| **Quick relief** | Reachable from every page: animated guided breathing (presets plus custom seconds), 5-4-3-2-1 grounding, one-minute mindfulness, a quick journal prompt, and a 2-minute screen-free break. Crisis contacts are always shown. |
| **Healthy habits** | Rule-based recommendations filtered by available time, each with a "why" line, plus "scroll swaps". |
| **Campus resources** | Verified official TCU links and phone numbers (Counseling 24/7 line, Health Center, Dean of Students, Advising, Career Center, Police, Campus Rec, Student Activities, Clubs & Orgs). Also an accountability partner list, social ideas, and an encouragement wall. The live event feed is a clearly labeled placeholder. No AI chat. |
| **Settings** | Calendar connections, profile, retake or delete the assessment, a personalization toggle, low-pressure notifications (off by default), light/dark/system theme, reduced motion, a privacy notice, export and import of your data as JSON, sample data, and "clear all data" with confirmation. |

## Tech stack

- **React 18 + TypeScript**, built with **Vite**
- **Tailwind CSS** for a custom purple/lavender/green design system
- **React Router** for client-side routing, with lazy-loaded pages
- **Recharts** for charts and **lucide-react** for icons
- **Web Audio API** for ambient sound and the chime (no audio files)
- **localStorage** for persistence (see *Data & privacy*)

## Scripts

Tested with Node 24. All scripts:

```bash
npm run build      # type-check and build to dist/
npm run preview    # serve the production build locally
npm run typecheck  # TypeScript only
npm test           # run all 127 automated tests once
npm run test:watch # re-run tests as you edit
```

### Automated tests

Tests use **Vitest** with **Testing Library** (jsdom) and live in `tests/`:

| File | What it covers |
|---|---|
| `unit/ics.test.ts` | D2L/Google calendar parsing (folded lines, time zones, all-day, cancelled, course detection), assignment/exam classification, `.ics` export round-trip, Google Calendar links |
| `unit/sync.test.ts` | Turning synced deadlines into tasks (no duplicates, due-date changes, deleted stays deleted), bell alerts |
| `unit/proxy.test.ts` | The `/api/ics` sync service: https only, blocks private addresses and redirects, size limit, friendly errors |
| `unit/music.test.ts` | Spotify / Apple Music / YouTube / SoundCloud link → player conversion, all presets |
| `unit/core.test.ts` | Dates, auto-planning steps, recommendations, saving/loading and upgrading old data |
| `ui/flows.test.tsx` | Full-app flows: onboarding, dashboard mood tap + undo, focus timer, D2L items, bell, theme, music dock, tasks with templates, journal, every page renders, official-only resource links, data survives refresh |
| `ui/connect.test.tsx` | D2L & Calendars page: validation, syncing through the proxy, errors, `.ics` upload, disconnecting |

**Tip for presentations:** on the landing page, click **"Or explore with sample data →"**. It fills the app with realistic tasks, 4 weeks of check-ins, focus sessions, journal entries and a sample D2L calendar so every chart and view has content. Settings → **Clear all data** resets everything.

## Deploy it as a public website

The app is a static site (`dist/`) plus **one tiny serverless function, `/api/ics`**, which fetches calendar feeds for D2L/Google sync (calendar servers block direct browser requests). It only accepts `https://`/`webcal://` links, blocks private/internal addresses, caps size (5 MB) and time (12 s), checks the response is a calendar, and stores nothing.

- `npm run dev` / `npm run preview`: the function runs inside Vite automatically.
- **Vercel**: `api/ics.ts` is picked up automatically.
- **Netlify**: `netlify/functions/ics.mts` is picked up automatically (`netlify.toml` included).
- **GitHub Pages / plain static hosts**: everything works except linking feeds by URL. Students can still **upload an .ics file** on the Connect page.

### Option A: Vercel (recommended)
1. Push the `calm-frogs` folder to a GitHub repository.
2. Go to vercel.com → **Add New Project** → import the repository.
3. Vercel detects Vite. The build command is `npm run build` and the output directory is `dist`. Click **Deploy**.
4. You get a public URL such as `https://calm-frogs.vercel.app`.

Or from the command line: `npm i -g vercel`, then run `vercel` inside `calm-frogs`.

### Option B: Netlify
1. Netlify → **Add new site** → **Import from Git** (or drag and drop the `dist/` folder after running `npm run build`).
2. Build command: `npm run build`. Publish directory: `dist`.
3. `netlify.toml` already handles page refreshes on routes such as `/app/tasks` and deploys the sync function.

### Option C: GitHub Pages / any static host
Run `npm run build` and upload `dist/`. Configure the host to serve `index.html` for unknown paths (the SPA fallback). If you deploy under a sub-path, set `base` in `vite.config.ts`.

## Data & privacy

- **No database and no account.** Everything is saved in the browser's `localStorage` under the key `calmfrogs:v1`, so data survives refreshes and navigation.
- **Your journal, notes and check-ins never leave the device.** No analytics, no AI services, no third-party data sharing.
- **External requests** happen only for: Google Fonts; music players you choose (official Spotify/Apple/YouTube-nocookie/SoundCloud embeds, which follow their own privacy policies); and calendar feeds you connect, fetched through `/api/ics` (the link passes through, nothing is logged or stored server-side).
- **Calendar links are secrets.** A D2L/Google iCal link lets anyone with it read that calendar. Calm Frogs stores it only in this browser; disconnecting removes it.
- **Limitations of this local demo:**
  - Data doesn't sync across devices or browsers.
  - Clearing browser data erases it. Use **Settings → Export** to back up, and **Import** to restore.
  - Anyone using the same browser profile can see the data.
  - Notifications only work while a tab is open (no push server).
- **Adding a backend later:** all reads and writes go through `src/lib/store.tsx`. To add accounts, swap the `loadState`/`saveState` functions in `src/lib/storage.ts` for API calls (for example to Supabase or Firebase with Row-Level Security). If you do, encrypt journal entries.

## Project structure

```
src/
  App.tsx                 routes and theme handling
  main.tsx                providers (store, focus timer, toasts, error boundary)
  index.css               Tailwind and design tokens
  components/
    ui/index.tsx          design system: Button, Card, Modal, Field, Toggle, Segmented, ProgressBar, EmptyState…
    layout/               app shell (sidebar, mobile top bar and bottom tabs), nav config
    Frog.tsx              SVG frog mascot and logo
    StressCheckin.tsx     shared check-in widget
    TaskBits.tsx, ActivityIcon.tsx, Toast.tsx, ErrorBoundary.tsx
    MusicDock.tsx         persistent Spotify / Apple Music / YouTube / SoundCloud player
    Illustrations.tsx     hero frog, campus skyline, leaves, lotus, mood faces
  pages/                  Landing, Onboarding, Dashboard, Tasks, Focus, Journal, Learn,
                          Mood, Relief, Resources, Habits, Connect (D2L & calendars), Settings, NotFound
  lib/
    store.tsx             app state and all CRUD actions (persisted)
    storage.ts            localStorage load/save, defaults
    focus.tsx             global focus-timer engine (survives navigation and refresh)
    recommend.ts          transparent rule-based recommendations
    audio.ts              Web Audio ambient sound and chime
    ics.ts                iCalendar parser (D2L/Google/Outlook/Apple) + .ics export + Google links
    calendar.ts           feed sync, auto-refresh, bell alerts
    music.ts              share-link → embed-player conversion
    date.ts, types.ts, useNudge.ts
  data/                   survey options, lessons, prompts, templates, TCU resources, sample data
server/icsProxy.ts        shared calendar-feed fetcher (used by Vite, Vercel and Netlify)
api/ics.ts                Vercel function · netlify/functions/ics.mts  Netlify function
```

## Connecting D2L (TCU Online)

1. Sign in at d2l.tcu.edu and open **Calendar**.
2. Choose **Subscribe**, pick all courses, and copy the feed link (`webcal://…` or `https://…`).
3. In Calm Frogs: **D2L & Calendars** → paste the link → **Connect & sync**.

Menu names can vary between D2L versions, and a school can turn feeds off. If you can't find Subscribe, ask the TCU IT Help Desk or upload an exported `.ics` file. The sample data includes a clearly labelled **"D2L (sample)"** calendar so the feature can be demoed without a real account.

## Research behind the design

From the Calm Frogs student survey and an interview with TCU counseling staff:
- 63.4% of students have ≤30 min a day for stress relief → every tool takes under 10 minutes.
- Over half of students scroll to cope → "scroll swaps" and screen-free breaks.
- 95.8% said stress disrupted their sleep → breathing guides and sleep tags in check-ins.
- Exams (73.2%) and assignments (67.6%) are the top stressors, and 71.8% wanted task breakdowns → the task manager is the core feature.
- Focus timers were the second most wanted feature (40.8%).
- "Stress is energy you can use" → the stress-enhancing mindset lessons and walkthrough.

## Campus information

TCU links and phone numbers in `src/data/resources.ts` were checked against official tcu.edu pages in December 2026. Re-verify them before each semester. Calm Frogs is a student project and is not affiliated with or endorsed by TCU.

## Crisis resources

If you or someone you know is in crisis: **call or text 988** (Suicide & Crisis Lifeline). TCU students can call the **TCU Counseling 24/7 helpline at 817-257-7233**. In an emergency, call **911**.

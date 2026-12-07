# AI Notes

> **Before submitting:** every section below describes things that actually happened while building Calm Frogs. The sections marked ✏️ **must be written by me in my own words**. Delete these notes and the ✏️ prompts when done.

## Tools I used

- **Claude Code (Claude Opus), in the Claude desktop app.** It wrote most of the code: the React/TypeScript app, the calendar parser, the sync proxy, the music player dock and the 127 automated tests.
- **Claude in Chrome.** I had Claude open the running app in my own Chrome browser and click through every feature, the way a user would.
- **Vitest + Testing Library** for the automated tests (`npm test`).
- My own design mockup of the dashboard, which I gave Claude to follow, and our class survey and counseling interview results, which decided what features to build.

## What it got right

- **Turning the survey into features.** It used our survey numbers directly (for example, 63% of students have 30 minutes or less a day, so every relief tool takes under 10 minutes; 72% wanted task breakdowns, so the task manager became the core feature).
- **Following my mockup.** The dashboard layout, plum sidebar, mood faces, weekly progress chart, focus ring and quick-access tiles match the design I gave it.
- **Calendar sync that really works.** It wrote a parser for iCal feeds (the format D2L, Google, Outlook and Apple all export) that handles time zones, all-day events and cancelled events, and recognizes assignments vs. exams. Syncing a real public Google Calendar imported 33 items correctly.
- **Thinking about safety without being asked.** The `/api/ics` sync service only accepts `https://` links, blocks requests to private/internal addresses, limits size and time, and stores nothing. It also treated calendar feed links as secrets in the privacy section.
- **Honest wellness wording.** It kept saying Calm Frogs is not therapy, used only official tcu.edu links for resources, and labeled mood "patterns" as observations, not conclusions.
- **Tests that catch real bugs.** When I asked for tests, it wrote 127 of them, and for the bell bug below it proved the test works by undoing the fix and watching the test fail.

## What it got wrong

### 1. The notification bell said "Due tomorrow" for things due in two days

- **What I asked for:** D2L assignments, deadlines and exams synced into the app, so the app can warn me about what's coming up.
- **What it gave me:** a bell icon that lists everything due in the next 48 hours. But the label only had two options: "Due today" or "Due tomorrow". Anything due the day after tomorrow was still labeled "Due tomorrow".
- **Why it was wrong:** a 48-hour window can reach two calendar days ahead, so the label was flat-out wrong for some items. For a stress app, a wrong deadline is the worst kind of bug: it makes a student panic about something that isn't due yet, or trust a date that's off.
- **How I figured out it was wrong:** during the feature walkthrough in Chrome (on Thursday, Dec 3), the bell said an assignment was "Due tomorrow", but the same assignment on the dashboard showed **Dec 5**. The two screens disagreed.
- **How I fixed it:** the label now uses the actual weekday ("Due Saturday") for anything past tomorrow (`computeAlerts` in `src/lib/calendar.ts`). A unit test in `tests/unit/sync.test.ts` checks an item due in 2 days is *not* called "tomorrow". We confirmed the test fails if the fix is removed.

### 2. A music preset was "verified" but didn't play

- **What I asked for:** background music from Spotify, Apple Music, YouTube or anything.
- **What it gave me:** a list of study-music presets, including a famous 24/7 "lofi hip hop radio" YouTube live stream. Claude said the presets had been verified.
- **Why it was wrong:** the check it ran only confirmed the video ID existed. It never actually played it. When played in the app's player, YouTube showed "Video unavailable. This live stream recording is not available." Live streams end and restart under new IDs, so a hard-coded live-stream ID breaks. Claude also tried a "current live stream of this channel" embed, and that failed too.
- **How I figured out it was wrong:** by pressing play on every preset in the real browser instead of trusting the "verified" claim.
- **How I fixed it:** removed the dead preset and replaced it with a Spotify lofi playlist (playlists don't expire the way live streams do). The lesson for me: "it exists" is not the same as "it works". Things have to be checked the way a user would use them.

### 3. On a phone, half the pages scrolled sideways

- **What I asked for:** to follow my mockup and "make it crazy good". The app was supposed to work on phones as well as laptops.
- **What it gave me:** pages that looked right on a laptop. But on a 375-pixel-wide phone screen, the Dashboard was 426 px wide, D2L & Calendars was 537 px and Mood was 440 px, so the whole page slid left and right.
- **Why it was wrong:** CSS grid items won't shrink smaller than their content by default (`min-width: auto`). A long assignment title or course name pushed its column wider than the screen, even though the text was supposed to be cut off with "…".
- **How I figured out it was wrong:** by testing at phone size and measuring the page width against the screen width with the browser's developer tools.
- **How I fixed it:** made the grids one column on small screens and added one global rule, `.grid > * { min-width: 0; }`, in `src/index.css` so grid items are allowed to shrink. The same root cause also cut off the "Overwhelmed" mood label on wide screens; that was fixed with `minmax(0, …)` columns.

### 4. Smaller things it got wrong

- **Used an icon that doesn't exist.** It imported a `CalendarSync` icon that isn't in the version of the icon library we use, which crashed the page. Fixed by using `CalendarCheck`.
- **The design disappeared after a config change.** After it edited the Tailwind config, the plum sidebar and gradients didn't show up, because the dev server was still running with the old config. Caught by looking at a screenshot. Fixed by restarting the dev server.
- **Wrong counts after syncing.** The "added X tasks" message was computed inside a React state update that hadn't run yet, so the numbers could be wrong. It was rewritten as a separate function (`mergeEvents` in `src/lib/store.tsx`) that can be tested.
- **Some tests were flaky or claimed too much.** One test passed or failed at random because it matched a loading message instead of the real heading. Another test's name said it checked more than it really did. Both were fixed. Later, when the project was installed fresh in a new folder (the way a stranger would run it from the README), one onboarding test failed: the first page load was slower on a cold start than the test's 1-second wait. Gave that step a 5-second wait; all 127 tests then passed on the fresh copy.

## What I had to understand myself

✏️ *Write this part yourself. Some questions to answer honestly:*
- *Which decisions came from me and not the AI? (The mockup, which features mattered from the survey, D2L instead of a generic to-do list, music…)*
- *Pick one piece of code you can explain without help, for example how a D2L feed link becomes tasks (`/api/ics` → `parseIcs` → `mergeEvents`), or why `min-width: 0` fixed the phone layout. Explain it here in your own words.*
- *How did you decide whether something the AI showed you was actually right?*

## What I'd do differently

✏️ *Write this part yourself. Some starting points that came out of this project:*
- *Test on a phone-sized screen from the start, not at the end.*
- *Don't accept "verified" from the AI. Press play, click the button, compare the two screens.*
- *Ask for tests earlier, so bugs like the bell label get caught before a walkthrough.*
- *Anything about how you'd write your prompts or plan the project differently.*

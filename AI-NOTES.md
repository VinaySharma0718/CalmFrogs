# AI Notes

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

**The decisions were mine, not the AI's.** Claude wrote the code, but it didn't decide what to build:
- I gave it my own dashboard mockup and told it to stick to it.
- Our survey and the counseling interview decided the features. Exams and assignments were the top stressors, so the task manager and D2L sync became the core of the app instead of extra wellness content.
- I asked for D2L sync because that's where TCU actually posts assignments and exams, and for background music because studying with music is what students already do.
- I asked for the app to be tested in my own Chrome and for automated tests to be written. That's where almost every bug in this file was found.

**How D2L sync works, start to finish.** I needed to understand this to trust it and to demo it:
1. D2L (and Google, Outlook, Apple) can give you a private calendar feed link. It's a text file in the iCal format, with one block per event.
2. The browser isn't allowed to download that file directly from another website, so the app sends the link to its own small server function, `/api/ics`. That function fetches the file and passes it back. It only accepts `https://` links and blocks addresses inside a private network, so nobody can use it to reach things they shouldn't.
3. `parseIcs` reads the file and decides whether each event is an assignment, an exam or a regular event, based on words like "Due", "Quiz" or "Exam".
4. `mergeEvents` turns upcoming assignments and exams into tasks. If a due date moves in D2L, the task updates. If I delete a task, it stays deleted on the next sync.

**Why the phone layout broke.** Grid columns in CSS won't get narrower than the longest thing inside them unless you allow it with `min-width: 0`. One long course name was enough to push the whole page wider than a phone screen.

**"It says it works" is not proof.** The AI said the music presets were verified, and one of them didn't play. I learned to check results the way a user would: press play, click the button, compare two screens that should agree.

## What I'd do differently

- **Test on a phone-sized screen from day one.** Three pages scrolled sideways on a phone, and nobody noticed until the end because everything was built on a laptop screen.
- **Ask for tests while building, not after.** The bell bug ("Due tomorrow" for something due in two days) would have been caught as soon as it was written if there had been a test for the date labels.
- **Never take "verified" at face value.** I'd ask the AI *how* it checked something. "The ID exists" and "it plays" are different checks.
- **Don't hard-code things that expire.** A YouTube live stream gets a new ID when it restarts. Playlists and saved links are safer.
- **Build in smaller steps and check each one.** Big requests ("make it crazy good", D2L sync, music, all at once) produced a lot of code quickly, which made it harder to spot what was wrong. Smaller requests with a check after each would have caught problems earlier.

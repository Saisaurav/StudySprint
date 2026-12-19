# StudySprint — Smart Study Planner

A simple personal study tracker, styled like a warm study journal, that turns daily study logs into clear feedback and helpful reminders. Built for the IAIB 2026 problem statement.

**Live app:** _add your live link here_
**Video:** _add your unlisted YouTube / Google Drive link here_

## What it does
Students log each study session (date, subject, optional topic, minutes, confidence 1–5). StudySprint shows where their time goes, which subjects are neglected or weak, and how close they are to their weekly study-hours goal.

## Features

| # | Feature | Where | How it works |
|---|---------|-------|--------------|
| F1 | Add an entry | Log session | Form with date, subject, topic, minutes and confidence. Rejects blank fields, zero/negative or non-whole minutes, sessions over 24 h, impossible or future dates, and confidence outside 1–5. Errors show next to each field. |
| F2 | Saved history | History | All sessions, newest first. Stored in the browser's `localStorage`, so they stay after refresh or reopening. |
| F3 | Edit and delete | History → Edit / Delete | Edit opens the same form pre-filled; delete asks for confirmation. Totals, charts, progress and alerts recalculate immediately (also across open tabs). |
| F4 | Filter and search | History | Search by subject or topic, filter by subject and by a From/To date range (validated), plus quick ranges: This week, Last 30 days, All time. Shows the count and total time of matching sessions. |
| F5 | Goal and dashboard | Dashboard | Set a weekly study-hours goal. Shows hours this week, a progress bar to the goal, the weakest subject (the subject containing the lowest individual recorded confidence rating; ties are resolved by recency and then average confidence), a study-time-per-subject chart and a minutes-per-day chart for the last 7 days. |
| F6 | Smart alerts | Dashboard | "You haven't studied Science for 3 days. Time to revise it!" for any subject not studied in 3+ days (disappears when a recent session is added); "You're 7 hours short of this week's target." calculated from the current week's total; low-confidence and "nothing logged today" reminders. |

**"This week"** means the last 7 days: today and the 6 days before it.

### Bonus features
- **Focus timer** (Focus & exams page): pick a subject and 25/45/60 or custom minutes. The countdown survives a page refresh, shows in the tab title and plays a soft chime when done. When it finishes (or you stop early) it opens a short form so you can save the session straight to your history.
- **Exam countdown**: add exam dates (past dates rejected). Shows days left on the dashboard and the Focus page, and adds a dated alert when an exam is 7 days away or less.
- **Study streak and revision reminders**: consecutive study days, plus reminders for subjects untouched for 3+ days.
- **Study coach notes**: rule-based suggestions built only from the student's own logs, e.g. subject balance this week, time spent on the next exam's subject, confidence trend, average session length and strongest study day. (No external AI service or API key is used.)
- **Opening animation**: a 4-second illustrated study desk (inline SVG + CSS) that ends on the StudySprint logo. Plays once per browser session, click, tap or any key skips it, and it respects reduced-motion settings.
- Daily minutes needed to reach the weekly goal
- "Load sample data" button with fictional sessions and exams for demos
- Works on laptop and small phone screens; keyboard and screen-reader friendly

## Screenshots
_Add screenshots of the Dashboard, Log, History and Focus & exams pages (desktop and phone)._

## Run it
No build step, no login, no server code. Open `index.html` in a browser, or host the folder on any static host (GitHub Pages, Netlify, Vercel).

```
index.html        Dashboard
log.html          Add / edit a session
history.html      Saved history, filters, edit and delete
tools.html        Focus timer and exam countdown
css/styles.css    Shared styles (responsive)
css/intro.css     Opening animation styles
js/store.js       Data layer: localStorage, validation, calculations, alerts
js/dashboard.js   Dashboard page
js/log.js         Log / edit page
js/history.js     History page
js/tools.js       Focus timer and exam countdown
js/intro.js       Opening animation (dashboard, once per session)
assets/           Logo wordmark, emblem, favicon and touch icon
```

## Tech and tools used
- HTML, CSS and vanilla JavaScript — no frameworks or libraries
- Browser `localStorage` for saving data
- Google Fonts (Fraunces and Karla)
- Web Audio API for the timer chime
- Lovable (AI assistant / app builder) — used to generate the application code
- Node.js — used for JavaScript syntax checks and data-layer tests during final QA
- _Add any other tools actually used for editing, hosting, screen recording and AI-assisted review before submission._

## Data and privacy
All data stays in the user's own browser. The sample data is fictional. No accounts, passwords or API keys are used.

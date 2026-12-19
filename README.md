# StudySprint — Smart Study Planner

**Turn study sessions into meaningful insights.**

StudySprint is a responsive, browser-based study planner built for the **IAIB 2026 challenge**. Designed with the feel of a warm study journal, it helps students understand where their study time goes, identify subjects that need attention, and stay on track with their weekly goals.

**Live Application:** https://saisaurav.github.io/StudySprint/

**Video Demonstration:** https://drive.google.com/file/d/110kUfsnav8UZn1PSJnNCTXddRtO7ASUw/view?usp=drive_link

---

## Overview

Students often spend hours studying without knowing whether they are making meaningful progress, distributing their time effectively, or giving enough attention to weaker subjects.

StudySprint addresses this by turning everyday study sessions into useful insights. Students can log their sessions, track their confidence, monitor weekly goals, identify neglected subjects and organise upcoming examinations.

The application is designed for individual students and works directly in the browser without requiring an account.

---

## Features

### 1. Study Dashboard

- Track total study hours over the last 7 days.
- Visualise study time across different subjects.
- View daily study trends through charts.
- Identify the weakest subject based on recorded confidence ratings.
- Monitor progress towards a personalised weekly study goal.
- View upcoming examination countdowns.

### 2. Study Session Logging

- Record the subject, topic, date, duration and confidence level.
- Automatically update dashboard statistics after saving.
- Validate entries to prevent blank fields, invalid dates and durations.
- Reject zero or negative durations, non-whole minutes, sessions exceeding 24 hours, future dates and confidence ratings outside 1–5.
- Display field-specific validation messages.

### 3. Study History

- View all saved sessions in chronological order, newest first.
- Edit existing entries or delete them with confirmation.
- Search by subject or topic.
- Filter by subject and date range.
- Use quick filters for This Week, Last 30 Days and All Time.
- View the number of matching sessions and their combined study time.
- Automatically recalculate dashboard statistics after changes.

### 4. Smart Alerts

- Receive reminders about subjects that have not been studied recently.
- Get notified about remaining weekly study targets.
- Identify subjects with low recorded confidence.
- Receive reminders when no study session has been logged that day.
- Automatically update alerts as study data changes.

### 5. Focus Timer

- Choose from preset durations of 25, 45 or 60 minutes.
- Set a custom timer duration.
- Pause or stop a focus session.
- Save completed or stopped sessions directly to study history.
- Retain countdown state across page refreshes.
- Display the countdown in the browser tab title.
- Receive a soft audio notification when the timer finishes.

### 6. Exam Countdown

- Schedule upcoming examinations by subject and date.
- View countdowns to upcoming examinations.
- Receive alerts when an examination is seven days away or less.
- Highlight approaching examination dates.
- Reject past examination dates.

---

## Additional Features

- **Study Streaks:** Track consecutive days of studying.
- **Revision Reminders:** Identify subjects that have not been studied for three or more days.
- **Study Coach:** Rule-based suggestions generated from the student's own study history, including subject balance, confidence trends, session length, strongest study day and examination preparation.
- **Daily Goal Guidance:** Calculate the daily study time needed to reach the weekly target.
- **Sample Data:** Load fictional study sessions and examinations for demonstrations.
- **Interactive Homepage:** A hand-drawn landing page with a clickable study desk (lamp, notebook, sticky note), feature tabs, a weekly-goal picker that saves to the dashboard, and a page-turn transition into the app.
- **Opening Animation:** An illustrated study desk introduction with reduced-motion support. Plays once per browser session and can be skipped.
- **Responsive Design:** Adapted for desktop and mobile screens.
- **Accessibility:** Keyboard and screen-reader-friendly interactions.

The Study Coach uses locally calculated rules and does not depend on an external AI service or API key.

---

## Screenshots

### Dashboard

<table>
<tr>
<th width="75%">Desktop</th>
<th width="25%">Mobile</th>
</tr>
<tr>
<td width="75%"><img src="./screenshots/dashboard-desktop.png" width="100%" alt="StudySprint dashboard on desktop"></td>
<td width="25%" align="center"><img src="./screenshots/dashboard-mobile.png" width="150" alt="StudySprint dashboard on mobile"></td>
</tr>
</table>

### Study Session Logging

<table>
<tr>
<th width="75%">Desktop</th>
<th width="25%">Mobile</th>
</tr>
<tr>
<td width="75%"><img src="./screenshots/logging-desktop.png" width="100%" alt="StudySprint session logging on desktop"></td>
<td width="25%" align="center"><img src="./screenshots/logging-mobile.png" width="150" alt="StudySprint session logging on mobile"></td>
</tr>
</table>

### Study History

<table>
<tr>
<th width="75%">Desktop</th>
<th width="25%">Mobile</th>
</tr>
<tr>
<td width="75%"><img src="./screenshots/history-desktop.png" width="100%" alt="StudySprint history on desktop"></td>
<td width="25%" align="center"><img src="./screenshots/history-mobile.png" width="150" alt="StudySprint history on mobile"></td>
</tr>
</table>

### Focus Timer and Examinations

<table>
<tr>
<th width="75%">Desktop</th>
<th width="25%">Mobile</th>
</tr>
<tr>
<td width="75%"><img src="./screenshots/focus-desktop.png" width="100%" alt="StudySprint focus timer and examinations on desktop"></td>
<td width="25%" align="center"><img src="./screenshots/focus-mobile.png" width="150" alt="StudySprint focus timer and examinations on mobile"></td>
</tr>
</table>

---

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| Vanilla JavaScript | Application logic and interactivity |
| Browser LocalStorage | Persistent client-side data |
| Google Fonts | Fraunces and Karla typography |
| Web Audio API | Focus timer notification sound |
| Inline SVG | Logo and opening animation graphics |

StudySprint is a static web application. It does not require a frontend framework, backend server, external AI API or user authentication.

---

## Data Storage and Privacy

StudySprint uses browser `localStorage` to save study sessions, goals, examinations and other application data.

- Data persists after refreshing or reopening the application in the same browser.
- No account or login is required.
- No external database is used.
- Sample data is fictional.
- Data is stored locally in the user's browser.

Since data is browser-specific, it is not automatically synchronised between different devices or browsers. Clearing browser storage may erase saved application data.

---

## Running Locally

StudySprint is a static web application and requires no build process or dependency installation.

1. Clone the repository:

   ```bash
   git clone https://github.com/saisaurav/StudySprint.git
   ```

2. Navigate into the project directory:

   ```bash
   cd StudySprint
   ```

3. Open `index.html` in your browser. It opens the homepage, which leads into the dashboard (`dashboard.html`).

Alternatively, host the project folder using GitHub Pages or another static hosting provider.

---

## Project Structure

```text
StudySprint/
│
├── index.html        (homepage)
├── dashboard.html
├── log.html
├── history.html
├── tools.html
│
├── css/
│   ├── styles.css
│   ├── home.css
│   └── intro.css
│
├── js/
│   ├── store.js
│   ├── dashboard.js
│   ├── log.js
│   ├── history.js
│   ├── tools.js
│   ├── home.js
│   └── intro.js
│
├── assets/
│   ├── logo and emblem
│   ├── favicon
│   └── touch icon
│
└── screenshots/
    ├── dashboard-desktop.png
    ├── dashboard-mobile.png
    ├── logging-desktop.png
    ├── logging-mobile.png
    ├── history-desktop.png
    ├── history-mobile.png
    ├── focus-desktop.png
    └── focus-mobile.png
```

---

## Testing and Quality Assurance

- JavaScript syntax checks across application scripts.
- Data-layer tests covering storage and calculations.
- Validation checks for study-session entries.
- Local asset and page-reference checks.
- Responsive layouts for desktop and mobile screens.

---

## Tools and Credits

- **HTML, CSS and JavaScript:** Core application development.
- **Lovable:** AI-assisted application development and code generation.
- **Node.js:** JavaScript syntax checks and data-layer testing.
- **Google Fonts:** Typography.
- **Git and GitHub:** Version control and source-code hosting.
- **GitHub Pages:** Application deployment.

---

## Project Information

**Project:** StudySprint — Smart Study Planner

**Challenge:** IAIB 2026

**Repository:** https://github.com/saisaurav/StudySprint

**Live Application:** https://saisaurav.github.io/StudySprint/

**Video Demonstration:** https://drive.google.com/file/d/110kUfsnav8UZn1PSJnNCTXddRtO7ASUw/view?usp=drive_link

---

**Study smarter, not just longer.**

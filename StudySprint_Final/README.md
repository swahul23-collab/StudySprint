# StudySprint — Smart Study Planner

**IAIB 2026 Screening Round project**

StudySprint is a browser-based study planner that helps students record study sessions, review subject-wise progress, monitor confidence, and stay aware of weekly study goals.

## Features

- **Log study sessions:** record the date, subject, minutes studied, and confidence rating (1–5).
- **Input validation:** checks required fields, positive whole-number study minutes, valid dates, and confidence ratings.
- **Study history:** view sessions newest first; search and filter by subject and date range; edit or delete saved sessions.
- **Dashboard:** review study time from the rolling last seven days, weekly goal progress, remaining time, subject statistics, weakest subject, total sessions, average confidence, and study streak.
- **Goals and settings:** set a weekly target, configure subject inactivity alerts, manage custom subjects, and optionally add an exam countdown.
- **Smart alerts:** receive reminders about subjects that have not been studied recently and the remaining time needed to reach the weekly goal.
- **Local persistence:** entries and settings are stored in the browser using LocalStorage. No account or server-side database is required.

**Weekly calculation:** “Last 7 days” means today and the six preceding calendar days (a rolling seven-day window).

## Screenshots

### Dashboard
![StudySprint dashboard](screenshots/dashboard.png)

### Add a study session
![Add a study session](screenshots/add-session.png)

### Study history
![Study history](screenshots/history.png)

### Goals and settings
![Goals and settings](screenshots/goals-settings.png)

### Mobile dashboard
![StudySprint mobile dashboard](screenshots/mobile-dashboard.png)

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS v4
- shadcn/ui and Radix UI
- Recharts
- LocalStorage for browser-side persistence
- Vitest and Testing Library for tests

## Run locally

You need Node.js installed.

```bash
npm install
npm run dev
```

Open the local URL printed in the terminal. To run the tests and production build:

```bash
npm test
npm run build
```

## Project structure

```text
src/
  components/       Application shell, session form, and UI components
  lib/              Study data, calculations, validation, and unit tests
  routes/           Dashboard, add-session, history, and settings pages
screenshots/        Application screenshots
public/             Static public assets
```

## AI tools and development assistance

- **Lovable:** used for initial application generation and interface scaffolding.
- **ChatGPT:** used for code review, debugging assistance, targeted code improvements, and project documentation.

## Data and privacy

Study sessions and settings are saved in the browser's LocalStorage on the device and browser where they are entered. They are not automatically synchronised between different devices or browsers. Clearing browser site data can remove locally saved records. This version does not include user accounts or a server-side database.

## Deployment

The source code is intended to be published in the project's public GitHub repository. The live-hosting workflow and public website URL should be added here after the production build and deployment have been tested successfully.

## Project status

The application has been run locally. The full production build and automated test suite should be run and verified before the final submission. Add the final live website URL and project demonstration video URL here once available.

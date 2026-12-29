# ToDoApp

A task manager that runs entirely in your browser, under a sky that follows the time of day. No account, no server: your tasks stay on your device.

## Screenshots

### Desktop

![Desktop view: sidebar, today's tasks under the day arc, calendar and agenda](docs/screenshots/desktop.png)

### Mobile

<img src="docs/screenshots/mobile.png" alt="Mobile view: today's tasks in the evening sky" width="320" />

## Features

**Tasks**
- Quick add in one line: `Write report tomorrow 15:00 #work @urgent !1`
- Priority, date and time, notes, projects, tags and subtasks
- Inbox, Today, Upcoming, Completed, per-day and search views
- Drag to reorder, and undo after completing or deleting

**Interface**
- A live WebGL sky that moves through dawn, day, sunset and night
- A day arc showing the current time and today's timed tasks
- Glass panels, with a calendar, agenda and weekly chart on wide screens
- Keyboard shortcuts (`?`) and a command palette (`Cmd/Ctrl + K`)
- Swipe to complete or postpone on touch screens
- Light and dark themes, English and Turkish

**Offline and data**
- Works offline and can be installed as an app
- Back up to a JSON file and restore from it

## Quick add syntax

| Type | Example | Meaning |
| --- | --- | --- |
| Date | `today`, `tomorrow`, `friday`, `next week`, `15.01` | Due date (numbers are day.month) |
| Time | `15:00` | Due time |
| `#name` | `#work` | Project, created if it does not exist |
| `@name` | `@home` | Tag |
| `!1` to `!4` | `!1` | Priority, from urgent to normal |

Turkish words such as `bugün`, `yarın` and `cuma` work too.

## Your data

Tasks are stored in IndexedDB in one browser on one device. They are not synced, and clearing browser data deletes them. Use **Settings → Download backup** to keep a copy.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, Dexie (IndexedDB), Radix UI, dnd-kit, Motion, and a hand-written WebGL2 shader for the sky. Tested with Vitest, Playwright and axe.

## Development

Requires Node 24 or newer and pnpm.

```bash
pnpm install
pnpm dev        # development server
pnpm build      # type check and build into dist/
pnpm lint
pnpm test       # unit tests
pnpm exec playwright install chromium   # once
pnpm test:e2e   # browser tests
```

## Deployment

Deploy to Vercel as a static site. No environment variables are needed; routing and security headers are in `vercel.json`.

The original plan and technical decisions are in [plan.md](plan.md) (in Turkish).

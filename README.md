# PaperTrail

An order tracker for a team that helps people get official documents.

**Status:** Phase 1 of 4 is done: project setup, database, sample data, business rules and tests. The order list, order actions and customer page are not built yet.

## Run it

You need Node.js 22 or newer, and Docker.

```
npm run setup
npm test
npm run dev
```

Then open http://localhost:5173. `npm run setup` installs packages, starts the databases and loads the sample orders. Running it again resets the orders.

### Without Docker

Keep `npm run db:local` running in one terminal. It starts PostgreSQL on port 5432 and keeps its data in `.papertrail` in your home folder. In a second terminal:

```
npm run setup:local
npm test
npm run dev
```

On a new clone, run `npm install` once before `npm run db:local`.

## Where things are

| Folder | What it holds |
| --- | --- |
| `server/src/rules` | Business rules: working days, due dates, late and at risk, stage moves |
| `server/src/services` | Work that uses the database |
| `server/src/routes` | API addresses |
| `server/src/config.ts` | Settings, including "today" |
| `server/prisma` | Database schema, migration, sample data and seed script |
| `server/tests` | Tests |
| `client/src` | React app. It only shows results and calls the API |

Choices made where the brief was unclear are in [DECISIONS.md](DECISIONS.md).

## To write before submitting

- [ ] Part 2 explanation (up to 200 words)
- [ ] The tool that was new to me, how I learned it, and one thing that confused me
- [ ] How I used AI: what it did, what I checked, and one thing it got wrong or I changed
- [ ] What is unfinished, what I would do next, and time spent

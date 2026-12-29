# PaperTrail

An order tracker for a team that helps people get official documents.

**Status:** Phases 1 to 3 of 4 are done: the business rules, the API, the operations pages, the customer status page and customer notifications. The Part 2 feature is not built yet.

## Run it

You need Node.js 22 or newer, and Docker.

```
npm run setup
npm test
npm run dev
```

Then open http://localhost:5173 for the operations team, or http://localhost:5173/track for customers. Simulated notifications appear in the terminal, marked `worker`. `npm run setup` installs packages, starts the databases and loads the sample orders. Running it again resets the orders.

After pulling changes to the database schema, run `npm run db:migrate -w server`. It keeps your orders.

### Without Docker (Windows)

Redis for Windows is called Memurai. Unpack it once, with no installer or admin rights. Downloading it accepts its licence, which is for development only.

```
winget download --id Memurai.MemuraiDeveloper --exact --download-directory "$HOME\.papertrail\download"
```

```
msiexec /a (Get-Item "$HOME\.papertrail\download\*.msi").FullName /qn TARGETDIR="$HOME\.papertrail\memurai"
```

Run `npm install` once. Then keep each of these open in its own terminal:

```
npm run db:local
```

```
npm run redis:local
```

In a third terminal:

```
npm run setup:local
npm test
npm run dev
```

Both keep their files in `.papertrail` in your home folder.

## Where things are

| Folder | What it holds |
| --- | --- |
| `server/src/rules` | Business rules: working days, due dates, late and at risk, stage moves |
| `server/src/services` | Work that uses the database |
| `server/src/notifications` | The outbox relay, the BullMQ queue and the worker |
| `server/src/routes` | API addresses |
| `server/src/config.ts` | Settings, including "today" |
| `server/prisma` | Database schema, migration, sample data and seed script |
| `server/tests` | Tests |
| `client/src` | React app. It only shows results and calls the API |

## API

| Request | What it does |
| --- | --- |
| `GET /api/orders?stage=&urgency=&search=` | Lists orders. `urgency` is `LATE` or `AT_RISK` |
| `GET /api/orders/:reference` | One order, its allowed actions and its history |
| `POST /api/orders/:reference/advance` | Moves it to the next stage. Body: `actor`, `version` |
| `POST /api/orders/:reference/hold` | Puts it on hold. Body: `actor`, `version`, `reason` |
| `POST /api/orders/:reference/resume` | Takes it off hold. Body: `actor`, `version` |
| `POST /api/track` | What a customer sees. Body: `reference`, `email` |

Choices made where the brief was unclear are in [DECISIONS.md](DECISIONS.md).

## To write before submitting

- [ ] Part 2 explanation (up to 200 words)
- [ ] The tool that was new to me, how I learned it, and one thing that confused me
- [ ] How I used AI: what it did, what I checked, and one thing it got wrong or I changed
- [ ] What is unfinished, what I would do next, and time spent

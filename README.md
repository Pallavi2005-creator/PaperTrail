# PaperTrail

An order tracker for a team that helps people get official documents. The operations team sees which orders are late and what to work on today. Customers can check where their order is.

Built with React, Express, Prisma, PostgreSQL, BullMQ and Redis, all in TypeScript.

## Run it

You only need Docker, with ports 5173, 5432 and 6379 free.

```
docker compose up --build -d
docker compose run --rm tests
```

The first command starts everything, creates the tables and loads the sample orders. The second runs all the tests, in a separate database.

To sign in, press **Use the demo account** on the sign-in page. Customers do not need an account.

| Page | Address |
| --- | --- |
| Orders | http://localhost:5173 |
| Today's 10 (Part 2) | http://localhost:5173/today |
| Customer notifications | http://localhost:5173/notifications |
| Customer status page | http://localhost:5173/track (try `PT-1006` and `tom.becker@example.com`) |

- No real emails are sent. To see failed messages and retries, turn off the simulated email service on the Notifications page.
- Go back to the sample orders: `docker compose exec api npx tsx prisma/seed.ts`
- Google sign-in is optional and off at first: [docs/GOOGLE_SIGN_IN.md](docs/GOOGLE_SIGN_IN.md)
- Stop: `docker compose down`. Your changes are kept. Add `-v` to delete them.

Today is fixed at 11 January 2027, in one place: [`server/src/config.ts`](server/src/config.ts).

To work on the code without rebuilding containers, or without Docker, see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Choices where the rules or data were unclear

The ones that matter most. All of them, with reasons, are in [DECISIONS.md](DECISIONS.md).

- **A hold does not pause the target.** Otherwise a hold would hide a late order. PT-1009 is on hold and late.
- **Due today is at risk, not late.** An order is late from the next day.
- **An order received at a weekend** has Monday as day 1 (PT-1006).
- **PT-1007 and PT-1008 look like the same order.** Both are kept and flagged, because a person should decide.
- **PT-1009 is on hold with no reason.** It is shown as missing, not invented. New holds must have a reason.
- **PT-1003's email had capitals and a space.** Emails are cleaned when loaded and when a customer types one.
- **The needed-by date never changes the due date.** The team sees a warning when it is earlier, and it counts in Today's 10.
- **Customers never see** the hold reason, staff names, history, or the late, at-risk and duplicate flags. A wrong reference and a wrong email give the same error.
- **The team signs in, although the brief says a typed name is enough.** The history then shows who really made each change, because nobody can type another name.
- **Two people cannot overwrite each other.** A change made from an out-of-date page, or by a double click, is refused.

## Part 2: which 10 orders?

<!-- part2:start -->
**How it picks.** Each open order gets a score: how urgent it is, plus whether the team can act on it today. Urgency uses the due date or the customer's needed-by date, whichever is earlier, and late orders get the most points. An order ready to deliver gets 20 extra points, one the team can move gets 15, and one that only needs chasing gets none. Orders waiting on someone else are left out until a deadline is near or a hold has lasted three days. After she chases one, it leaves the list for two working days. Every pick shows its reason and points. I chose fixed rules so she can question the list.

**Where it picks badly.** It does not know how long work takes. A five-minute check and a three-hour problem can score the same, so she could finish two slow orders while five quick ones become late.

**What I would ask her first.**
- Which orders did you pick yesterday, and why?
- Which orders are quick, and which take hours?
- Is it worse to miss our target or the customer's date?
- How often do you chase the outside office?
<!-- part2:end -->

The points are in one file: [`server/src/rules/priority.ts`](server/src/rules/priority.ts).

## The tool that was new to me: BullMQ

It sends the customer notifications in the background. The code is in [`server/src/notifications`](server/src/notifications).

- **How I learned it:** _TODO: write this yourself._
- **One thing that confused me:** _TODO: write this yourself._

## How I used AI

I used Claude Code. I split the work into four phases and wrote a prompt for each. It wrote most of the code, tests and documents, and explained them to me. I approved the Part 2 scoring before it was built.

- **What I checked:** _TODO: write what you really checked._
- **One thing it got wrong, or that I changed:** _TODO: write a real example._

## What is unfinished, and what I would do next

- **Accounts are basic.** There is no page to add people or reset a password, and everyone on the team can do everything. The demo account must be turned off (`DEMO_LOGIN`) before using real orders.
- **No real emails are sent.** Sending is simulated. A real email service is the next step. If the worker crashes just after sending, one message could be sent twice.
- **Nobody is alerted when a notification fails.** The team has to open the order or the Notifications page to see it.
- **Today's 10 ignores how long work takes**, the bad case above. I would ask her before guessing times.
- **The pages have no automated tests.** They were checked by hand. The server's rules and API do have tests.
- **A late customer is not told their order is late.** They only stop seeing a target date. I would ask the operations lead what to say.

**Time spent:** _TODO: your real hours._

## How the code is organised

| Folder | What it holds |
| --- | --- |
| `server/src/rules` | Business rules as plain functions, with no database or web code |
| `server/src/auth` | Passwords, sessions, Google sign-in and the demo accounts |
| `server/src/services` | Work that uses the database |
| `server/src/routes` | API addresses and input checks |
| `server/src/notifications` | The outbox, the BullMQ queue and the worker |
| `server/prisma` | Database schema, migrations and sample data |
| `server/tests` | Tests |
| `client/src` | The React pages. They show what the API returns and hold no rules |

| Request | What it does |
| --- | --- |
| `GET /api/orders?stage=&urgency=&search=` | Lists orders. `urgency` is `LATE` or `AT_RISK` |
| `GET /api/orders/:reference` | One order, its allowed actions and its history |
| `POST /api/orders/:reference/advance` | Moves it to the next stage. Body: `version` |
| `POST /api/orders/:reference/hold` | Puts it on hold. Body: `version`, `reason` |
| `POST /api/orders/:reference/resume` | Takes it off hold. Body: `version` |
| `POST /api/orders/:reference/chase` | Records that the team asked for an update. Body: `version`, `note` |
| `GET /api/today` | Today's 10, with scores and reasons |
| `GET /api/notifications?reference=` | The newest 50 customer messages and their status |
| `POST /api/notifications/:id/send-again` | Sends a failed message again |
| `POST /api/notifications/simulated-outage` | Makes sending fail on purpose, for a demo. Body: `down` |
| `POST /api/track` | What a customer sees. Body: `reference`, `email` |
| `POST /api/auth/sign-in`, `/google`, `/sign-out` | Starts or ends a session, which is kept in a cookie |
| `GET /api/auth/me`, `/options` | Who is signed in, and what the sign-in page offers |

Only `/api/track`, `/api/auth` and `/api/health` work without signing in.

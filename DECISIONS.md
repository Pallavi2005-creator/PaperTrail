# Decisions

What I chose where the brief or the data was unclear, and why.

## Dates

1. **"Today" is 2027-01-11**, set in `server/src/config.ts`. A `TODAY` value in `server/.env` overrides it for trying other dates.
2. **Dates are plain `YYYY-MM-DD` values with no time**, so a due date cannot shift by a day because of time zones.
3. **Weekend receipts:** day 1 is the first working day after receipt. Friday, Saturday and Sunday orders therefore all have Monday as day 1.
4. **Due today is at risk, not late.** An order is late from the day after its due date.
5. **An order is either late or at risk, never both.** A delivered order is neither, even if it was delivered after its due date (PT-1005 was).

## Holds

6. **A hold does not pause the target.** The brief does not say it does, and pausing would hide old orders. So PT-1009 is late while on hold.
7. **`stageSince` changes on every move**, including on to and off hold. After a hold it shows the day the order came back, not the day it first reached that stage.
8. **An order must come off hold before it can move on**, and an order already on hold cannot be held again. A second hold would lose the stage it should return to.

## Sample data

9. **PT-1003:** the email had capitals and a trailing space. Emails are trimmed and lowercased, and the database refuses any that are not.
10. **PT-1007 and PT-1008:** same email, service and received date, so both are flagged as possible duplicates. Both are kept, because one person can genuinely order twice and a person should decide.
11. **PT-1009:** on hold with no reason. It is loaded with the reason empty and shown as missing. The database allows this for old data, but every new hold needs a reason.
12. **`neededBy` does not change the due date.** Late and at risk use only the service target. Some orders are needed before they are due (PT-1011: needed 14 January, due 22 January), which matters for Part 2.
   The pages show a warning when `neededBy` is earlier than the due date and the order is not delivered.
13. **Loaded orders start with no history.** The brief asks for changes made in the app, and we do not know who made the earlier ones.
14. **Loading the sample data replaces everything in the database**, so it always gives the same starting point.

## Technical

15. **Rules are plain functions** in `server/src/rules`. They know nothing about Express or the database, so they are quick to test.
16. **The database also checks the important rules**, for example that an order on hold always records the stage it left. Prisma's schema cannot express these, so they are SQL at the end of the first migration.
17. **History stores two dates:** `changedOn` is the app's "today", and `createdAt` is the real clock time.
18. **Prisma is version 7, not 8.** When this was set up, the latest PostgreSQL adapter was still version 7.
19. **Redis is used for three things only:** the notification queue, the limits on lookups and sign-ins, and the switch in item 52. Orders never depend on it.

## Changing orders (Phase 2)

20. **Every order has a version number** that goes up with each change. A request must send the version the person was looking at. If the order has changed since, the server answers 409 and changes nothing. This covers out-of-date pages and double clicks.
21. **The order and its history are saved in one transaction**, so there is never a change without a record of who made it.
22. **Wrong moves get different answers:** 400 for a bad request, 404 for an unknown order, 409 for an out-of-date page and 422 for a broken stage rule. Each has a short `code` and a message people can read.
23. **The server tells the page which actions are allowed**, so the page does not repeat the stage rules.
24. **The name in the history comes from the signed-in account**, not from the request. It was a typed name at first, which the brief allows (see item 54).
25. **There is no undo.** The brief only allows forward moves, so each move asks for confirmation first.
26. **Late and at risk are worked out each time, not stored**, so they can never be out of date. The list is therefore filtered in the server's code and not in SQL, which is fine for hundreds of orders.
27. **The list shows the earliest due date first**, with delivered orders last. This is only a sensible default, not the answer to Part 2.

## Customer page (Phase 3)

28. **Customers see only** the service, their reference, the present step in plain words, the date it last changed and, when we can still keep it, a target date. They never see hold reasons, staff names, history, or late, at-risk and duplicate flags. The server picks each field by hand, so new internal fields cannot leak.
29. **A paused order is shown as paused, without the reason**, because the reason is an internal note.
30. **No target date is shown once it has passed or while the order is paused.** We do not say that an order is late. I would ask the operations lead whether customers should be told.
31. **A wrong reference and a wrong email give the same error**, so nobody can use the page to find out which orders exist.
32. **Lookups are limited to 10 a minute for each IP address.** People sharing one connection share the limit. If Redis is down, lookups are allowed without a limit, because customers seeing their order matters more during a short outage.

## Notifications (Phase 3)

33. **Every stage change sends a notification, including on and off hold.** Sending is simulated by writing to the worker's log.
34. **The notification is saved in the `outbox` table in the same transaction as the change.** The API never talks to the queue. A separate worker process looks for pending rows every 2 seconds, so a message can be about 2 seconds late.
35. **PostgreSQL holds the truth, not Redis.** If Redis loses its data, the rows are still pending and are queued again.
36. **A failed message is tried 5 times** over about 15 seconds, then marked `FAILED` with its error. The team can then send it again (item 50).
37. **Duplicates are blocked in three places:** one outbox row per change, one job per row, and a row lock while sending. One gap is left: if the worker crashes after sending but before saving, the message is sent again. A real email service would use the `idempotencyKey` to ignore the repeat.
38. **Messages are sent one at a time, in order.** If one fails and waits to be tried again, a later one can overtake it.
39. **Before going online:** turn off `DEMO_LOGIN`, use HTTPS, and check that Express's `trust proxy` must match the hosting, or all customers would share one lookup limit.

## Today's 10 and Docker (Phase 4)

40. **Today's 10 uses fixed rules and no AI**, so the same orders always give the same list and every pick can be explained.
41. **The score is urgency plus action.** Late orders get 50 points plus 5 for each working day late, up to 25 extra, so one very old order does not hide the rest. The points are my judgement. They are in one place, `server/src/rules/priority.ts`.
42. **The deadline is the earlier of the due date and the needed-by date.** This is what puts PT-1011 on the list: it is due on 22 January but needed on 14 January.
43. **Some orders are left out because there is nothing useful to do.** Submitted orders appear only when the deadline is within 2 working days or has passed. Orders on hold appear for the same reason, or when the hold has no reason recorded, or after 3 working days.
44. **Possible duplicates each take a place**, with a note to check that first. Combining them would assume they are the same order.
45. **Docker loads the sample orders only when there are none**, so starting the app again does not undo the team's changes.
46. **In Docker, only nginx can reach the API**, and it replaces the address header a visitor sends. So nobody can fake their address to get around the lookup limit.
47. **"I chased this" hides an order from Today's 10 for 2 working days**, even when it is late, because there is nothing new to do until the other side answers. It still shows as late on the Orders page. Two days is my guess and is one number in `priority.ts`.
48. **Only submitted orders and orders on hold can be chased**, because only those wait on someone else. A chase needs a name and a note, and is saved in the history. It does not change the stage, and the customer is not told.
49. **Moving an order to a new stage forgets the last chase**, because it was about the old stage. The history keeps it.

## Notifications in the app

50. **Only an order's newest message can be sent again, and only if it failed.** An older one would tell the customer something that is no longer true. "Send again" makes the saved row pending, so it takes the same path as a new message.
51. **The page builds each message from the change, and does not store its text.** If the wording in `customerWording.ts` changes, old messages are shown with the new words.
52. **The simulated email service can be turned off on the Notifications page**, because simulated sending would never fail by itself. It turns on again after 10 minutes. This is for demonstrations and should be removed when a real email service is added.
53. **The pages ask for news every second while a message is waiting**, and every 5 seconds otherwise. That is simple and enough for a small team.

## Signing in

54. **The team signs in, although the brief does not ask for it**, so the history can be trusted. Customers have no account: they still use their reference and email.
55. **Sessions are in PostgreSQL, not Redis**, so the team can work when Redis is down. A session lasts 12 hours. The browser holds a random token in a cookie that scripts cannot read, and the database holds only its hash.
56. **Passwords are stored as scrypt hashes**, using Node's own `crypto`. A wrong email and a wrong password give the same answer. Each address gets 10 tries a minute, but not while Redis is down.
57. **A demo account is shown on the sign-in page** when `DEMO_LOGIN` is on, so anyone reviewing the app can get in. Turning it off removes the demo accounts at the next start of `setup` or the seed.
58. **Google proves who someone is, but a list decides who may come in.** Without `GOOGLE_STAFF_EMAILS`, anyone with a Google account could see the orders. Removing an email stops new sign-ins, and an open session ends within 12 hours.

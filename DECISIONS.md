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
19. **Redis is in Docker Compose but not used yet.** BullMQ will be added with the first feature that needs it.

## Changing orders (Phase 2)

20. **Every order has a version number** that goes up with each change. A request must send the version the person was looking at. If the order has changed since, the server answers 409 and changes nothing. This covers out-of-date pages and double clicks.
21. **The order and its history are saved in one transaction**, so there is never a change without a record of who made it.
22. **Wrong moves get different answers:** 400 for a bad request, 404 for an unknown order, 409 for an out-of-date page and 422 for a broken stage rule. Each has a short `code` and a message people can read.
23. **The server tells the page which actions are allowed**, so the page does not repeat the stage rules.
24. **The name is typed, not checked.** The brief says no login is needed, so anyone can type any name. The browser remembers it.
25. **There is no undo.** The brief only allows forward moves, so each move asks for confirmation first.
26. **Late and at risk are worked out each time, not stored**, so they can never be out of date. The list is therefore filtered in the server's code and not in SQL, which is fine for hundreds of orders.
27. **The list shows the earliest due date first**, with delivered orders last. This is only a sensible default, not the answer to Part 2.

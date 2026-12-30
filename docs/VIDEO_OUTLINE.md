# Video outline (4 minutes)

Notes for the recording. Say it in your own words.

**Before you record:** go back to the sample orders, check that the simulated email service is on, and close anything private.

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:20 | Sign in with the demo account, then the Orders page | Who you are. The team notices late orders too late, and customers keep asking where their order is. |
| 0:20–0:50 | Click **Late**, then **At risk**. Point at PT-1009 and PT-1007 | Late and at risk are worked out in working days. Two messy cases: a hold with no reason, and a possible duplicate. |
| 0:50–1:30 | Open PT-1006 and put it on hold with a reason. Scroll to **Customer notifications** and watch **Waiting** become **Sent** | Every change records when, and who from their account. The customer gets a message, but not the reason. A background worker sends it, using BullMQ. |
| 1:30–1:55 | Customer page: a wrong email, then the right one for PT-1006 | What a customer sees, and what you chose to hide. A wrong email and a wrong reference give the same answer. |
| 1:55–2:40 | Today's 10 | Part 2: urgency plus whether the team can act today. Read out one reason. Click **I chased this** on PT-1001 and show it leave the list. Then the bad case: it does not know how long each order takes. |
| 2:40–3:35 | Code: `changeOrder.ts`, from `updateMany` to `outbox` | The code you are proudest of. The version check stops a double click. The order, its history and the message are saved together, so nothing is lost if Redis is down. |
| 3:35–4:00 | README, unfinished section | BullMQ was new to you: one thing you learned. What is missing, such as real emails, and what you would do next. |

**If you have 30 seconds left, show a failure:**

1. On the Notifications page, turn off the simulated email service.
2. Move an order. Its message counts its attempts, then says **Failed** after about 15 seconds. Talk over the wait: each retry waits longer than the one before.
3. Turn the service on again and click **Send again**.

Pick different code if you are prouder of something else. You may be asked to explain and change it live.

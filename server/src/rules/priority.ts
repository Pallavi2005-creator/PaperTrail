/**
 * "Which 10 orders should I work on today?"
 *
 * score = urgency points + action points
 *
 * Urgency comes from the real deadline: the due date or the customer's needed-by date, whichever
 * is earlier. Action points ask whether the team can move the order today or only chase someone.
 * Orders with nothing useful to do today are left out. The same orders always give the same list.
 */
import type { Stage } from './stages';
import { countWorkingDays, type IsoDate } from './workingDays';

export const PICK_COUNT = 10;

const POINTS = {
  late: 50,
  perDayLate: 5,
  mostForDaysLate: 25, // So one very old order does not hide everything else.
  dueToday: 40,
  dueIn1Day: 35,
  dueIn2Days: 30,
  dueIn3To5Days: 15,
  dueLater: 5,
};

/** Issued is one step from finished. For Submitted and On hold, the team can only ask others. */
const ACTION_POINTS: Record<Stage, number> = {
  RECEIVED: 15,
  DOCS_CHECKED: 15,
  SUBMITTED: 0,
  ISSUED: 20,
  ON_HOLD: 0,
  DELIVERED: 0,
};

/** Chase an order that is waiting on others only when its deadline is this close, or has passed. */
const CHASE_WITHIN_DAYS = 2;
/** Follow up a hold once it has lasted this many working days. */
const FOLLOW_UP_AFTER_DAYS = 3;
/** After asking for an update, give the other side this many working days to answer. */
const CHASE_AGAIN_AFTER_DAYS = 2;

export interface RankableOrder {
  reference: string;
  stage: Stage;
  receivedOn: IsoDate;
  dueOn: IsoDate;
  neededBy: IsoDate | null;
  stageSince: IsoDate;
  holdReason: string | null;
  chasedOn: IsoDate | null;
  possibleDuplicate: boolean;
}

interface Deadline {
  date: IsoDate;
  /** The customer's own date comes before our due date. */
  isCustomerDate: boolean;
  isPast: boolean;
  /** Working days late if the deadline has passed. Otherwise working days left. */
  days: number;
}

export interface Priority {
  score: number;
  urgencyPoints: number;
  actionPoints: number;
  /** Why it is on the list. */
  reason: string;
  /** What to do about it today. */
  action: string;
}

function getDeadline(order: RankableOrder, today: IsoDate): Deadline {
  const isCustomerDate = order.neededBy !== null && order.neededBy < order.dueOn;
  const date = isCustomerDate && order.neededBy ? order.neededBy : order.dueOn;
  const isPast = date < today;
  return {
    date,
    isCustomerDate,
    isPast,
    days: isPast ? countWorkingDays(date, today) : countWorkingDays(today, date),
  };
}

function getUrgencyPoints({ isPast, days }: Deadline): number {
  if (isPast) return POINTS.late + Math.min(days * POINTS.perDayLate, POINTS.mostForDaysLate);
  if (days === 0) return POINTS.dueToday;
  if (days === 1) return POINTS.dueIn1Day;
  if (days === 2) return POINTS.dueIn2Days;
  if (days <= 5) return POINTS.dueIn3To5Days;
  return POINTS.dueLater;
}

function canDoSomethingToday(order: RankableOrder, deadline: Deadline, today: IsoDate): boolean {
  if (order.chasedOn && countWorkingDays(order.chasedOn, today) < CHASE_AGAIN_AFTER_DAYS) return false;

  const isPressing = deadline.isPast || deadline.days <= CHASE_WITHIN_DAYS;
  switch (order.stage) {
    case 'DELIVERED':
      return false;
    case 'SUBMITTED':
      return isPressing;
    case 'ON_HOLD':
      return (
        isPressing ||
        order.holdReason === null ||
        countWorkingDays(order.stageSince, today) >= FOLLOW_UP_AFTER_DAYS
      );
    default:
      return true;
  }
}

function countDays(days: number): string {
  return days === 1 ? '1 working day' : `${days} working days`;
}

function describeDeadline({ date, isCustomerDate, isPast, days }: Deadline, today: IsoDate): string {
  const start = isCustomerDate ? 'The customer needs it' : 'Due';
  if (isPast) {
    if (isCustomerDate) return `The customer's date passed ${days === 0 ? 'at the weekend' : `${countDays(days)} ago`}`;
    return days === 0 ? 'Late since the weekend began' : `${countDays(days)} late`;
  }
  if (date === today) return `${start} today`;
  // The deadline falls on a weekend, and there is no working day left before it.
  if (days === 0) return `${start} this weekend`;
  return `${start} in ${countDays(days)}`;
}

function describeAction(order: RankableOrder, today: IsoDate): string {
  switch (order.stage) {
    case 'RECEIVED':
      return 'Check the documents.';
    case 'DOCS_CHECKED':
      return 'Submit the application.';
    case 'SUBMITTED':
      return 'Ask the outside office for an update.';
    case 'ISSUED':
      return 'Deliver the document. This is the last step.';
    case 'ON_HOLD':
      return order.holdReason === null
        ? 'Find out why it is on hold. No reason was recorded.'
        : `Follow up the hold, now ${countDays(countWorkingDays(order.stageSince, today))} long (${order.holdReason}).`;
    case 'DELIVERED':
      return '';
  }
}

function describeLastChase({ chasedOn }: RankableOrder, today: IsoDate): string {
  return chasedOn ? ` Last asked ${countDays(countWorkingDays(chasedOn, today))} ago.` : '';
}

/** The best orders to work on today, and those with nothing useful to do. */
export function rankOrders<T extends RankableOrder>(orders: T[], today: IsoDate) {
  const ranked: { order: T; deadline: Deadline; priority: Priority }[] = [];
  const nothingToDo: T[] = [];

  for (const order of orders) {
    if (order.stage === 'DELIVERED') continue;
    const deadline = getDeadline(order, today);
    if (!canDoSomethingToday(order, deadline, today)) {
      nothingToDo.push(order);
      continue;
    }
    const urgencyPoints = getUrgencyPoints(deadline);
    const actionPoints = ACTION_POINTS[order.stage];
    const duplicate = order.possibleDuplicate ? 'Possible duplicate, so check that first. ' : '';
    ranked.push({
      order,
      deadline,
      priority: {
        score: urgencyPoints + actionPoints,
        urgencyPoints,
        actionPoints,
        reason: describeDeadline(deadline, today),
        action: duplicate + describeAction(order, today) + describeLastChase(order, today),
      },
    });
  }

  // Ties: the earlier deadline, then the order received first, then the reference.
  ranked.sort(
    (a, b) =>
      b.priority.score - a.priority.score ||
      a.deadline.date.localeCompare(b.deadline.date) ||
      a.order.receivedOn.localeCompare(b.order.receivedOn) ||
      a.order.reference.localeCompare(b.order.reference),
  );

  return {
    picks: ranked.slice(0, PICK_COUNT).map(({ order, priority }) => ({ order, priority })),
    /** Worth doing, but not in the first 10. */
    nextCount: Math.max(ranked.length - PICK_COUNT, 0),
    nothingToDo,
  };
}

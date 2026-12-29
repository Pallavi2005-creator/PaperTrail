import type { Stage } from './stages';
import { addWorkingDays, type IsoDate } from './workingDays';

export type Service = 'POLICE_CERT' | 'APOSTILLE' | 'FINGERPRINT';
export type Urgency = 'LATE' | 'AT_RISK' | 'ON_TRACK' | 'DELIVERED';

/** Working days allowed for each service. */
export const TARGET_DAYS: Record<Service, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

/** An order is at risk when it is due today or within this many working days. */
export const AT_RISK_DAYS = 2;

export function getDueDate(service: Service, receivedOn: IsoDate): IsoDate {
  return addWorkingDays(receivedOn, TARGET_DAYS[service]);
}

/** Orders on hold are judged like any other: a hold does not move the due date. */
export function getUrgency(stage: Stage, dueOn: IsoDate, today: IsoDate): Urgency {
  if (stage === 'DELIVERED') return 'DELIVERED';
  if (dueOn < today) return 'LATE';
  if (dueOn <= addWorkingDays(today, AT_RISK_DAYS)) return 'AT_RISK';
  return 'ON_TRACK';
}

/** The customer needs the document before we have promised it, so being on time is not enough. */
export function isNeededBeforeDue(stage: Stage, neededBy: IsoDate | null, dueOn: IsoDate): boolean {
  return stage !== 'DELIVERED' && neededBy !== null && neededBy < dueOn;
}

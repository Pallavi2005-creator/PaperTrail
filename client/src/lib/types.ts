/** The shapes the API returns. All dates are 'YYYY-MM-DD' unless noted. */
export type Stage = 'RECEIVED' | 'DOCS_CHECKED' | 'SUBMITTED' | 'ISSUED' | 'DELIVERED' | 'ON_HOLD';
export type Service = 'POLICE_CERT' | 'APOSTILLE' | 'FINGERPRINT';
export type Urgency = 'LATE' | 'AT_RISK' | 'ON_TRACK' | 'DELIVERED';

export interface Order {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  stage: Stage;
  stageSince: string;
  heldFrom: Stage | null;
  holdReason: string | null;
  receivedOn: string;
  dueOn: string;
  neededBy: string | null;
  urgency: Urgency;
  neededBeforeDue: boolean;
  chasedOn: string | null;
  possibleDuplicate: boolean;
  version: number;
}

export interface HistoryEntry {
  id: number;
  type: 'ADVANCED' | 'HELD' | 'RESUMED' | 'CHASED';
  fromStage: Stage;
  toStage: Stage;
  reason: string | null;
  changedBy: string;
  changedOn: string;
  /** Full date and time, in UTC. */
  createdAt: string;
}

/** An order with what can be done to it now. */
export interface ActionableOrder extends Order {
  actions: { advanceTo: Stage | null; canHold: boolean; canResume: boolean; canChase: boolean };
}

export interface OrderDetail extends ActionableOrder {
  history: HistoryEntry[];
}

export interface Pick extends ActionableOrder {
  priority: { score: number; urgencyPoints: number; actionPoints: number; reason: string; action: string };
}

export interface TodaysPicks {
  today: string;
  openCount: number;
  picks: Pick[];
  /** Orders worth doing that did not fit in the 10. */
  nextCount: number;
  /** References of open orders with nothing useful to do today. */
  nothingToDo: string[];
}

/** What a customer sees. The server writes all the words. */
export interface TrackedOrder {
  reference: string;
  service: string;
  headline: string;
  message: string;
  steps: { label: string; state: 'DONE' | 'CURRENT' | 'PAUSED' | 'NEXT' }[];
  updatedOn: string;
  expectedBy: string | null;
}

export interface OrderList {
  today: string;
  counts: { all: number; late: number; atRisk: number };
  orders: Order[];
}

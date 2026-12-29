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
  possibleDuplicate: boolean;
  version: number;
}

export interface HistoryEntry {
  id: number;
  type: 'ADVANCED' | 'HELD' | 'RESUMED';
  fromStage: Stage;
  toStage: Stage;
  reason: string | null;
  changedBy: string;
  changedOn: string;
  /** Full date and time, in UTC. */
  createdAt: string;
}

export interface OrderDetail extends Order {
  actions: { advanceTo: Stage | null; canHold: boolean; canResume: boolean };
  history: HistoryEntry[];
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

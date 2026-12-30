import type { OrderDetail, OrderList, TodaysPicks, TrackedOrder } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, init);
  } catch (error) {
    // A request we cancelled ourselves is not a connection problem.
    if (init?.signal?.aborted) throw error;
    throw new ApiError(0, 'OFFLINE', 'Could not reach the server. Check your connection and try again.');
  }
  // When the server is down, the reply may not be JSON.
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    throw new ApiError(
      response.status,
      body?.error?.code ?? 'UNKNOWN',
      body?.error?.message ?? 'The server is not responding. Try again in a moment.',
    );
  }
  return body;
}

export interface OrderFilters {
  stage: string;
  urgency: string;
  search: string;
}

export function fetchOrders(filters: OrderFilters, signal: AbortSignal) {
  const used = Object.entries(filters).filter(([, value]) => value !== '');
  return request<OrderList>(`/orders?${new URLSearchParams(used)}`, { signal });
}

export function fetchOrder(reference: string, signal: AbortSignal) {
  return request<OrderDetail>(`/orders/${encodeURIComponent(reference)}`, { signal });
}

export function fetchTodaysPicks(signal: AbortSignal) {
  return request<TodaysPicks>('/today', { signal });
}

export type OrderAction = 'advance' | 'hold' | 'resume' | 'chase';

export interface ChangeOrder {
  reference: string;
  action: OrderAction;
  actor: string;
  /** The version on screen. The server rejects the change if the order has moved on since. */
  version: number;
  /** Needed to hold an order. */
  reason?: string;
  /** Needed to chase an order. */
  note?: string;
}

function post<T>(path: string, body: object) {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function changeOrder({ reference, action, ...body }: ChangeOrder) {
  return post<OrderDetail>(`/orders/${encodeURIComponent(reference)}/${action}`, body);
}

export function trackOrder(details: { reference: string; email: string }) {
  return post<TrackedOrder>('/track', details);
}

import type { Service } from './dueDates';
import { type FlowStage, STAGE_FLOW, type Stage } from './stages';

/** Everything a customer reads about a stage, on the status page and in notifications. */
interface Wording {
  headline: string;
  message: string;
}

const STAGE_WORDING: Record<Stage, Wording> = {
  RECEIVED: {
    headline: 'We have your order',
    message: 'Next, we will check your documents.',
  },
  DOCS_CHECKED: {
    headline: 'Your documents have been checked',
    message: 'Next, we will send your application to the office that handles it.',
  },
  SUBMITTED: {
    headline: 'Your application has been sent',
    message: 'It is now with the office that handles it. Next, they will issue your document.',
  },
  ISSUED: {
    headline: 'Your document is ready',
    message: 'Next, we will deliver it to you.',
  },
  DELIVERED: {
    headline: 'Your order has been delivered',
    message: 'There is nothing more you need to do.',
  },
  // Never says why: the reason is an internal note.
  ON_HOLD: {
    headline: 'Your order is paused',
    message: 'We need to sort something out before we can continue. We will contact you if we need anything.',
  },
};

const STEP_LABELS: Record<FlowStage, string> = {
  RECEIVED: 'Order received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Application sent',
  ISSUED: 'Document ready',
  DELIVERED: 'Delivered',
};

export const SERVICE_NAMES: Record<Service, string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
};

export function describeStage(stage: Stage): Wording {
  return STAGE_WORDING[stage];
}

export interface CustomerStep {
  label: string;
  state: 'DONE' | 'CURRENT' | 'PAUSED' | 'NEXT';
}

/** The five steps, with the customer's place in them. A paused order is shown at the stage it left. */
export function getCustomerSteps(stage: Stage, heldFrom: Stage | null): CustomerStep[] {
  const position = STAGE_FLOW.findIndex((step) => step === (heldFrom ?? stage));

  return STAGE_FLOW.map((step, index) => {
    const label = STEP_LABELS[step];
    if (index < position || stage === 'DELIVERED') return { label, state: 'DONE' };
    if (index > position) return { label, state: 'NEXT' };
    return { label, state: stage === 'ON_HOLD' ? 'PAUSED' : 'CURRENT' };
  });
}

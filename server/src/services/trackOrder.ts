import { config } from '../config';
import { db } from '../db';
import { ApiError } from '../errors';
import { describeStage, getCustomerSteps, SERVICE_NAMES } from '../rules/customerWording';
import { getDueDate } from '../rules/dueDates';
import { toIsoDate } from '../rules/workingDays';

/**
 * What a customer may see. Each field is chosen by hand, and the internal order view is not
 * reused, so a field added for the operations team can never appear here by accident.
 */
export async function trackOrder(reference: string, email: string) {
  // One question for both values, so a wrong reference and a wrong email look exactly the same.
  const order = await db.order.findFirst({ where: { reference, email } });
  if (!order) {
    throw new ApiError(
      404,
      'NOT_FOUND',
      'We could not find an order with that reference and email. Check both and try again.',
    );
  }

  const dueOn = getDueDate(order.service, toIsoDate(order.receivedOn));
  const isMoving = order.stage !== 'ON_HOLD' && order.stage !== 'DELIVERED';

  return {
    reference: order.reference,
    service: SERVICE_NAMES[order.service],
    ...describeStage(order.stage),
    steps: getCustomerSteps(order.stage, order.heldFrom),
    updatedOn: toIsoDate(order.stageSince),
    // Only give a date we can still keep: not one that has passed, or while the order is paused.
    expectedBy: isMoving && dueOn >= config.today ? dueOn : null,
  };
}

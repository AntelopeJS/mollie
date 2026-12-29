import { IsMollieSubscription } from "../../mollie/resources";
import type { Account } from "../../accounts";
import { IsText } from "../../mollie/guards";
import { ReadOwn } from "../../mollie/metadata";
import { MollieApiError } from "../../mollie/errors";
import { SubscriptionId } from "../../mollie/ids";
import type { MolliePayment, MollieSubscription } from "../../mollie/types";

const OWN_SUBSCRIPTION = { reference: IsText };
const OWN_CHARGE = { subscription: IsText };

export function SubscriptionOfFirstCharge(
  payment: MolliePayment,
): string | undefined {
  return ReadOwn(payment.metadata, OWN_CHARGE)?.subscription;
}

async function spawnedBy(
  account: Account,
  customerId: string,
  subscriptionId: string,
): Promise<MollieSubscription | undefined> {
  try {
    return await account.client.request(
      {
        method: "GET",
        path: `/customers/${customerId}/subscriptions/${subscriptionId}`,
      },
      IsMollieSubscription,
    );
  } catch (error) {
    if (error instanceof MollieApiError && error.isNotFound) return undefined;
    throw error;
  }
}

/** The subscription a payment charges, with its Mollie resource when reading it was needed. */
export interface ChargedSubscription {
  id: string;
  mollie?: MollieSubscription;
}

export async function SubscriptionOfPayment(
  account: Account,
  payment: MolliePayment,
): Promise<ChargedSubscription | undefined> {
  const firstCharge = SubscriptionOfFirstCharge(payment);
  if (firstCharge !== undefined) return { id: firstCharge };
  if (!payment.subscriptionId || !payment.customerId) return undefined;
  const subscription = await spawnedBy(
    account,
    payment.customerId,
    payment.subscriptionId,
  );
  return subscription &&
    ReadOwn(subscription.metadata, OWN_SUBSCRIPTION)?.reference !== undefined
    ? {
        id: SubscriptionId(payment.customerId, payment.subscriptionId),
        mollie: subscription,
      }
    : undefined;
}

import { setTimeout as delay } from "node:timers/promises";

import type { Account } from "../../accounts";
import { IsMollieMandate } from "../../mollie/resources";
import type { MolliePayment } from "../../mollie/types";

/**
 * How long after a first card payment is paid the module waits for its mandate
 * to turn valid. Mollie's test mode took 250 to 570 ms in three trials, so this
 * is about nine times the slowest.
 */
export const MANDATE_WAIT_MS = 5_000;
export const MANDATE_POLL_MS = 250;
const CARD = "creditcard";

interface SavedCard {
  customerId: string;
  mandateId: string;
}

function savedCardOf(payment: MolliePayment): SavedCard | undefined {
  const { customerId, mandateId } = payment;
  const isSavingCard =
    payment.status === "paid" &&
    payment.sequenceType === "first" &&
    payment.method === CARD;
  return isSavingCard && customerId && mandateId
    ? { customerId, mandateId }
    : undefined;
}

async function isMandateSettled(
  account: Account,
  card: SavedCard,
  timeoutMs: number,
): Promise<boolean> {
  const deadline = AbortSignal.timeout(Math.max(1, timeoutMs));
  try {
    const mandate = await account.client.request(
      {
        method: "GET",
        path: `/customers/${card.customerId}/mandates/${card.mandateId}`,
        signal: deadline,
      },
      IsMollieMandate,
    );
    return mandate.status !== "pending";
  } catch {
    return false;
  }
}

async function pollUntilListable(
  account: Account,
  card: SavedCard,
  deadline: number,
): Promise<void> {
  for (
    let left = deadline - Date.now();
    left > 0;
    left = deadline - Date.now()
  ) {
    if (await isMandateSettled(account, card, left)) return;
    const untilDeadline = Math.max(0, deadline - Date.now());
    if (untilDeadline === 0) return;
    await delay(Math.min(MANDATE_POLL_MS, untilDeadline));
  }
}

const RUNNING = new WeakMap<Account, Map<string, Promise<void>>>();

function runningOf(account: Account): Map<string, Promise<void>> {
  const known = RUNNING.get(account);
  if (known) return known;
  const created = new Map<string, Promise<void>>();
  RUNNING.set(account, created);
  return created;
}

/**
 * Returns once the card a paid `first` payment saved is listable, or once
 * {@link MANDATE_WAIT_MS} have passed since the payment was paid, whichever
 * comes first. Mollie reports such a payment paid a few hundred milliseconds
 * before it turns the mandate from `pending` to `valid`, and
 * `ListPaymentMethods` lists only valid mandates. Callers that wait on the same
 * payment share one wait, so the mandate is read about once per
 * {@link MANDATE_POLL_MS} however many of them there are. Each mandate read is
 * cut off at the deadline, so no call waits longer than the budget. Only cards
 * wait: a bank mandate can stay pending for days, and an unreadable mandate
 * does not hold the payment back.
 */
export async function AwaitSavedMethod(
  account: Account,
  payment: MolliePayment,
): Promise<void> {
  const card = savedCardOf(payment);
  if (!card) return;
  const running = runningOf(account);
  const shared = running.get(payment.id);
  if (shared) return shared;
  const paidAt = payment.paidAt ? Date.parse(payment.paidAt) : Date.now();
  const deadline = Math.min(Date.now(), paidAt) + MANDATE_WAIT_MS;
  if (deadline <= Date.now()) return;
  const wait = pollUntilListable(account, card, deadline).finally(() => {
    running.delete(payment.id);
  });
  running.set(payment.id, wait);
  return wait;
}

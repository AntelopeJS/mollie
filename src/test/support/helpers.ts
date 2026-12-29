import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import {
  CreatePayment,
  GetPayment,
  type Payment,
} from "@antelopejs/interface-payment";

import { CurrentHarness } from "./harness";
import { GetAccount } from "../../accounts";
import { ParseRefundId } from "../../mollie/ids";
import { FromMollieAmount } from "../../mollie/amounts";
import { ListRefunds } from "../../implementations/payment/payments";
import type { MollieRefund } from "../../mollie/types";
import { ReportAmount, ReviseRefund } from "../stand-in/payments-api";
import type { Account } from "../stand-in/state";
import type { MollieStandIn } from "../stand-in/server";

const SETTLE_TIMEOUT_MS = 20_000;
const LIVE_POLL_MS = 50;
const STAND_IN_POLL_MS = 10;
const RETURN_URL = "https://merchant.invalid/return/module-tests";

export const TEST_TIMEOUT = 60_000;
export const FORM = { "content-type": "application/x-www-form-urlencoded" };

export function Key(): string {
  return `mollie-module-test-${randomUUID()}`;
}

export function Reference(): string {
  return `module-test-${randomUUID()}`;
}

export function ReturnUrl(): string {
  return RETURN_URL;
}

type SeededState =
  | "faults"
  | "interceptions"
  | "delays"
  | "latencies"
  | "outage";

function AnyStandIn(): MollieStandIn {
  const standIn = CurrentHarness().standIn;
  if (!standIn) throw new Error("This test needs the stand-in");
  return standIn;
}

/**
 * The stand-in without the state a webhook delivery still in flight could
 * consume or add to. Seed faults, interceptions, delays, latencies or an
 * outage, or read an account's request log, through {@link QuietStandIn}.
 */
export function StandIn(): Omit<MollieStandIn, SeededState> {
  return AnyStandIn();
}

/**
 * The stand-in once every webhook delivery it fired has been handled. Seed
 * faults, interceptions, delays, latencies or an outage, or read the request
 * log, through it, so a delivery's own module requests cannot consume or add
 * to them.
 */
export async function QuietStandIn(): Promise<MollieStandIn> {
  const standIn = AnyStandIn();
  await standIn.drain();
  return standIn;
}

/** The primary account's data, without its request log: read that through {@link SentRequests}. */
export function PrimaryAccount(): Omit<Account, "requests"> {
  return AnyStandIn().account(CurrentHarness().target.apiKey);
}

/** The primary account's request log once every webhook delivery the stand-in fired has been handled. */
export async function SentRequests(): Promise<Account["requests"]> {
  return (await QuietStandIn()).account(CurrentHarness().target.apiKey)
    .requests;
}

export function SetRefundStatus(
  refundId: string,
  status: MollieRefund["status"],
): void {
  const parsed = ParseRefundId(refundId);
  const refund = parsed && PrimaryAccount().refunds.get(parsed.child);
  if (!refund) throw new Error(`The stand-in has no refund ${refundId}`);
  ReviseRefund(PrimaryAccount(), refund, status);
}

export function MollieReports(
  paymentId: string,
  field: Parameters<typeof ReportAmount>[2],
  value: string | undefined,
): void {
  ReportAmount(PrimaryAccount(), paymentId, field, value);
}

/** The total of the refunds Mollie holds on a payment, whatever their status. */
export async function HeldRefundTotal(paymentId: string): Promise<number> {
  const refunds = await ListRefunds(GetAccount(), paymentId);
  return refunds.reduce(
    (total, refund) => total + FromMollieAmount(refund.amount).value,
    0,
  );
}

export async function PaidPayment(): Promise<string> {
  const payment = await CreatePayment(
    {
      amount: { value: 2500, currency: "EUR" },
      reference: Reference(),
      paymentMethod: CurrentHarness().chargeable,
      offSession: true,
    },
    Key(),
  );
  const settled = await SettledPayment(payment.id);
  assert.equal(settled.status, "succeeded");
  return payment.id;
}

export function RequireStandIn(context: Mocha.Context): void {
  if (!CurrentHarness().standIn) context.skip();
}

export async function SettledPayment(id: string): Promise<Payment> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  let payment = await GetPayment(id);
  while (
    (payment.status === "pending" || payment.status === "requires_action") &&
    Date.now() < deadline
  ) {
    await delay(CurrentHarness().standIn ? STAND_IN_POLL_MS : LIVE_POLL_MS);
    payment = await GetPayment(id);
  }
  return payment;
}

export interface Latch {
  promise: Promise<void>;
  open: () => void;
}

export function NewLatch(): Latch {
  let open = (): void => undefined;
  const promise = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

export async function Within<T>(
  offsetMs: number,
  work: () => Promise<T>,
): Promise<T> {
  const realNow = Date.now;
  Date.now = () => realNow() + offsetMs;
  try {
    return await work();
  } finally {
    Date.now = realNow;
  }
}

export async function Eventually(
  check: () => boolean,
  label: string,
): Promise<void> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  while (!check() && Date.now() < deadline) {
    await delay(STAND_IN_POLL_MS);
  }
  if (!check()) throw new Error(`Timed out waiting for ${label}`);
}

export async function Rejected<E>(
  work: Promise<unknown>,
  type: abstract new (...args: never[]) => E,
): Promise<E> {
  try {
    await work;
  } catch (error) {
    assert.ok(
      error instanceof type,
      `expected ${type.name}, got ${String(error)}`,
    );
    return error;
  }
  assert.fail(`expected ${type.name}, got a fulfilment`);
}

export function WebhookBody(
  id: string,
  extra: Record<string, string> = {},
): Buffer {
  return Buffer.from(new URLSearchParams({ id, ...extra }).toString());
}

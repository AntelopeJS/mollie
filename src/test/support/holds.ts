import assert from "node:assert/strict";
import { CreatePayment, type Payment } from "@antelopejs/interface-payment";

import { GetAccount } from "../../accounts";
import { CurrentHarness } from "./harness";
import {
  Key,
  PrimaryAccount,
  Reference,
  SentRequests,
  SettledPayment,
  QuietStandIn,
  StandIn,
} from "./helpers";
import type { MollieStandIn } from "../stand-in/server";

const EUR = (value: number) => ({ value, currency: "EUR" });

export const TEN = EUR(1000);

/** A payment for 25 EUR that Mollie holds, `authorized`, for a later capture. */
export async function AuthorizedHold(): Promise<string> {
  const created = await CreatePayment(
    {
      amount: EUR(2500),
      reference: Reference(),
      paymentMethod: CurrentHarness().chargeable,
      offSession: true,
      authorizeOnly: true,
    },
    Key(),
  );
  assert.equal((await SettledPayment(created.id)).status, "authorized");
  return created.id;
}

/**
 * Keeps every capture `pending` at the stand-in until `settleCaptures`, and
 * gives `CapturePayment` `settleTimeoutMs` to wait for one, by default nothing.
 */
export function HoldCaptures(settleTimeoutMs = 0): void {
  StandIn().captureDelayMs = undefined;
  GetAccount().settleTimeoutMs = settleTimeoutMs;
}

export function Captured(payment: Payment): [string, number] {
  return [payment.status, payment.amountCaptured.value];
}

export function PaymentPath(id: string, tail = ""): RegExp {
  return new RegExp(`^/v2/payments/${id}${tail}$`);
}

export async function Sent(method: string, path: RegExp): Promise<number> {
  return (await SentRequests()).filter(
    (request) => request.method === method && path.test(request.path),
  ).length;
}

export async function CapturesSent(id: string): Promise<number> {
  return Sent("POST", PaymentPath(id, "/captures"));
}

export function CapturesHeld(id: string): number {
  return [...PrimaryAccount().captures.values()].filter(
    (capture) => capture.paymentId === id,
  ).length;
}

/** Runs `arm` on the drained stand-in as the next capture of the payment reaches Mollie, so it acts only on the reads that follow. */
export async function OnceCaptured(
  id: string,
  arm: (standIn: MollieStandIn) => void,
): Promise<void> {
  const standIn = await QuietStandIn();
  standIn.interceptions.push({
    method: "POST",
    path: PaymentPath(id, "/captures"),
    run: () => arm(standIn),
  });
}

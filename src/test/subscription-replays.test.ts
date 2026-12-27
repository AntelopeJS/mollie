import assert from "node:assert/strict";
import { DetachPaymentMethod } from "@antelopejs/interface-payment";
import {
  CancelSubscription,
  CreateSubscription,
  InvalidSubscriptionRequestError,
  ListSubscriptions,
  type SubscriptionRequest,
} from "@antelopejs/interface-subscriptions";

import { IsText } from "../mollie/guards";
import { ReadOwn } from "../mollie/metadata";
import { ParsePaymentMethodId } from "../mollie/ids";
import type { MolliePayment } from "../mollie/types";
import { NewPayer, type Payer } from "./support/payers";
import {
  Key,
  PrimaryAccount,
  QuietStandIn,
  Reference,
  RequireStandIn,
  TEST_TIMEOUT,
  Within,
} from "./support/helpers";
import "./support/relay";

const DAY_MS = 24 * 60 * 60 * 1000;

function request(
  payer: Payer,
  overrides: Partial<SubscriptionRequest> = {},
): SubscriptionRequest {
  return {
    reference: Reference(),
    customer: payer.customer,
    paymentMethod: payer.paymentMethod,
    amount: { value: 1900, currency: "EUR" },
    interval: "month",
    ...overrides,
  };
}

function firstCharges(subscription: string): MolliePayment[] {
  return [...PrimaryAccount().payments.values()].filter(
    (payment) =>
      ReadOwn(payment.metadata, { subscription: IsText })?.subscription ===
      subscription,
  );
}

describe("[mollie] a replay of a creation whose terms no longer hold", function () {
  this.timeout(TEST_TIMEOUT);

  before(function () {
    RequireStandIn(this);
  });

  for (const [change, start, meanwhile] of [
    ["its trial ended", 3 * DAY_MS, async (): Promise<void> => undefined],
    [
      "its payment method was detached",
      undefined,
      async (payer: Payer) => DetachPaymentMethod(payer.paymentMethod, Key()),
    ],
  ] as const) {
    it(`returns the subscription to a replay after ${change}`, async () => {
      const payer = await NewPayer();
      const key = Key();
      const body = request(
        payer,
        start === undefined ? {} : { trialEnd: Date.now() + start },
      );
      const first = await CreateSubscription(body, key);
      await meanwhile(payer);
      const replay = await Within(5 * DAY_MS, () =>
        CreateSubscription(body, key),
      );
      assert.equal(replay.id, first.id);
    });
  }

  it("charges nothing on a replay of a failed creation the caller cancelled", async () => {
    const payer = await NewPayer();
    const key = Key();
    const body = request(payer);
    (await QuietStandIn()).faults.push({
      method: "POST",
      path: /^\/v2\/payments$/,
      status: 503,
    });
    await assert.rejects(CreateSubscription(body, key));
    const [listed] = await ListSubscriptions(payer.customer);
    assert.ok(listed);
    await CancelSubscription(listed.id, Key(), "now");

    const [replay] = await Promise.allSettled([CreateSubscription(body, key)]);
    assert.equal(firstCharges(listed.id).length, 0);
    assert.ok(replay.status === "fulfilled");
    assert.equal(replay.value.id, listed.id);
    assert.equal(replay.value.status, "canceled");
  });

  it("returns a cancelled subscription with the first charge whose record was lost", async () => {
    const payer = await NewPayer();
    const key = Key();
    const body = request(payer);
    (await QuietStandIn()).faults.push({
      method: "PATCH",
      path: /^\/v2\/customers\/[^/]+\/subscriptions\/[^/]+$/,
      status: 503,
    });
    await assert.rejects(CreateSubscription(body, key));
    const [listed] = await ListSubscriptions(payer.customer);
    assert.ok(listed);
    await CancelSubscription(listed.id, Key(), "now");

    const replay = await CreateSubscription(body, key);
    const [charge] = firstCharges(listed.id);
    assert.ok(charge);
    assert.equal(replay.status, "canceled");
    assert.equal(replay.latestPayment, charge.id);
  });

  it("refuses a new creation whose trial has ended, or for a customer Mollie does not have", async () => {
    const payer = await NewPayer();
    const elsewhere = "cst_nowhere123";
    const { child } = ParsePaymentMethodId(payer.paymentMethod) ?? {
      child: "",
    };
    for (const overrides of [
      { trialEnd: Date.now() - DAY_MS },
      { customer: elsewhere, paymentMethod: `${elsewhere}:${child}` },
    ]) {
      await assert.rejects(
        () => CreateSubscription(request(payer, overrides), Key()),
        InvalidSubscriptionRequestError,
      );
    }
    assert.deepEqual(await ListSubscriptions(payer.customer), []);
  });
});

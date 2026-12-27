import assert from "node:assert/strict";
import { DetachPaymentMethod } from "@antelopejs/interface-payment";
import {
  CreateSubscription,
  InvalidSubscriptionRequestError,
  ListSubscriptions,
  type SubscriptionRequest,
} from "@antelopejs/interface-subscriptions";

import { ParsePaymentMethodId } from "../mollie/ids";
import { NewPayer, type Payer } from "./support/payers";
import {
  Key,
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

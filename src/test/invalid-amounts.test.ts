import assert from "node:assert/strict";
import {
  type Amount,
  CapturePayment,
  CreateCheckoutSession,
  CreatePayment,
  IsPaymentError,
  RefundPayment,
} from "@antelopejs/interface-payment";
import {
  CreateSubscription,
  InvalidSubscriptionRequestError,
} from "@antelopejs/interface-subscriptions";

import { CurrentHarness } from "./support/harness";
import {
  Key,
  PaidPayment,
  Reference,
  Rejected,
  ReturnUrl,
  SettledPayment,
  TEST_TIMEOUT,
} from "./support/helpers";
import { NewPayer } from "./support/payers";
import "./support/relay";

const FRACTIONAL = { value: 10.5, currency: "EUR" };
const UNKNOWN_CURRENCY = { value: 1050, currency: "EURO" };

async function heldPayment(): Promise<string> {
  const { id } = await CreatePayment(
    {
      amount: { value: 2500, currency: "EUR" },
      reference: Reference(),
      paymentMethod: CurrentHarness().chargeable,
      offSession: true,
      authorizeOnly: true,
    },
    Key(),
  );
  assert.equal((await SettledPayment(id)).status, "authorized");
  return id;
}

const CALLS: [string, Amount, (amount: Amount) => Promise<{ id: string }>][] = [
  [
    "CreatePayment",
    UNKNOWN_CURRENCY,
    (amount) =>
      CreatePayment(
        {
          amount,
          reference: Reference(),
          paymentMethod: "ideal",
          returnUrl: ReturnUrl(),
        },
        Key(),
      ),
  ],
  [
    "CreateCheckoutSession",
    FRACTIONAL,
    (amount) =>
      CreateCheckoutSession(
        {
          amount,
          reference: Reference(),
          successUrl: ReturnUrl(),
          cancelUrl: ReturnUrl(),
        },
        Key(),
      ),
  ],
  [
    "RefundPayment",
    FRACTIONAL,
    async (amount) =>
      RefundPayment({ payment: await PaidPayment(), amount }, Key()),
  ],
  [
    "CapturePayment",
    FRACTIONAL,
    async (amount) => CapturePayment(await heldPayment(), Key(), amount),
  ],
];

describe("[mollie] an amount Mollie cannot be sent", function () {
  this.timeout(TEST_TIMEOUT);

  for (const [name, amount, call] of CALLS) {
    it(`makes ${name} reject with a PaymentError for ${amount.value} ${amount.currency}`, async () => {
      const error = await Rejected(call(amount), Error);
      assert.ok(IsPaymentError(error), `got ${String(error)}`);
    });
  }

  it("makes CreateSubscription reject an amount past the safe integers as an invalid request", async () => {
    const payer = await NewPayer();
    await assert.rejects(
      CreateSubscription(
        {
          reference: Reference(),
          customer: payer.customer,
          paymentMethod: payer.paymentMethod,
          amount: { value: 2 ** 60, currency: "EUR" },
          interval: "month",
        },
        Key(),
      ),
      InvalidSubscriptionRequestError,
    );
  });
});

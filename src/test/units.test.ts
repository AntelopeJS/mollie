import assert from "node:assert/strict";

import { FromMollieAmount, ToMollieAmount } from "../mollie/amounts";
import { MollieApiError } from "../mollie/errors";
import { Lookup } from "../mollie/fields";
import { IsJsonValue } from "../mollie/json";
import {
  ParsePaymentMethodId,
  ParseRefundId,
  ParseSubscriptionId,
  PaymentMethodId,
} from "../mollie/ids";
import {
  DateOf,
  FormatDate,
  ParseDate,
  StartOf,
  ToMollieInterval,
} from "../implementations/subscriptions/calendar";
import { ToSubscription } from "../implementations/subscriptions/mapping";
import {
  ReadOwnSubscription,
  type SubscriptionRecord,
} from "../implementations/subscriptions/records";

const HOUR_MS = 60 * 60 * 1000;

describe("[mollie] amounts", () => {
  it("writes two decimals, and none for the zero-decimal currencies Mollie lists", () => {
    assert.deepEqual(ToMollieAmount({ value: 1050, currency: "EUR" }), {
      currency: "EUR",
      value: "10.50",
    });
    assert.deepEqual(ToMollieAmount({ value: 5, currency: "eur" }), {
      currency: "EUR",
      value: "0.05",
    });
    assert.deepEqual(ToMollieAmount({ value: 1050, currency: "JPY" }), {
      currency: "JPY",
      value: "1050",
    });
    assert.deepEqual(ToMollieAmount({ value: 1050, currency: "ISK" }), {
      currency: "ISK",
      value: "1050",
    });
    assert.deepEqual(ToMollieAmount({ value: 1050, currency: "HUF" }), {
      currency: "HUF",
      value: "10.50",
    });
    assert.deepEqual(ToMollieAmount({ value: 1050, currency: "KWD" }), {
      currency: "KWD",
      value: "1.050",
    });
  });

  it("reads them back to the same minor units", () => {
    for (const [value, currency] of [
      [1050, "EUR"],
      [0, "EUR"],
      [1050, "JPY"],
      [99, "SEK"],
    ] as const) {
      assert.deepEqual(FromMollieAmount(ToMollieAmount({ value, currency })), {
        value,
        currency,
      });
    }
  });

  it("refuses fractional or negative minor units, and a value with the wrong decimals", () => {
    assert.throws(
      () => ToMollieAmount({ value: 10.5, currency: "EUR" }),
      RangeError,
    );
    assert.throws(
      () => ToMollieAmount({ value: -1, currency: "EUR" }),
      RangeError,
    );
    assert.throws(
      () => FromMollieAmount({ value: "10.5.0", currency: "EUR" }),
      RangeError,
    );
    assert.throws(
      () => FromMollieAmount({ value: "10.50", currency: "JPY" }),
      RangeError,
    );
  });
});

describe("[mollie] identifiers", () => {
  it("pairs a mandate with its customer, and refuses anything else", () => {
    const id = PaymentMethodId("cst_abc123", "mdt_def456");
    assert.deepEqual(ParsePaymentMethodId(id), {
      parent: "cst_abc123",
      child: "mdt_def456",
    });
    for (const bad of [
      "mdt_def456",
      "cst_abc:mdt_d:x",
      "pm_card_visa",
      "cst_abc:sub_def",
      "",
    ]) {
      assert.equal(ParsePaymentMethodId(bad), undefined, bad);
    }
    assert.ok(ParseRefundId("tr_abc:re_def"));
    assert.equal(ParseRefundId("re_def"), undefined);
    assert.ok(ParseSubscriptionId("cst_abc:sub_def"));
  });
});

describe("[mollie] own metadata another API key holder wrote", () => {
  it("drops a cancel mark whose fields are not the module's", () => {
    const own = ReadOwnSubscription({
      resource: "subscription",
      id: "sub_foreign",
      status: "canceled",
      amount: { currency: "EUR", value: "10.00" },
      interval: "1 month",
      startDate: "2026-10-31",
      description: "Foreign cancel mark",
      customerId: "cst_foreign",
      createdAt: "2026-10-31T09:00:00+00:00",
      metadata: {
        antelope: {
          reference: "plan-1",
          interval: "month",
          intervalCount: 1,
          start: "charged",
          cancel: { timing: "later", key: 7 },
        },
      },
    });
    assert.equal(own?.reference, "plan-1");
    assert.equal(own.cancel, undefined);
  });
});

describe("[mollie] lookups", () => {
  it("answers the keys a table has and nothing for the ones it only inherits", () => {
    const table = { ideal: 1, creditcard: 2 };
    assert.equal(Lookup(table, "creditcard"), 2);
    assert.equal(Lookup(table, "paypal"), undefined);
    for (const inherited of [
      "constructor",
      "toString",
      "hasOwnProperty",
      "__proto__",
    ]) {
      assert.equal(Lookup(table, inherited), undefined, inherited);
    }
  });
});

describe("[mollie] error statuses", () => {
  it("reads Mollie's 404 and its 410 for a deleted customer as not found, and no other refusal", () => {
    const answers = new Map([
      [404, true],
      [410, true],
      [401, false],
      [409, false],
      [422, false],
      [503, false],
    ]);
    for (const [status, notFound] of answers) {
      assert.equal(
        new MollieApiError(status, {}).isNotFound,
        notFound,
        `${status}`,
      );
    }
    assert.equal(
      MollieApiError.unreachable(new Error("offline")).isNotFound,
      false,
    );
  });
});

describe("[mollie] JSON", () => {
  it("accepts only JSON data, all the way down", () => {
    assert.equal(IsJsonValue({ a: [1, { b: null }], c: "d", e: false }), true);
    assert.equal(IsJsonValue(Object.create(null)), true);
    for (const foreign of [
      undefined,
      () => 1,
      Symbol("s"),
      { nested: [undefined] },
      { nested: { deep: undefined } },
    ]) {
      assert.equal(IsJsonValue(foreign), false);
    }
  });
});

describe("[mollie] subscription periods", () => {
  it("starts a first charged period on the day the subscription was created, when the next month lacks that day", () => {
    const created = StartOf(ParseDate("2026-10-31")) + 10 * HOUR_MS;
    const record: SubscriptionRecord = {
      id: "sub_month_end",
      mollie: {
        resource: "subscription",
        id: "sub_month_end",
        status: "active",
        amount: { currency: "EUR", value: "10.00" },
        interval: "1 month",
        startDate: "2026-11-30",
        description: "Subscription (month-end)",
        customerId: "cst_month_end",
        createdAt: new Date(created).toISOString(),
      },
      own: {
        reference: "month-end",
        interval: "month",
        intervalCount: 1,
        start: "charged",
      },
    };
    const subscription = ToSubscription(record, created + HOUR_MS);
    assert.equal(
      subscription.currentPeriodStart,
      StartOf(ParseDate("2026-10-31")),
    );
    assert.equal(
      subscription.currentPeriodEnd,
      StartOf(ParseDate("2026-11-30")),
    );
  });

  const afterMonthEnd = [
    {
      name: "a daily period more periods after its anchor than the stepped search reaches",
      interval: "day",
      anchor: "2000-01-01",
      next: "2027-07-08",
      now: "2027-07-07",
      start: "2027-07-07",
    },
    {
      name: "a monthly period whose end is not a schedule date",
      interval: "month",
      anchor: "2027-01-15",
      next: "2027-02-20",
      now: "2027-02-17",
      start: "2027-02-15",
    },
  ] as const;

  for (const scenario of afterMonthEnd) {
    it(`starts ${scenario.name} on the schedule date before it, counted from the anchor`, () => {
      const record: SubscriptionRecord = {
        id: "sub_after_month_end",
        mollie: {
          resource: "subscription",
          id: "sub_after_month_end",
          status: "active",
          amount: { currency: "EUR", value: "10.00" },
          interval: ToMollieInterval({ interval: scenario.interval, count: 1 }),
          startDate: scenario.anchor,
          nextPaymentDate: scenario.next,
          description: "Subscription (after month end)",
          customerId: "cst_after_month_end",
          createdAt: new Date(
            StartOf(ParseDate(scenario.anchor)) - 24 * HOUR_MS,
          ).toISOString(),
        },
        own: {
          reference: "after-month-end",
          interval: scenario.interval,
          intervalCount: 1,
          start: "anchor",
        },
      };
      const subscription = ToSubscription(
        record,
        StartOf(ParseDate(scenario.now)),
      );
      assert.equal(
        FormatDate(DateOf(subscription.currentPeriodStart)),
        scenario.start,
      );
      assert.equal(
        FormatDate(DateOf(subscription.currentPeriodEnd)),
        scenario.next,
      );
    });
  }
});

describe("[mollie] stepped subscription periods", () => {
  it("finds a clamped month-end period without a nextPaymentDate", () => {
    const record: SubscriptionRecord = {
      id: "sub_stepped_clamped",
      mollie: {
        resource: "subscription",
        id: "sub_stepped_clamped",
        status: "canceled",
        amount: { currency: "EUR", value: "10.00" },
        interval: "1 month",
        startDate: "2027-01-31",
        description: "Subscription (clamped stepped)",
        customerId: "cst_stepped_clamped",
        createdAt: new Date(
          StartOf(ParseDate("2027-01-31")) - 24 * HOUR_MS,
        ).toISOString(),
        canceledAt: new Date(StartOf(ParseDate("2027-03-10"))).toISOString(),
      },
      own: {
        reference: "clamped-stepped",
        interval: "month",
        intervalCount: 1,
        start: "anchor",
      },
    };
    const subscription = ToSubscription(record);
    assert.equal(
      FormatDate(DateOf(subscription.currentPeriodStart)),
      "2027-02-28",
    );
    assert.equal(
      FormatDate(DateOf(subscription.currentPeriodEnd)),
      "2027-03-31",
    );
  });
});

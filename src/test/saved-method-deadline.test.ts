import assert from "node:assert/strict";
import { mock } from "node:test";

import type { Account } from "../accounts";
import {
  AwaitSavedMethod,
  MANDATE_POLL_MS,
} from "../implementations/payment/saved-method";
import { MollieClient, type MollieRequest } from "../mollie/client";
import type { Guard } from "../mollie/guards";
import type { MollieMandate, MolliePayment } from "../mollie/types";
import { CurrentHarness } from "./support/harness";

const START_MS = Date.UTC(2026, 0, 1);
const WAIT_MS = 5_000;
const LEFT_MS = 300;
const SHARED_LEFT_MS = 1_000;
const CLOCK_SKEW_MS = 60_000;
const CALLERS = 50;
const READ_MS = 20;
const realSetTimeout = setTimeout;

const PENDING_MANDATE: MollieMandate = {
  resource: "mandate",
  id: "mdt_unit",
  status: "pending",
  method: "creditcard",
  createdAt: new Date(START_MS).toISOString(),
};

/**
 * A client whose mandate reads all find the mandate pending on the next turn of
 * the event loop, or all fail with a 503 after {@link READ_MS} real
 * milliseconds unless their signal aborts first.
 */
class MandateClient extends MollieClient {
  reads = 0;
  inFlight = 0;

  constructor(private readonly answer: "pending" | "failing") {
    super({ apiKey: "test_unit" });
  }

  override async request<T>(
    request: MollieRequest,
    isAnswer: Guard<T>,
  ): Promise<T> {
    this.reads += 1;
    if (this.answer === "pending" && isAnswer(PENDING_MANDATE)) {
      await new Promise((resolve) => setImmediate(resolve));
      return PENDING_MANDATE;
    }
    this.inFlight += 1;
    try {
      await new Promise<void>((resolve) => {
        realSetTimeout(resolve, READ_MS);
        request.signal?.addEventListener("abort", () => resolve(), {
          once: true,
        });
      });
      throw new Error("503 Service Unavailable");
    } finally {
      this.inFlight -= 1;
    }
  }
}

function paidCard(id: string, budgetLeftMs: number): MolliePayment {
  return {
    resource: "payment",
    id,
    mode: "test",
    description: "unit",
    amount: { currency: "EUR", value: "19.00" },
    status: "paid",
    sequenceType: "first",
    method: "creditcard",
    customerId: "cst_unit",
    mandateId: "mdt_unit",
    createdAt: new Date(START_MS).toISOString(),
    paidAt: new Date(Date.now() - WAIT_MS + budgetLeftMs).toISOString(),
    _links: {},
  };
}

/**
 * Advances the mocked clock one millisecond at a time while no read is in
 * flight, until `wait` ends. When the clock reaches `deadline`, it is set back
 * one millisecond once, as a timer that wakes a millisecond early leaves it.
 */
async function runToEnd(
  wait: Promise<void>,
  client: MandateClient,
  deadline: number | undefined,
): Promise<void> {
  let ended = false;
  let skewAt = deadline;
  const finished = wait.then(() => {
    ended = true;
  });
  while (!ended) {
    await new Promise((resolve) => setImmediate(resolve));
    if (ended || client.inFlight > 0) continue;
    mock.timers.tick(1);
    if (skewAt !== undefined && Date.now() >= skewAt) {
      mock.timers.setTime(skewAt - 1);
      skewAt = undefined;
    }
  }
  await finished;
}

describe("[mollie] the mandate wait on a mocked clock", () => {
  before(() => CurrentHarness().payer.stop());

  after(() => CurrentHarness().payer.start());

  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout", "Date"], now: START_MS });
  });

  afterEach(() => {
    mock.timers.reset();
  });

  it("does not read again after the pause that reaches the deadline, so a wait that ended on a failed read is not remembered", async () => {
    const client = new MandateClient("failing");
    const account: Account = { client, settleTimeoutMs: 1 };
    const first = paidCard("tr_deadline", LEFT_MS);
    const deadline = START_MS + LEFT_MS;
    await runToEnd(AwaitSavedMethod(account, first), client, deadline);
    const readsAfterFirst = client.reads;
    await runToEnd(
      AwaitSavedMethod(account, paidCard("tr_deadline", LEFT_MS)),
      client,
      undefined,
    );
    assert.ok(
      client.reads > readsAfterFirst,
      "the first wait was remembered although its last read that had time failed",
    );
  });

  it("waits again for a payment whose wait ended on a failed mandate read", async () => {
    const client = new MandateClient("failing");
    const account: Account = { client, settleTimeoutMs: 1 };
    for (const wait of ["the first wait", "the next wait"]) {
      const started = Date.now();
      const payment = paidCard("tr_failing", LEFT_MS);
      await runToEnd(AwaitSavedMethod(account, payment), client, undefined);
      assert.equal(Date.now() - started, LEFT_MS, wait);
    }
  });

  it("waits the budget once for a payment whose paidAt is ahead of the host clock", async () => {
    const client = new MandateClient("pending");
    const account: Account = { client, settleTimeoutMs: 1 };
    const ahead = paidCard("tr_ahead", WAIT_MS + CLOCK_SKEW_MS);
    for (const wait of ["the first wait", "the next wait"]) {
      await runToEnd(AwaitSavedMethod(account, ahead), client, undefined);
      assert.equal(Date.now() - START_MS, WAIT_MS, wait);
    }
  });

  it("reads the mandate once per poll however many callers wait on one payment", async () => {
    const client = new MandateClient("pending");
    const account: Account = { client, settleTimeoutMs: 1 };
    const payment = paidCard("tr_shared", SHARED_LEFT_MS);
    const waits = Array.from({ length: CALLERS }, () =>
      AwaitSavedMethod(account, payment),
    );
    await runToEnd(
      Promise.all(waits).then(() => undefined),
      client,
      undefined,
    );
    assert.equal(client.reads, SHARED_LEFT_MS / MANDATE_POLL_MS);
  });
});

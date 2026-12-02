import assert from "node:assert/strict";
import { mock } from "node:test";

import type { Account } from "../accounts";
import { AwaitSavedMethod } from "../implementations/payment/saved-method";
import { MollieClient, type MollieRequest } from "../mollie/client";
import type { Guard } from "../mollie/guards";
import type { MolliePayment } from "../mollie/types";

const START_MS = Date.UTC(2026, 0, 1);
const WAIT_MS = 5_000;
const LEFT_MS = 300;
const READ_MS = 20;
const realSetTimeout = setTimeout;

/**
 * A client whose mandate reads all fail with a 503 after {@link READ_MS} real
 * milliseconds, unless their signal aborts first.
 */
class FailingMandateClient extends MollieClient {
  reads = 0;
  inFlight = 0;

  constructor() {
    super({ apiKey: "test_unit" });
  }

  override async request<T>(
    request: MollieRequest,
    _isAnswer: Guard<T>,
  ): Promise<T> {
    this.reads += 1;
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
  client: FailingMandateClient,
  deadline: number | undefined,
): Promise<void> {
  let ended = false;
  let skewAt = deadline;
  const finished = wait.then(() => {
    ended = true;
  });
  while (!ended) {
    await new Promise((resolve) => setImmediate(resolve));
    if (client.inFlight > 0) continue;
    mock.timers.tick(1);
    if (skewAt !== undefined && Date.now() >= skewAt) {
      mock.timers.setTime(skewAt - 1);
      skewAt = undefined;
    }
  }
  await finished;
}

describe("[mollie] the mandate wait at its deadline", () => {
  beforeEach(() => {
    mock.timers.enable({ apis: ["setTimeout", "Date"], now: START_MS });
  });

  afterEach(() => {
    mock.timers.reset();
  });

  it("does not read again after the pause that reaches the deadline, so a wait that ended on a failed read is not remembered", async () => {
    const client = new FailingMandateClient();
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
});

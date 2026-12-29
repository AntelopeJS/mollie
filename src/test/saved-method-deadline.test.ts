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
const SHARED_LEFT_MS = 1_000;
const CLOCK_SKEW_MS = 60_000;
const CALLERS = 50;

const PENDING_MANDATE: MollieMandate = {
  resource: "mandate",
  id: "mdt_unit",
  status: "pending",
  method: "creditcard",
  createdAt: new Date(START_MS).toISOString(),
};

/** A client whose mandate reads all find the mandate pending on the next turn of the event loop. */
class MandateClient extends MollieClient {
  reads = 0;

  constructor() {
    super({ apiKey: "test_unit" });
  }

  override async request<T>(
    _request: MollieRequest,
    isAnswer: Guard<T>,
  ): Promise<T> {
    this.reads += 1;
    if (isAnswer(PENDING_MANDATE)) {
      await new Promise((resolve) => setImmediate(resolve));
      return PENDING_MANDATE;
    }
    throw new Error("unexpected request");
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

async function runToEnd(wait: Promise<void>): Promise<void> {
  let ended = false;
  const finished = wait.then(() => {
    ended = true;
  });
  while (!ended) {
    await new Promise((resolve) => setImmediate(resolve));
    if (ended) continue;
    mock.timers.tick(1);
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

  it("does not read the mandate once the budget since paidAt has passed", async () => {
    const client = new MandateClient();
    const account: Account = { client, settleTimeoutMs: 1 };
    const expired = paidCard("tr_expired", 0);
    await runToEnd(AwaitSavedMethod(account, expired));
    assert.equal(client.reads, 0);
    assert.equal(Date.now() - START_MS, 0);
  });

  it("caps a wait at the budget even when paidAt is ahead of the host clock", async () => {
    const client = new MandateClient();
    const account: Account = { client, settleTimeoutMs: 1 };
    const ahead = paidCard("tr_ahead_cap", WAIT_MS + CLOCK_SKEW_MS);
    await runToEnd(AwaitSavedMethod(account, ahead));
    assert.equal(Date.now() - START_MS, WAIT_MS);
  });

  it("reads the mandate once per poll however many callers wait on one payment", async () => {
    const client = new MandateClient();
    const account: Account = { client, settleTimeoutMs: 1 };
    const payment = paidCard("tr_shared", SHARED_LEFT_MS);
    const waits = Array.from({ length: CALLERS }, () =>
      AwaitSavedMethod(account, payment),
    );
    await runToEnd(Promise.all(waits).then(() => undefined));
    assert.equal(client.reads, SHARED_LEFT_MS / MANDATE_POLL_MS);
  });
});

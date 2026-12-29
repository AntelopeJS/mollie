import assert from "node:assert/strict";

import fc from "fast-check";

export function HoldsProperty<Ts extends unknown[]>(
  name: string,
  claim: string,
  property: fc.IRawProperty<Ts>,
  parameters: { seed: number; numRuns: number },
): void {
  it(`holds ${name}: ${claim}`, async function () {
    this.timeout(0);
    const details = await fc.check(property, parameters);
    assert.ok(!details.failed, fc.defaultReportMessage(details));
  });
}

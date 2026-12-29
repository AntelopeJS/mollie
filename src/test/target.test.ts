import assert from "node:assert/strict";

import { CurrentHarness, ModuleConfigFor } from "./support/harness";
import {
  LIVE_KEY_VARIABLE,
  SECOND_LIVE_KEY_VARIABLE,
  SelectTarget,
} from "./support/target";

describe("[mollie] switching between the stand-in and live Mollie", () => {
  it("goes live with a test key, and nothing in the module config points elsewhere", () => {
    const target = SelectTarget({ [LIVE_KEY_VARIABLE]: "test_abc" });
    assert.equal(target.mode, "live");
    assert.equal(target.standIn, false);
    const config = ModuleConfigFor({
      ...CurrentHarness(),
      target,
      apiUrl: undefined,
    });
    assert.equal(
      config.apiUrl,
      undefined,
      "the module falls back to api.mollie.com",
    );
    assert.equal(config.webhookUrl, undefined);
    assert.equal(config.apiKey, "test_abc");
  });

  it("refuses a live key, for either account", () => {
    assert.throws(() => SelectTarget({ [LIVE_KEY_VARIABLE]: "live_abc" }));
    assert.throws(() =>
      SelectTarget({
        [LIVE_KEY_VARIABLE]: "test_abc",
        [SECOND_LIVE_KEY_VARIABLE]: "live_def",
      }),
    );
  });
});

# Changelog

## v0.2.0

[compare changes](https://github.com/AntelopeJS/mollie/compare/v0.1.3...v0.2.0)

### 🩹 Fixes

- **client:** Translate a cut answer and page under an apiUrl with a path ([#131](https://github.com/AntelopeJS/mollie/pull/131))
- **subscriptions:** Never charge an ended subscription, and resolve replays first ([#132](https://github.com/AntelopeJS/mollie/pull/132))
- **payment:** Name the revoked saved method, not its customer, as not found ([#136](https://github.com/AntelopeJS/mollie/pull/136))
- **deps:** Move to interface-payment 0.3 ([#137](https://github.com/AntelopeJS/mollie/pull/137))

### 🏡 Chore

- **deps:** Update antelopejs tooling configs ([#112](https://github.com/AntelopeJS/mollie/pull/112))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.10.22 ([#113](https://github.com/AntelopeJS/mollie/pull/113))
- **deps:** Update dependency @antelopejs/core to v1.25.4 ([#115](https://github.com/AntelopeJS/mollie/pull/115))
- **deps:** Update dependency @antelopejs/core to v1.25.5 ([#117](https://github.com/AntelopeJS/mollie/pull/117))
- **deps:** Update dependency @antelopejs/tooling-configs to ~0.11.0 ([#116](https://github.com/AntelopeJS/mollie/pull/116))
- **deps:** Update dependency @antelopejs/core to ~1.26.0 ([#119](https://github.com/AntelopeJS/mollie/pull/119))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.11.7 ([#118](https://github.com/AntelopeJS/mollie/pull/118))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.11.8 ([#120](https://github.com/AntelopeJS/mollie/pull/120))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.11.9 ([#122](https://github.com/AntelopeJS/mollie/pull/122))
- **deps:** Update antelopejs packages ([#121](https://github.com/AntelopeJS/mollie/pull/121))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.11.10 ([#123](https://github.com/AntelopeJS/mollie/pull/123))
- **deps:** Update dependency @types/node to ^22.20.8 ([#125](https://github.com/AntelopeJS/mollie/pull/125))
- **deps:** Update non-major dependencies ([#126](https://github.com/AntelopeJS/mollie/pull/126))
- **deps:** Update pnpm to v10.34.10 ([#127](https://github.com/AntelopeJS/mollie/pull/127))
- **deps:** Update non-major dependencies ([#128](https://github.com/AntelopeJS/mollie/pull/128))
- **deps:** Update antelopejs packages ([#129](https://github.com/AntelopeJS/mollie/pull/129))
- **deps:** Update antelopejs packages ([#130](https://github.com/AntelopeJS/mollie/pull/130))
- **deps:** Update non-major dependencies ([#134](https://github.com/AntelopeJS/mollie/pull/134))

### ✅ Tests

- **stand-in:** Drain webhook deliveries before tests touch shared state ([#114](https://github.com/AntelopeJS/mollie/pull/114))
- **stand-in:** Seed and read the request log only through QuietStandIn ([#124](https://github.com/AntelopeJS/mollie/pull/124))
- Halve the suite time and drop duplicate tests ([#135](https://github.com/AntelopeJS/mollie/pull/135))

### ❤️ Contributors

- Antony Rizzitelli

## v0.1.3

[compare changes](https://github.com/AntelopeJS/mollie/compare/v0.1.2...v0.1.3)

### 🩹 Fixes

- **lint:** Satisfy antelopejs(no-inherited-key-lookup) ([#107](https://github.com/AntelopeJS/mollie/pull/107))
- **payment:** End the mandate wait at the pause that reaches its deadline ([#110](https://github.com/AntelopeJS/mollie/pull/110))

### 📖 Documentation

- Drop the retired verify tooling from the formal skills ([#82](https://github.com/AntelopeJS/mollie/pull/82))
- Name pnpm test, not the retired formal command, in the formal skills ([#83](https://github.com/AntelopeJS/mollie/pull/83))

### 📦 Build

- **deps:** Adopt tooling-configs 0.10.7 and a 24-hour release age ([#89](https://github.com/AntelopeJS/mollie/pull/89))
- **ci:** Sync @antelopejs/tooling-configs 0.10.12 ([#96](https://github.com/AntelopeJS/mollie/pull/96))
- **deps:** Move @antelopejs/tooling-configs to 0.10.14 ([#99](https://github.com/AntelopeJS/mollie/pull/99))
- **deps:** Move @antelopejs/tooling-configs to 0.10.15 ([#100](https://github.com/AntelopeJS/mollie/pull/100))
- **deps:** Move tooling-configs to 0.10.18 and core to 1.25 ([#104](https://github.com/AntelopeJS/mollie/pull/104))

### 🏡 Chore

- **deps:** Update dependency oxlint-tsgolint to v7.0.2007 ([#85](https://github.com/AntelopeJS/mollie/pull/85))
- **deps:** Adopt tooling-configs 0.10 and its comment rule ([#86](https://github.com/AntelopeJS/mollie/pull/86))
- **deps:** Update dependency oxlint-tsgolint to v7.0.2008 ([#87](https://github.com/AntelopeJS/mollie/pull/87))
- **deps:** Update dependency playwright to v1.65.1 ([#88](https://github.com/AntelopeJS/mollie/pull/88))
- **deps:** Update dependency rimraf to v6.1.4 ([#90](https://github.com/AntelopeJS/mollie/pull/90))
- **deps:** Update antelopejs tooling configs ([#91](https://github.com/AntelopeJS/mollie/pull/91))
- **deps:** Update dependency @antelopejs/core to ~1.24.0 ([#92](https://github.com/AntelopeJS/mollie/pull/92))
- **deps:** Update dependency eslint-plugin-perfectionist to v5.14.0 ([#93](https://github.com/AntelopeJS/mollie/pull/93))
- **deps:** Update dependency @antelopejs/core to v1.24.9 ([#94](https://github.com/AntelopeJS/mollie/pull/94))
- **deps:** Update dependency @antelopejs/core to v1.24.12 ([#101](https://github.com/AntelopeJS/mollie/pull/101))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.10.16 ([#97](https://github.com/AntelopeJS/mollie/pull/97))
- **deps:** Update non-major dependencies ([#98](https://github.com/AntelopeJS/mollie/pull/98))
- **deps:** Update dependency @types/node to ^22.20.7 ([#103](https://github.com/AntelopeJS/mollie/pull/103))
- **deps:** Update dependency release-it to v21 ([#105](https://github.com/AntelopeJS/mollie/pull/105))
- **deps:** Update dependency @antelopejs/tooling-configs to v0.10.19 ([#102](https://github.com/AntelopeJS/mollie/pull/102))
- **deps:** Update antelopejs packages ([#106](https://github.com/AntelopeJS/mollie/pull/106))
- **deps:** Update antelopejs packages ([#111](https://github.com/AntelopeJS/mollie/pull/111))

### ✅ Tests

- **payment:** Fail every mandate read of the wait in the failed-read test ([#108](https://github.com/AntelopeJS/mollie/pull/108))
- **payment:** Set the budget before each read of the failed-read wait test ([#109](https://github.com/AntelopeJS/mollie/pull/109))

### 🤖 CI

- Re-sync the AntelopeJS pack for the release app ([#80](https://github.com/AntelopeJS/mollie/pull/80))
- Stop forwarding the retired RELEASE_GITHUB_TOKEN ([#81](https://github.com/AntelopeJS/mollie/pull/81))

### ❤️ Contributors

- Antony Rizzitelli

## v0.1.2

[compare changes](https://github.com/AntelopeJS/mollie/compare/v0.1.1...v0.1.2)

### 🩹 Fixes

- **test:** Read the hosted page language from the session's own payment request ([#77](https://github.com/AntelopeJS/mollie/pull/77))

### 📦 Build

- Move to @antelopejs/tooling-configs 0.8 and the three-tier CI ([#74](https://github.com/AntelopeJS/mollie/pull/74))
- **ci:** Move to the trunk CI with the merge queue ([#76](https://github.com/AntelopeJS/mollie/pull/76))

### ✅ Tests

- Find the manual-capture session's own payment request by reference ([#78](https://github.com/AntelopeJS/mollie/pull/78))

### ❤️ Contributors

- Antony Rizzitelli

## v0.1.1

[compare changes](https://github.com/AntelopeJS/mollie/compare/v0.1.0...v0.1.1)

### 🔥 Performance

- **test:** Stop every saved card waiting out the stand-in's mandate lag ([#68](https://github.com/AntelopeJS/mollie/pull/68))

### 🩹 Fixes

- **payment:** Remember a mandate wait that ended on a read cut at the deadline ([#71](https://github.com/AntelopeJS/mollie/pull/71))

### 📖 Documentation

- **readme:** Adopt the AntelopeJS framework README style ([#67](https://github.com/AntelopeJS/mollie/pull/67))
- **readme:** Link the Docs badge to the payment interface docs ([#69](https://github.com/AntelopeJS/mollie/pull/69))

### 📦 Build

- **deps:** Cap @antelopejs ranges below the next minor ([#72](https://github.com/AntelopeJS/mollie/pull/72))

### 🤖 CI

- Run CI on Windows beside Linux ([#70](https://github.com/AntelopeJS/mollie/pull/70))

### ❤️ Contributors

- Antony Rizzitelli ([@Upd4ting](http://github.com/Upd4ting))

## v0.1.0


### 🚀 Enhancements

- Mollie implementation of the payment and subscriptions interfaces ([ef5dfaf](https://github.com/AntelopeJS/mollie/commit/ef5dfaf))

### 🔥 Performance

- **verify:** Wait for the webhook delivery instead of a fixed pause ([#37](https://github.com/AntelopeJS/mollie/pull/37))
- **webhooks:** Read a renewal's subscription once per delivery ([#47](https://github.com/AntelopeJS/mollie/pull/47))
- **payment:** Read a payment and its earlier captures or refunds together ([#48](https://github.com/AntelopeJS/mollie/pull/48))

### 🩹 Fixes

- Convert amounts by Mollie's currency table, not the runtime's ([9e306bd](https://github.com/AntelopeJS/mollie/commit/9e306bd))
- Replay captures and refunds by their key, keep early ends, keep foreign customer metadata ([eedbca1](https://github.com/AntelopeJS/mollie/commit/eedbca1))
- **verify:** Cover every file a feature's journeys reach ([#38](https://github.com/AntelopeJS/mollie/pull/38))
- **subscriptions:** Cancel a refused subscription at Mollie when its replay finds it active ([#43](https://github.com/AntelopeJS/mollie/pull/43))
- **test:** Drive Mollie's card form with Playwright in live runs ([#44](https://github.com/AntelopeJS/mollie/pull/44))
- **subscriptions:** Keep the anchor's day when Mollie reports a clamped next payment date ([#49](https://github.com/AntelopeJS/mollie/pull/49))
- **subscriptions:** Keep both early ends when two now-cancellations of one customer overlap ([#52](https://github.com/AntelopeJS/mollie/pull/52))
- **subscriptions:** Keep showing a refused subscription until Mollie has ended it ([#53](https://github.com/AntelopeJS/mollie/pull/53))
- **subscriptions:** Stop a concurrent replay from refusing a subscription another call returned ([#54](https://github.com/AntelopeJS/mollie/pull/54))
- **payment:** Report a deleted customer as not found ([#56](https://github.com/AntelopeJS/mollie/pull/56))
- **payment:** Follow Mollie's capture until it settles and refuse a second one ([#59](https://github.com/AntelopeJS/mollie/pull/59))
- **payment:** Wait for a saved card's mandate to turn valid once its payment is paid ([#57](https://github.com/AntelopeJS/mollie/pull/57))
- **payment:** Read a payment's refunded amount from its settled refunds ([#58](https://github.com/AntelopeJS/mollie/pull/58))
- **subscriptions:** Read an early end stored in the first release's shape ([#61](https://github.com/AntelopeJS/mollie/pull/61))
- **subscriptions:** Read a stored interval the module could not have written as the one Mollie bills ([#63](https://github.com/AntelopeJS/mollie/pull/63))
- **subscriptions:** Keep a customer's metadata when an early end is recorded ([#62](https://github.com/AntelopeJS/mollie/pull/62))
- **subscriptions:** Keep room in a subscription's metadata to cancel it ([#65](https://github.com/AntelopeJS/mollie/pull/65))

### 💅 Refactors

- Clean the repo with the guardrail pack ([#5](https://github.com/AntelopeJS/mollie/pull/5))
- Build defined fields and own subscriptions from narrowed values ([#11](https://github.com/AntelopeJS/mollie/pull/11))

### 📖 Documentation

- README, docs, skill, and the sources behind the stand-in ([d14ff78](https://github.com/AntelopeJS/mollie/commit/d14ff78))
- Replays of captures and refunds, forwarded renewal metadata, early-end records ([d2eab27](https://github.com/AntelopeJS/mollie/commit/d2eab27))
- The room early-end records take on a customer ([33bf31d](https://github.com/AntelopeJS/mollie/commit/33bf31d))
- A reused refund or capture key returns the earlier result ([37c7962](https://github.com/AntelopeJS/mollie/commit/37c7962))
- **agents:** Simplify repository guidance ([#2](https://github.com/AntelopeJS/mollie/pull/2))
- **github:** Send questions and ideas to Discord ([#27](https://github.com/AntelopeJS/mollie/pull/27))
- **payment:** Describe how a checkout locale sets the hosted page language ([#41](https://github.com/AntelopeJS/mollie/pull/41))
- Name the subscription metadata the module writes and the hosted hold status ([#55](https://github.com/AntelopeJS/mollie/pull/55))

### 📦 Build

- **deps:** Adopt @antelopejs/interface-payment 0.1.0 ([#8](https://github.com/AntelopeJS/mollie/pull/8))
- **deps:** Adopt @antelopejs/interface-subscriptions 0.1.0 ([#9](https://github.com/AntelopeJS/mollie/pull/9))
- **deps:** Bump @antelopejs/tooling-configs to 0.2.17 ([#14](https://github.com/AntelopeJS/mollie/pull/14))
- **deps:** Bump @antelopejs packages to the 2026-11-06 releases ([#35](https://github.com/AntelopeJS/mollie/pull/35))
- **deps:** Bump @antelopejs/tooling-configs to 0.3.4 ([#36](https://github.com/AntelopeJS/mollie/pull/36))
- **deps:** Bump @antelopejs/tooling-configs to 0.4.0 ([#39](https://github.com/AntelopeJS/mollie/pull/39))
- **deps:** Bump @antelopejs/tooling-configs to 0.5.0 ([#40](https://github.com/AntelopeJS/mollie/pull/40))
- **deps:** Bump @antelopejs/tooling-configs to 0.5.1 ([#42](https://github.com/AntelopeJS/mollie/pull/42))

### 🏡 Chore

- Adopt the guardrail pack and depend on published interfaces ([#3](https://github.com/AntelopeJS/mollie/pull/3))
- Configure Renovate with the shared preset ([#4](https://github.com/AntelopeJS/mollie/pull/4))
- Land the cleanup campaign on main ([#31](https://github.com/AntelopeJS/mollie/pull/31))
- **verify:** Remove seeded runs from the verification skill ([#32](https://github.com/AntelopeJS/mollie/pull/32))
- **ci:** Remove the weekly mutation caller ([#33](https://github.com/AntelopeJS/mollie/pull/33))
- **release:** Prepare the package for its first public release ([#66](https://github.com/AntelopeJS/mollie/pull/66))

### ✅ Tests

- **verify:** Assert what each verify journey claims ([#45](https://github.com/AntelopeJS/mollie/pull/45))
- **verify:** Run the verify journeys against Mollie's test mode ([#51](https://github.com/AntelopeJS/mollie/pull/51))
- **formal:** Check the Europe/Amsterdam calendar with generated dates ([#46](https://github.com/AntelopeJS/mollie/pull/46))
- **formal:** Model-check subscription creation and cancellation ([#50](https://github.com/AntelopeJS/mollie/pull/50))
- **formal:** Check the metadata round trip and every shape since the first release ([#60](https://github.com/AntelopeJS/mollie/pull/60))
- **formal:** Record that a subscription created with long metadata cannot be cancelled ([#64](https://github.com/AntelopeJS/mollie/pull/64))

### 🤖 CI

- Call ci-node.yml@v1 ([#34](https://github.com/AntelopeJS/mollie/pull/34))

### ❤️ Contributors

- Antony Rizzitelli ([@Upd4ting](http://github.com/Upd4ting))
- Thomasims <thomas@antelopejs.com>


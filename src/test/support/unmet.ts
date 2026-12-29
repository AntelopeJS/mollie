import {
  AddPeriods,
  DateOf,
  StartOf,
} from "../../implementations/subscriptions/calendar";
import { Lookup } from "../../mollie/fields";
import "./relay";

const CHARGES = "(requires ANTELOPE_PAYMENT_TEST_METHOD)";
const DECLINES = "(requires ANTELOPE_PAYMENT_TEST_METHOD_DECLINED)";

const DAY_MS = 24 * 60 * 60 * 1000;
const SHORTEST_MONTH_DAYS = 28;

function monthIsShorterThanTheSuiteAllows(now: number): boolean {
  const today = DateOf(now);
  const next = AddPeriods(today, { interval: "month", count: 1 }, 1);
  return StartOf(next) - StartOf(today) < SHORTEST_MONTH_DAYS * DAY_MS;
}

function sometimesUnmet(title: string, now: number): string | undefined {
  const isMonthLength =
    title ===
    `creating a subscription ${CHARGES} charges the first period at once and reports it active`;
  if (!isMonthLength || !monthIsShorterThanTheSuiteAllows(now))
    return undefined;
  const lasts = SHORTEST_MONTH_DAYS;
  return `the month from today has ${lasts} dates and crosses the spring clock change in Europe/Amsterdam, so the period between two Mollie dates is an hour short of the ${lasts} days of exactly 24 hours the suite requires`;
}

const UNMET = {
  [`direct payments ${CHARGES} saves a method against a customer and lists it back`]:
    "the suite charges one test token for a brand-new customer; a Mollie saved method is a mandate that belongs to one customer and cannot be charged for another",
  [`authorize and capture ${CHARGES} authorizes without capturing, then captures in part`]:
    "Mollie creates an off-session payment open and authorizes it later (in test mode, when the test-mode page is submitted); the suite reads `authorized` from the creating call",
  [`authorize and capture ${CHARGES} releases an authorization on cancel`]:
    "as above: the authorization does not exist yet when the creating call returns",
  [`declines ${DECLINES} resolves a decline instead of throwing`]:
    "Mollie reports a declined off-session payment later, not in the creating call's response; the suite reads `failed` from the creating call",
} satisfies Record<string, string>;

beforeEach(function () {
  const title = this.currentTest?.fullTitle() ?? "";
  const reason = Lookup(UNMET, title) ?? sometimesUnmet(title, Date.now());
  if (!reason) return;
  process.stderr.write(
    `      not met by Mollie: ${title}\n        ${reason}\n`,
  );
  this.skip();
});

import { IsMolliePayment } from "../../mollie/resources";
import {
  type CheckoutSession,
  type CheckoutSessionRequest,
  PaymentError,
  type PaymentLocale,
} from "@antelopejs/interface-payment";

import { Translating, TranslatingNamed } from "./errors";
import { CaptureInFlight, ReadPayment } from "./payments";
import { GetAccount } from "../../accounts";
import { DefinedFields, Lookup } from "../../mollie/fields";
import { ToMollieAmount } from "../../mollie/amounts";
import { WriteMetadata } from "../../mollie/metadata";
import { MANUAL_CAPTURE_METHODS } from "./instruments";
import type { MollieCapture, MolliePayment } from "../../mollie/types";
import { CheckoutUrl, ToPaymentStatus } from "./mapping";

const SESSION_ENTITY = "checkout session";

/** The Mollie locale for each supported language, plus `en-GB` which Mollie offers directly. */
const MOLLIE_LOCALE = {
  "en-GB": "en_GB",
  cs: "cs_CZ",
  da: "da_DK",
  de: "de_DE",
  el: "el_GR",
  en: "en_US",
  es: "es_ES",
  fi: "fi_FI",
  fr: "fr_FR",
  hu: "hu_HU",
  it: "it_IT",
  lt: "lt_LT",
  lv: "lv_LV",
  nb: "nb_NO",
  nl: "nl_NL",
  pl: "pl_PL",
  pt: "pt_PT",
  sk: "sk_SK",
  sl: "sl_SI",
  sv: "sv_SE",
  tr: "tr_TR",
};

function toMollieLocale(locale?: PaymentLocale): string | undefined {
  if (!locale) return undefined;
  return (
    Lookup(MOLLIE_LOCALE, locale) ?? Lookup(MOLLIE_LOCALE, locale.split("-")[0])
  );
}

function toSession(
  payment: MolliePayment,
  capture?: MollieCapture,
): CheckoutSession {
  const redirectUrl = CheckoutUrl(payment);
  return {
    id: payment.id,
    redirectUrl: redirectUrl ?? "",
    status: ToPaymentStatus(payment, capture),
    payment: payment.id,
    ...DefinedFields({
      expiresAt: payment.expiresAt ? Date.parse(payment.expiresAt) : undefined,
    }),
  };
}

function sessionBody(request: CheckoutSessionRequest) {
  const locale = toMollieLocale(request.locale);
  return {
    amount: ToMollieAmount(request.amount),
    description: request.description ?? request.reference,
    redirectUrl: request.successUrl,
    cancelUrl: request.cancelUrl,
    sequenceType: request.savePaymentMethod ? "first" : "oneoff",
    metadata: WriteMetadata({ reference: request.reference }, request.metadata),
    ...DefinedFields({
      customerId: request.customer,
      captureMode: request.authorizeOnly ? "manual" : undefined,
      method: request.authorizeOnly ? MANUAL_CAPTURE_METHODS : undefined,
      locale,
    }),
  };
}

export async function CreateCheckoutSession(
  request: CheckoutSessionRequest,
  idempotencyKey: string,
  provider?: string,
): Promise<CheckoutSession> {
  if (request.savePaymentMethod && !request.customer) {
    throw new PaymentError("savePaymentMethod requires a customer");
  }
  const account = GetAccount(provider);
  return TranslatingNamed({ customer: request.customer }, async () =>
    toSession(
      await account.client.request(
        {
          method: "POST",
          path: "/payments",
          body: {
            ...sessionBody(request),
            ...DefinedFields({ webhookUrl: account.webhookUrl }),
          },
          idempotencyKey,
        },
        IsMolliePayment,
      ),
    ),
  );
}

export async function GetCheckoutSession(
  id: string,
  provider?: string,
): Promise<CheckoutSession> {
  const account = GetAccount(provider);
  const payment = await ReadPayment(account, id, SESSION_ENTITY);
  return Translating(id, SESSION_ENTITY, async () =>
    toSession(payment, await CaptureInFlight(account, payment)),
  );
}

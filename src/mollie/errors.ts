export interface MollieErrorBody {
  status?: number;
  title?: string;
  detail?: string;
  field?: string;
}

const UNREACHABLE = 0;
const NOT_FOUND = 404;
const GONE = 410;

export class MollieApiError extends Error {
  readonly status: number;
  readonly title?: string;
  readonly field?: string;

  constructor(status: number, body: MollieErrorBody) {
    super(body.detail ?? body.title ?? `Mollie answered ${status}`);
    this.name = "MollieApiError";
    this.status = status;
    this.title = body.title;
    this.field = body.field;
  }

  static unreachable(cause: unknown): MollieApiError {
    const reason = cause instanceof Error ? cause.message : String(cause);
    return new MollieApiError(UNREACHABLE, {
      detail: `Mollie could not be reached: ${reason}`,
    });
  }

  /** Mollie answers 404 for a record it never had, and 410 for a deleted customer or a revoked mandate. */
  get isNotFound(): boolean {
    return this.status === NOT_FOUND || this.isGone;
  }

  /** Mollie had the record and no longer does. Without a `field`, the answer does not say which record. */
  get isGone(): boolean {
    return this.status === GONE;
  }

  /** Mollie blames the request's customer, by an error on the `customerId` field. */
  get refersToCustomer(): boolean {
    return this.field === "customerId";
  }

  get providerCode(): string {
    return this.field ? `${this.status}:${this.field}` : String(this.status);
  }
}

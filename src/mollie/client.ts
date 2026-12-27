import { MollieApiError } from "./errors";
import { DefinedFields } from "./fields";
import {
  type Guard,
  IsText,
  ListOf,
  Nullable,
  ObjectWith,
  Optional,
  RecordOf,
} from "./guards";
import { ParseJson } from "./json";
import { IsJsonObject, IsJsonString } from "./metadata";
import type { JsonValue } from "./types";

const LIVE_API_URL = "https://api.mollie.com";

const API_VERSION_PATH = "/v2";
const REQUEST_TIMEOUT_MS = 30_000;
const USER_AGENT = "antelopejs-mollie";
const IDEMPOTENT_METHODS = new Set(["POST"]);

type HttpMethod = "DELETE" | "GET" | "PATCH" | "POST";

export interface MollieRequest {
  method: HttpMethod;
  path: string;
  body?: object;
  idempotencyKey?: string;
  query?: Record<string, string>;
  /** Ends the request early, on top of the client's own timeout. */
  signal?: AbortSignal;
}

export interface MollieClientOptions {
  apiKey: string;
  apiUrl?: string;
}

interface Answer {
  ok: boolean;
  status: number;
  text: string;
}

interface HalLink {
  href: string;
}

const IsHalLink = ObjectWith<HalLink>({ href: IsText });

interface ListLinks {
  next?: HalLink | null;
}

interface ListPage<T> {
  _embedded?: Record<string, T[]>;
  _links?: ListLinks;
}

export class MollieClient {
  private readonly apiKey: string;
  private readonly apiUrl: string;

  constructor(options: MollieClientOptions) {
    this.apiKey = options.apiKey;
    this.apiUrl = (options.apiUrl ?? LIVE_API_URL).replace(/\/+$/, "");
  }

  async request<T>(request: MollieRequest, isAnswer: Guard<T>): Promise<T> {
    const { ok, status, text } = await this.send(request);
    if (!ok) {
      throw errorOf(status, text);
    }
    const body = parsedJson(text);
    if (body === undefined) {
      throw new MollieApiError(status, {
        detail: `Mollie answered ${status} without a JSON body`,
      });
    }
    if (!isAnswer(body)) {
      throw new MollieApiError(status, {
        detail: `Mollie answered ${status} with JSON that is not the resource asked for`,
      });
    }
    return body;
  }

  async execute(request: MollieRequest): Promise<void> {
    const { ok, status, text } = await this.send(request);
    if (!ok) {
      throw errorOf(status, text);
    }
  }

  async list<T>(
    path: string,
    resource: string,
    isItem: Guard<T>,
    signal?: AbortSignal,
  ): Promise<T[]> {
    const isPage = ObjectWith<ListPage<T>>({
      _embedded: Optional(RecordOf(ListOf(isItem))),
      _links: Optional(ObjectWith<ListLinks>({ next: Nullable(IsHalLink) })),
    });
    const items: T[] = [];
    let next: string | undefined = `${API_VERSION_PATH}${path}`;
    while (next) {
      const page = await this.request(
        { method: "GET", path: next, ...DefinedFields({ signal }) },
        isPage,
      );
      const embedded = page._embedded;
      if (embedded && Object.hasOwn(embedded, resource)) {
        items.push(...embedded[resource]);
      }
      next = this.relativeLink(page._links?.next?.href);
    }
    return items;
  }

  /**
   * Sends the request and reads the whole answer. A connection lost or timed
   * out while the body arrives rejects like one that never opened.
   */
  private async send(request: MollieRequest): Promise<Answer> {
    try {
      const response = await fetch(this.url(request), {
        method: request.method,
        headers: this.headers(request),
        body: request.body ? JSON.stringify(request.body) : undefined,
        signal: AbortSignal.any([
          AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          ...(request.signal ? [request.signal] : []),
        ]),
      });
      return {
        ok: response.ok,
        status: response.status,
        text: await response.text(),
      };
    } catch (error) {
      throw MollieApiError.unreachable(error);
    }
  }

  /** The link's path below `apiUrl`, whose own path `url` adds back. */
  private relativeLink(href: string | undefined): string | undefined {
    if (!href) {
      return undefined;
    }
    const { pathname, search } = new URL(href);
    const base = new URL(this.apiUrl).pathname;
    const isUnderBase = pathname.startsWith(`${base}${API_VERSION_PATH}/`);
    return `${isUnderBase ? pathname.slice(base.length) : pathname}${search}`;
  }

  private url(request: MollieRequest): string {
    const path = request.path.startsWith(API_VERSION_PATH)
      ? request.path
      : `${API_VERSION_PATH}${request.path}`;
    const query = new URLSearchParams(request.query ?? {}).toString();
    return `${this.apiUrl}${path}${query ? `?${query}` : ""}`;
  }

  private headers(request: MollieRequest) {
    return {
      Accept: "application/hal+json",
      Authorization: `Bearer ${this.apiKey}`,
      "User-Agent": USER_AGENT,
      ...DefinedFields({
        "Content-Type": request.body ? "application/json" : undefined,
        "Idempotency-Key":
          request.idempotencyKey && IDEMPOTENT_METHODS.has(request.method)
            ? request.idempotencyKey
            : undefined,
      }),
    };
  }
}

function parsedJson(text: string): JsonValue | undefined {
  if (!text) {
    return undefined;
  }
  try {
    return ParseJson(text);
  } catch {
    return undefined;
  }
}

function textField(
  body: JsonValue,
  key: "detail" | "field" | "title",
): string | undefined {
  if (!IsJsonObject(body)) {
    return undefined;
  }
  const value = body[key];
  return IsJsonString(value) ? value : undefined;
}

function errorOf(status: number, text: string): MollieApiError {
  const body = parsedJson(text);
  if (body === undefined) {
    return new MollieApiError(
      status,
      DefinedFields({ detail: text || undefined }),
    );
  }
  return new MollieApiError(
    status,
    DefinedFields({
      title: textField(body, "title"),
      detail: textField(body, "detail"),
      field: textField(body, "field"),
    }),
  );
}

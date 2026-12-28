import assert from "node:assert/strict";
import { createServer, type RequestListener, type Server } from "node:http";

import { MollieClient } from "../mollie/client";
import { MollieApiError } from "../mollie/errors";
import { IsMollieMandate, IsMolliePayment } from "../mollie/resources";
import { Rejected } from "./support/helpers";
import { IsTcpAddress } from "./stand-in/server";

interface Answer {
  status: number;
  body: string;
}

const READ = { method: "GET", path: "/payments/tr_abcdefghij" } as const;

describe("[mollie] client, on answers Mollie does not document", () => {
  let next: Answer = { status: 200, body: "{}" };
  let server: Server | undefined;
  let client: MollieClient;

  before(async () => {
    const listening = createServer((_message, response) => {
      response.writeHead(next.status);
      response.end(next.body);
    });
    server = listening;
    await new Promise<void>((resolve) =>
      listening.listen(0, "127.0.0.1", resolve),
    );
    const address = listening.address();
    if (!IsTcpAddress(address)) throw new Error("not listening on TCP");
    client = new MollieClient({
      apiKey: "test_client",
      apiUrl: `http://127.0.0.1:${address.port}`,
    });
  });

  after(async () => {
    const listening = server;
    if (!listening) return;
    listening.closeAllConnections();
    await new Promise<void>((resolve) => listening.close(() => resolve()));
  });

  function refusal(answer: Answer): Promise<MollieApiError> {
    next = answer;
    return Rejected(client.request(READ, IsMolliePayment), MollieApiError);
  }

  it("reports a JSON null error body as Mollie's error status", async () => {
    const error = await refusal({ status: 500, body: "null" });
    assert.equal(error.status, 500);
    assert.equal(error.message, "Mollie answered 500");
  });

  it("reads the error fields only when they are text", async () => {
    const error = await refusal({
      status: 422,
      body: '{"title":"Unprocessable Entity","detail":{"x":1},"field":42}',
    });
    assert.equal(error.message, "Unprocessable Entity");
    assert.equal(error.providerCode, "422");
  });

  it("refuses a successful answer that is not JSON", async () => {
    const error = await refusal({ status: 200, body: "<html>x</html>" });
    assert.equal(error.status, 200);
  });

  it("refuses an empty successful answer where a resource is expected", async () => {
    assert.equal((await refusal({ status: 200, body: "" })).status, 200);
    assert.equal((await refusal({ status: 204, body: "" })).status, 204);
  });

  it("carries out a call whose answer has no use: a 204, a 202 or a 200 that echoes what it changed", async () => {
    next = { status: 204, body: "" };
    assert.equal(
      await client.execute({
        method: "DELETE",
        path: "/customers/cst_abcdefghij",
      }),
      undefined,
    );
    next = { status: 202, body: "" };
    assert.equal(
      await client.execute({
        method: "POST",
        path: "/payments/tr_abcdefghij/release-authorization",
        body: {},
      }),
      undefined,
    );
    next = { status: 200, body: '{"resource":"payment"}' };
    assert.equal(
      await client.execute({
        method: "DELETE",
        path: "/payments/tr_abcdefghij",
      }),
      undefined,
    );
    next = { status: 404, body: '{"title":"Not Found"}' };
    const error = await Rejected(
      client.execute({ method: "DELETE", path: "/payments/tr_abcdefghij" }),
      MollieApiError,
    );
    assert.equal(error.isNotFound, true);
  });

  it("refuses a JSON answer that is not the resource asked for", async () => {
    next = {
      status: 200,
      body: '{"resource":"payment","id":"tr_abcdefghij","status":"paid"}',
    };
    const error = await Rejected(
      client.request(READ, IsMolliePayment),
      MollieApiError,
    );
    assert.equal(error.status, 200);
  });

  it("refuses a listing whose items are not the resource asked for", async () => {
    next = {
      status: 200,
      body: '{"_embedded":{"mandates":[{"resource":"mandate","id":"mdt_abcdefghij"}]}}',
    };
    const error = await Rejected(
      client.list(
        "/customers/cst_abcdefghij/mandates",
        "mandates",
        IsMollieMandate,
      ),
      MollieApiError,
    );
    assert.equal(error.status, 200);
  });
});

/** Runs `work` against a server on a free port that answers with `answer`. */
async function serving(
  answer: RequestListener,
  work: (origin: string) => Promise<void>,
): Promise<void> {
  const server = createServer(answer);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!IsTcpAddress(address)) throw new Error("not listening on TCP");
  try {
    await work(`http://127.0.0.1:${address.port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("[mollie] client, between it and Mollie", () => {
  it("calls Mollie's own API when no apiUrl is configured", async () => {
    const real = globalThis.fetch;
    const called: string[] = [];
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (!url.endsWith(READ.path)) return real(input, init);
      called.push(url);
      return Response.json({});
    };
    try {
      await new MollieClient({ apiKey: "test_client" }).execute(READ);
    } finally {
      globalThis.fetch = real;
    }
    assert.deepEqual(called, [
      "https://api.mollie.com/v2/payments/tr_abcdefghij",
    ]);
  });

  it("reports a connection lost while the answer arrives as Mollie unreachable", async () => {
    const cutShort: RequestListener = (_message, response) => {
      response.writeHead(200, { "content-length": "100" });
      response.write('{"resource":', () => response.destroy());
    };
    await serving(cutShort, async (apiUrl) => {
      const client = new MollieClient({ apiKey: "test_client", apiUrl });
      for (const call of [
        () => client.request(READ, IsMolliePayment),
        () => client.execute({ method: "DELETE", path: READ.path }),
      ]) {
        assert.equal((await Rejected(call(), MollieApiError)).status, 0);
      }
    });
  });

  for (const base of ["/proxy", ""]) {
    it(`reads the second page under an apiUrl with a path when its link starts with "${base}/v2"`, async () => {
      const paths: (string | undefined)[] = [];
      const twoPages: RequestListener = (message, response) => {
        paths.push(message.url);
        const href = `https://api.mollie.com${base}/v2/mandates?from=2`;
        const isFirst = paths.length === 1;
        response.end(
          JSON.stringify(isFirst ? { _links: { next: { href } } } : {}),
        );
      };
      await serving(twoPages, async (origin) => {
        const client = new MollieClient({
          apiKey: "test_client",
          apiUrl: `${origin}/proxy`,
        });
        await client.list("/mandates", "mandates", IsMollieMandate);
      });
      assert.deepEqual(paths, [
        "/proxy/v2/mandates",
        "/proxy/v2/mandates?from=2",
      ]);
    });
  }
});

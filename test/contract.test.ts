import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import {
  channelsBaseUrl,
  mcpBaseUrl,
  notifyBaseUrl,
  requireServiceToken,
  serviceHeaders,
  serviceJson,
  serviceToken,
  shippingBaseUrl,
  shopBaseUrl,
  warehouseBaseUrl,
} from "../src/index.ts";

function withEnv(vars: Record<string, string | undefined>, fn: () => void | Promise<void>) {
  const previous: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(vars)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });
}

test("service token headers include the shared secret when it is set", async () => {
  await withEnv({ SERVICE_TOKEN: "ci-service-token" }, () => {
    assert.equal(serviceToken(), "ci-service-token");
    assert.deepEqual(serviceHeaders(), {
      "content-type": "application/json",
      "x-service-token": "ci-service-token",
    });
  });
});

test("requireServiceToken rejects a missing or wrong token", async () => {
  await withEnv({ SERVICE_TOKEN: "expected" }, () => {
    assert.throws(
      () => requireServiceToken({ headers: { get: () => null } }),
      /service token/,
    );
    assert.throws(
      () => requireServiceToken({ headers: { get: () => "wrong" } }),
      /service token/,
    );
    requireServiceToken({ headers: { get: () => "expected" } });
  });
});

const request = (token: string | null) => ({ headers: { get: () => token } });

test("requireServiceToken allows an unset token only in local development", async () => {
  await withEnv({ SERVICE_TOKEN: undefined, NODE_ENV: undefined, RENDER: undefined }, () => {
    requireServiceToken(request(null));
  });
});

test("requireServiceToken refuses every request when a deployed service has no token", async () => {
  for (const deployed of [
    { NODE_ENV: "production", RENDER: undefined },
    { NODE_ENV: undefined, RENDER: "true" },
  ]) {
    for (const token of [undefined, "", "   "]) {
      await withEnv({ ...deployed, SERVICE_TOKEN: token, SERVICE_TOKEN_PREVIOUS: undefined }, () => {
        assert.throws(() => requireServiceToken(request(null)), /service token/);
        assert.throws(() => requireServiceToken(request("")), /service token/);
        assert.throws(() => requireServiceToken(request("anything")), /service token/);
      });
    }
  }
});

test("requireServiceToken accepts the previous token while tokens are rotated", async () => {
  await withEnv({ SERVICE_TOKEN: "new", SERVICE_TOKEN_PREVIOUS: "old" }, () => {
    requireServiceToken(request("new"));
    requireServiceToken(request("old"));
    assert.throws(() => requireServiceToken(request("older")), /service token/);
    assert.throws(() => requireServiceToken(request(null)), /service token/);
    assert.equal((serviceHeaders() as Record<string, string>)["x-service-token"], "new");
  });
  await withEnv({ SERVICE_TOKEN: "new", SERVICE_TOKEN_PREVIOUS: "" }, () => {
    assert.throws(() => requireServiceToken(request("")), /service token/);
    assert.throws(() => requireServiceToken(request("old")), /service token/);
  });
});

test("a refusal never repeats a token", async () => {
  await withEnv({ SERVICE_TOKEN: "secret-value" }, () => {
    assert.throws(
      () => requireServiceToken(request("guessed-value")),
      (error: Error) => !/secret-value|guessed-value/.test(error.message),
    );
  });
});

test("base URLs strip a trailing slash and use local defaults", async () => {
  await withEnv(
    {
      WAREHOUSE_URL: "http://warehouse.example/",
      NOTIFY_URL: undefined,
      CHANNELS_URL: undefined,
      SHIPPING_URL: undefined,
      MCP_URL: undefined,
      SHOP_URL: undefined,
      NEXT_PUBLIC_SHOP_URL: undefined,
    },
    () => {
      assert.equal(warehouseBaseUrl(), "http://warehouse.example");
      assert.equal(notifyBaseUrl(), "http://127.0.0.1:3010");
      assert.equal(channelsBaseUrl(), "http://127.0.0.1:3011");
      assert.equal(shippingBaseUrl(), "http://127.0.0.1:3012");
      assert.equal(mcpBaseUrl(), "http://127.0.0.1:3013");
      assert.equal(shopBaseUrl(), "http://127.0.0.1:3001");
    },
  );
});

test("serviceJson sends the service token and throws the remote error", async () => {
  const server = createServer((req, res) => {
    if (req.headers["x-service-token"] !== "ci-service-token") {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid or missing service token" }));
      return;
    }
    if (req.url === "/ok") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "warehouse failed" }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no port");
  const base = `http://127.0.0.1:${address.port}`;
  try {
    await withEnv({ SERVICE_TOKEN: "ci-service-token" }, async () => {
      const ok = await serviceJson<{ ok: boolean }>(`${base}/ok`);
      assert.equal(ok.ok, true);
      await assert.rejects(() => serviceJson(`${base}/fail`), /warehouse failed/);
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});

import { strict as assert } from "node:assert";
import { assetContentResponse } from "../lib/asset-response";

async function main() {
  const originalFetch = globalThis.fetch;
  try {
    const secure = await assetContentResponse("https://storage.example/image");
    assert.equal(secure.status, 307);
    assert.equal(
      secure.headers.get("location"),
      "https://storage.example/image",
    );
    const image = new Uint8Array([137, 80, 78, 71]);
    globalThis.fetch = async (_input, options) => {
      assert.equal(options?.redirect, "error");
      return new Response(image, {
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": 'attachment; filename="ai-canvas.png"',
        },
      });
    };
    const proxied = await assetContentResponse("http://storage.example/image");
    assert.equal(proxied.status, 200);
    assert.equal(proxied.headers.get("location"), null);
    assert.equal(proxied.headers.get("content-type"), "image/png");
    assert.equal(proxied.headers.get("cache-control"), "private, no-store");
    assert.match(proxied.headers.get("content-disposition")!, /attachment/);
    assert.deepEqual(new Uint8Array(await proxied.arrayBuffer()), image);
    globalThis.fetch = async () => new Response(null, { status: 403 });
    await assert.rejects(assetContentResponse("http://storage.example/image"), {
      status: 502,
    });
    console.log(
      "PASS HTTPS redirect, HTTP image streaming, download and storage failure",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
}
void main();

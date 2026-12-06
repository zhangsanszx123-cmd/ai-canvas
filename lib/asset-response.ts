import "server-only";
import { HttpError } from "./http";

// Only pass URLs signed by our storage module, after resource authorization.
export async function assetContentResponse(signedUrl: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (new URL(signedUrl).protocol === "https:") {
    headers.set("Location", signedUrl);
    return new Response(null, { status: 307, headers });
  }
  // HTTPS pages cannot display redirects to HTTP storage (mixed content).
  const upstream = await fetch(signedUrl, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(60_000),
  });
  if (!upstream.ok || !upstream.body)
    throw new HttpError(502, "图片暂时无法读取，请稍后重试");
  for (const name of [
    "Content-Type",
    "Content-Length",
    "Content-Disposition",
  ]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(upstream.body, { headers });
}

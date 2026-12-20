import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    return Response.json({ available: false });
  const wasm = new URL(request.url).searchParams.has("wasm");
  const file = wasm
    ? join(process.cwd(), "node_modules/@wllama/wllama/esm/wasm/wllama.wasm")
    : join(process.cwd(), ".models/qwen17.gguf");
  const info = await stat(file).catch(() => null);
  if (url.searchParams.has("status"))
    return Response.json({ available: info?.size === 1107409472 });
  if (!info || (!wasm && info.size !== 1107409472))
    return new Response(null, { status: 404 });
  return new Response(
    Readable.toWeb(createReadStream(file)) as ReadableStream,
    {
      headers: {
        "Content-Type": wasm ? "application/wasm" : "application/octet-stream",
        "Content-Length": String(info.size),
        "Cache-Control": "private, max-age=3600",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    },
  );
}

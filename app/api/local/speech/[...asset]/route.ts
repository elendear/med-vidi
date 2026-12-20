import { readFile } from "node:fs/promises";
import { join } from "node:path";

const assets = new Set([
  "ort-wasm-simd-threaded.jsep.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
  "transformers.min.js",
  "onnx/decoder_model_merged_quantized.onnx",
  "onnx/encoder_model_quantized.onnx",
  "config.json",
  "generation_config.json",
  "preprocessor_config.json",
  "tokenizer.json",
  "tokenizer_config.json",
]);

export async function GET(
  request: Request,
  { params }: { params: Promise<{ asset: string[] }> },
) {
  const name = (await params).asset.join("/");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(request.url).hostname,
  );
  if (!local || !assets.has(name)) return new Response(null, { status: 404 });
  const bytes = await readFile(
    join(process.cwd(), ".models/speech", name),
  ).catch(() => null);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": name.endsWith(".wasm")
        ? "application/wasm"
        : name.endsWith("js")
          ? "text/javascript"
          : name.endsWith(".json")
            ? "application/json"
            : "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

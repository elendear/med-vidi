import { createHash } from "node:crypto";
import { pipeline } from "node:stream/promises";
import { createWriteStream, createReadStream } from "node:fs";
import { mkdir, rename, stat } from "node:fs/promises";
const path = ".models/qwen17.gguf";
const url =
  "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf";
await mkdir(".models", { recursive: true });
const existing = await stat(path).catch(() => null);
if (!existing) {
  console.log("Downloading Qwen3 1.7B Q4_K_M (1.11 GB)");
  const response = await fetch(url);
  if (!response.ok) throw Error("Download failed " + response.status);
  await pipeline(response.body, createWriteStream(path + ".part"));
}
const hash = createHash("sha256");
for await (const chunk of createReadStream(existing ? path : path + ".part"))
  hash.update(chunk);
if (
  hash.digest("hex") !==
  "b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897"
)
  throw Error("Invalid model checksum");
if (!existing) await rename(path + ".part", path);
console.log("Qwen3 model verified.");

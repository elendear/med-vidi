import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { dirname } from "node:path";
const library =
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/";
const model =
  "https://huggingface.co/Xenova/whisper-tiny/resolve/5332fcc35e32a33b86612b9a57a89be7906102b1/";
const files = {
  "ort-wasm-simd-threaded.jsep.mjs":
    "CPuG7EM8eL+wMsXYSmi46OWo2BJo+jniQxQXmldnpbk=",
  "ort-wasm-simd-threaded.jsep.wasm":
    "xGZV6KlK/EUzjUyyuEBHX4jlAS1SRQmRblBQecAL+jk=",
  "transformers.min.js": "qlACtw54l5jaJj9fmcYr0+j80MEZJYpJPEDBgGSDZfo=",
  "onnx/decoder_model_merged_quantized.onnx":
    "6c0c125986b007d2e3734bec84c18bda0152071b90b87fadac6d7764499927a0",
  "onnx/encoder_model_quantized.onnx":
    "fd9d995b9dcb0520f0dbf6cf68651af639fc385f594d9d876e69ca2802dc438e",
  "config.json":
    "2b2e4e519084e0ea028b19b153f95202735a971870d6844aa26e559edd292e94",
  "generation_config.json":
    "68ac791fcb4999461a313472125042934656240ba1cba7d1c2627fcbb19ac24c",
  "preprocessor_config.json":
    "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "tokenizer.json":
    "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  "tokenizer_config.json":
    "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce",
};
// Publish only the files verified below. Never copy the local model directory.
const hosted = process.argv.includes("--hosted");
const root = "public/trace-models/v1";
await Promise.all(
  Object.entries(files).map(async ([name, expected]) => {
    const lib =
      name.endsWith(".js") || name.endsWith(".mjs") || name.endsWith(".wasm");
    const path = ".models/speech/" + name;
    const existing = await readFile(path).catch(() => null);
    let bytes = existing;
    if (!bytes) {
      const res = await fetch((lib ? library : model) + name);
      if (!res.ok) throw Error(name + " " + res.status);
      bytes = Buffer.from(await res.arrayBuffer());
    }
    const hash = createHash("sha256")
      .update(bytes)
      .digest(lib ? "base64" : "hex");
    console.log(name, hash);
    if (expected !== hash) throw Error(name + " failed verification");
    await mkdir(dirname(path), { recursive: true });
    if (!existing) await writeFile(path, bytes);
    if (hosted) {
      const target = root + "/speech/" + name;
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, bytes);
    }
  }),
);
if (hosted)
  await copyFile(
    "node_modules/@wllama/wllama/esm/wasm/wllama.wasm",
    root + "/wllama.wasm",
  );

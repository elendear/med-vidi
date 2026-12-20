// Run one transcription per worker so cancel also releases the model.
import { env, pipeline } from "/api/local/speech/transformers.min.js";
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/api/local/";
env.useBrowserCache = false;
const runtime = env.backends.onnx.wasm;
runtime.wasmPaths = self.location.origin + "/api/local/speech/";
runtime.numThreads = 1;
self.onmessage = async ({ data: { samples, language } }) => {
  try {
    const transcribe = await pipeline(
      "automatic-speech-recognition",
      "speech",
      { device: "wasm", dtype: "q8" },
    );
    self.postMessage({ ready: true });
    const result = await transcribe(samples, {
      language,
      task: "transcribe",
      return_timestamps: true,
      chunk_length_s: 25,
      stride_length_s: 4,
    });
    self.postMessage({
      chunks: result.chunks?.length
        ? result.chunks
        : [{ timestamp: [0, null], text: result.text }],
    });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};

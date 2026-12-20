// Run one transcription per worker so cancel also releases the model.
const root =
  self.location.search === "?hosted" ? "/trace-models/v1/" : "/api/local/";
self.onmessage = async ({ data: { samples, language } }) => {
  try {
    // Install the listener synchronously so the first message survives import.
    const { env, pipeline } = await import(root + "speech/transformers.min.js");
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.localModelPath = root;
    env.useBrowserCache = false;
    const runtime = env.backends.onnx.wasm;
    runtime.wasmPaths = self.location.origin + root + "speech/";
    runtime.numThreads = 1;
    const sizes = {
      "onnx/encoder_model_quantized.onnx": 10124910,
      "onnx/decoder_model_merged_quantized.onnx": 30727765,
    };
    const loaded = new Map();
    let last = -1;
    function progress({ status, file, loaded: bytes }) {
      if (!Object.hasOwn(sizes, file)) return;
      if (status === "done") loaded.set(file, sizes[file]);
      else if (status === "progress")
        loaded.set(file, Math.min(bytes, sizes[file]));
      else return;
      const percent = Math.floor(
        (100 * [...loaded.values()].reduce((a, b) => a + b, 0)) /
          Object.values(sizes).reduce((a, b) => a + b),
      );
      if (percent > last) {
        last = percent;
        self.postMessage({ progress: percent });
      }
    }
    const transcribe = await pipeline(
      "automatic-speech-recognition",
      "speech",
      { device: "wasm", dtype: "q8", progress_callback: progress },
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

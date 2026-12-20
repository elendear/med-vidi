import { afterEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";

const hash = (value: string) =>
  createHash("sha256").update(value).digest("base64");
const url = "https://models.invalid/pinned";
const loadModel = vi.fn();

async function browser() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_TRACE_HOSTED", "1");
  vi.stubGlobal("location", { origin: "https://trace.invalid" });
  vi.stubGlobal("crossOriginIsolated", false);
  vi.doMock("../features/review/qwen.json", () => ({
    default: {
      size: 5,
      block: 3,
      parts: [hash("abc"), hash("de")],
      url,
    },
  }));
  vi.doMock("@wllama/wllama", () => ({
    Wllama: class {
      loadModel = loadModel;
    },
  }));
  return import("../features/review/local");
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.doUnmock("../features/review/qwen.json");
  vi.doUnmock("@wllama/wllama");
});

it("resumes only verified blocks after cancellation and ignores a damaged cache entry", async () => {
  const storage = new Map<string, Blob>();
  vi.stubGlobal("navigator", {
    storage: {
      getDirectory: async () => ({
        getDirectoryHandle: async () => ({
          getFileHandle: async (key: string) => ({
            getFile: async () => storage.get(key),
            createWritable: async () =>
              new WritableStream({
                write(bytes) {
                  storage.set(key, new Blob([bytes]));
                },
              }),
          }),
        }),
      }),
    },
  });
  const fetcher = vi.fn(async (key: string, options: RequestInit) => {
    expect(key).toBe(url);
    expect(options).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const range = new Headers(options.headers).get("Range");
    return new Response(range === "bytes=0-2" ? "abc" : "de", { status: 206 });
  });
  vi.stubGlobal("fetch", fetcher);
  const { prepareLocal } = await browser();
  const controller = new AbortController();
  await expect(
    prepareLocal(controller.signal, () => controller.abort()),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(loadModel).not.toHaveBeenCalled();
  expect(storage.size).toBe(1);
  storage.set(encodeURIComponent(hash("de")), new Blob(["xx"]));
  await prepareLocal(new AbortController().signal, () => {});
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(await loadModel.mock.calls[0][0][0].text()).toBe("abcde");
});
it("never initializes the engine with a corrupt download, even without storage", async () => {
  vi.stubGlobal("navigator", {
    storage: { getDirectory: () => Promise.reject(Error("denied")) },
  });
  vi.stubGlobal("fetch", async () => new Response("bad", { status: 206 }));
  const { prepareLocal } = await browser();
  await expect(
    prepareLocal(new AbortController().signal, () => {}),
  ).rejects.toThrow("Invalid model part");
  expect(loadModel).not.toHaveBeenCalled();
});

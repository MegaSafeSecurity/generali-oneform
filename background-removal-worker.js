/* Generali OneForm — client-side IS-Net background removal.
   Apache-2.0 IS-Net Q8 model; MIT ONNX Runtime Web. No inference API, no per-image fee.
   Model bytes are verified by SHA-256 and cached in Cache Storage after first download. */
const MODEL_URL = "https://huggingface.co/SacredNoir/isnet-general-use-onnx/resolve/main/isnet-general-use-q8.onnx";
const MODEL_SHA256 = "feed6f32a5e707ca7e939576b2d891b23fb9eb4114749657a5efc64e8651e43a";
const MODEL_CACHE = "generali-oneform-isnet-q8-v1";
const ORT_VERSION = "1.26.0";
const ORT_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
let ortPromise;
let sessionPromise;

function send(type, payload = {}, transfer = []) { self.postMessage({ type, ...payload }, transfer); }

async function sha256Hex(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function readResponse(response, onProgress) {
  if (!response.ok || !response.body) throw new Error("Muat turun model AI gagal (HTTP " + response.status + ").");
  const total = Number(response.headers.get("content-length")) || 0;
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    chunks.push(part.value);
    received += part.value.byteLength;
    if (total) onProgress(Math.min(99, Math.round(received / total * 100)));
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes.buffer;
}

async function loadModelBytes() {
  const request = new Request(MODEL_URL, { method: "GET", mode: "cors", credentials: "omit" });
  let cachedResponse = null;
  try {
    if ("caches" in self) {
      const cache = await caches.open(MODEL_CACHE);
      cachedResponse = await cache.match(request);
    }
  } catch (_) { /* Browser storage may be unavailable; continue with ordinary HTTP cache. */ }

  let bytes;
  if (cachedResponse) {
    bytes = await cachedResponse.arrayBuffer();
    send("progress", { status: "cached", progress: 100 });
  } else {
    send("progress", { status: "downloading", progress: 0 });
    const response = await fetch(request, { cache: "force-cache" });
    bytes = await readResponse(response, (progress) => send("progress", { status: "downloading", progress }));
  }

  const actualHash = await sha256Hex(bytes);
  if (actualHash !== MODEL_SHA256) {
    if (cachedResponse && "caches" in self) {
      try { const cache = await caches.open(MODEL_CACHE); await cache.delete(request); } catch (_) {}
    }
    throw new Error("Pengesahan keselamatan model AI gagal. Sila cuba semula kemudian.");
  }

  if (!cachedResponse && "caches" in self) {
    try {
      const cache = await caches.open(MODEL_CACHE);
      await cache.put(request, new Response(bytes.slice(0), {
        headers: { "Content-Type": "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" }
      }));
    } catch (_) { /* Quota/private mode: current session still works; HTTP cache may retain the model. */ }
  }
  return bytes;
}

async function getOrt() {
  if (!ortPromise) {
    ortPromise = import(`https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/ort.min.mjs`).then((ort) => {
      ort.env.wasm.wasmPaths = ORT_BASE;
      ort.env.wasm.numThreads = 1;
      return ort;
    }).catch((error) => { ortPromise = null; throw error; });
  }
  return ortPromise;
}

async function getSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const [ort, bytes] = await Promise.all([getOrt(), loadModelBytes()]);
      send("progress", { status: "preparing", progress: 100 });
      return ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
    })().catch((error) => { sessionPromise = null; throw error; });
  }
  return sessionPromise;
}

async function segment(file, id) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const size = 1024;
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Browser tidak menyokong pemprosesan imej AI.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, 0, 0, size, size);
    const rgba = context.getImageData(0, 0, size, size).data;
    const plane = size * size;
    const input = new Float32Array(3 * plane);
    for (let p = 0; p < plane; p++) {
      input[p] = (rgba[p * 4] - 128) / 256;
      input[plane + p] = (rgba[p * 4 + 1] - 128) / 256;
      input[2 * plane + p] = (rgba[p * 4 + 2] - 128) / 256;
    }

    const [ort, session] = await Promise.all([getOrt(), getSession()]);
    const inputName = session.inputNames[0] || "input";
    const outputName = session.outputNames.includes("output") ? "output" : session.outputNames[0];
    const output = await session.run({ [inputName]: new ort.Tensor("float32", input, [1, 3, size, size]) });
    const tensor = output[outputName];
    if (!tensor?.data || tensor.data.length < plane) throw new Error("Model AI memulangkan mask yang tidak sah.");
    const mask = new Uint8Array(plane);
    for (let i = 0; i < plane; i++) {
      const value = Math.max(0, Math.min(1, Number(tensor.data[i])));
      mask[i] = Math.round(value * 255);
    }
    send("result", { id, mask, width: size, height: size }, [mask.buffer]);
  } finally {
    bitmap.close();
  }
}

let taskQueue = Promise.resolve();
self.onmessage = (event) => {
  const message = event.data || {};
  if (message.type !== "remove") return;
  taskQueue = taskQueue.then(() => segment(message.file, message.id)).catch((error) => {
    send("error", { id: message.id, message: error instanceof Error ? error.message : String(error) });
  });
};

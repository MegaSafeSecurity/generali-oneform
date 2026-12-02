/* Client-side background removal UI bridge for Generali OneForm. */
(() => {
  "use strict";
  const worker = new Worker("./background-removal-worker.js?v=20261202c", { type: "module" });
  let requestId = 0;
  const pending = new Map();

  worker.onmessage = (event) => {
    const message = event.data || {};
    if (message.type === "progress") {
      for (const item of pending.values()) item.onProgress?.(message);
      return;
    }
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    if (message.type === "error") item.reject(new Error(message.message || "Pemprosesan AI gagal."));
    else item.resolve(message);
  };
  worker.onerror = (event) => {
    for (const item of pending.values()) item.reject(new Error(event.message || "Worker AI tidak dapat dijalankan."));
    pending.clear();
  };

  const canvasBlob = (canvas) => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Imej PNG tidak dapat dihasilkan.")), "image/png");
  });

  async function requestMask(file, onProgress) {
    const id = ++requestId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject, onProgress });
      worker.postMessage({ type: "remove", id, file });
    });
  }

  async function process(file, onProgress) {
    if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type)) throw new Error("Pilih imej PNG, JPG atau WebP.");
    if (file.size > 4 * 1024 * 1024) throw new Error("Fail melebihi had 4MB.");
    const result = await requestMask(file, onProgress);
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      const maxSide = 2400;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      let width = Math.max(1, Math.round(bitmap.width * scale));
      let height = Math.max(1, Math.round(bitmap.height * scale));
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = result.width;
      maskCanvas.height = result.height;
      const maskContext = maskCanvas.getContext("2d");
      if (!maskContext) throw new Error("Browser tidak dapat memaparkan hasil AI.");
      const maskPixels = new Uint8ClampedArray(result.mask.length * 4);
      for (let i = 0; i < result.mask.length; i++) {
        const offset = i * 4;
        maskPixels[offset] = 255; maskPixels[offset + 1] = 255; maskPixels[offset + 2] = 255;
        maskPixels[offset + 3] = result.mask[i];
      }
      maskContext.putImageData(new ImageData(maskPixels, result.width, result.height), 0, 0);

      for (const limit of [2400, 1800, 1400, 1100, 900]) {
        const factor = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
        width = Math.max(1, Math.round(bitmap.width * factor));
        height = Math.max(1, Math.round(bitmap.height * factor));
        const output = document.createElement("canvas");
        output.width = width; output.height = height;
        const context = output.getContext("2d");
        if (!context) throw new Error("Browser tidak dapat menghasilkan imej lutsinar.");
        context.drawImage(bitmap, 0, 0, width, height);
        context.globalCompositeOperation = "destination-in";
        context.drawImage(maskCanvas, 0, 0, width, height);
        context.globalCompositeOperation = "source-over";
        const blob = await canvasBlob(output);
        if (blob.size <= 4 * 1024 * 1024) {
          const stem = file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-") || "image";
          return {
            file: new File([blob], stem + "-transparent.png", { type: "image/png", lastModified: Date.now() }),
            width, height, model: "IS-Net General Use Q8", cachedModel: true
          };
        }
      }
      throw new Error("PNG lutsinar masih melebihi had 4MB selepas pemampatan saiz. Sila pilih imej yang lebih kecil.");
    } finally {
      bitmap.close();
    }
  }

  window.GeneraliBackgroundRemoval = Object.freeze({ process });
})();

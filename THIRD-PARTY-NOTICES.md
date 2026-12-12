# Third-party notices — Generali OneForm background removal

The background-removal model and runtime are self-hosted in this repository. No external AI inference API, model CDN or runtime CDN is used.

## IS-Net General Use (Q8 ONNX model)

- Model: [IS-Net general-use ONNX](https://huggingface.co/SacredNoir/isnet-general-use-onnx)
- Original pretrained weights: [xuebinqin/DIS](https://github.com/xuebinqin/DIS)
- Paper: X. Qin et al., “Highly Accurate Dichotomous Image Segmentation”, ECCV 2022.
- Local file: `assets/models/isnet-general-use-q8.onnx`
- Size: 44,436,071 bytes (Q8 dynamic quantization).
- SHA-256: `feed6f32a5e707ca7e939576b2d891b23fb9eb4114749657a5efc64e8651e43a`
- License: Apache License 2.0. The Q8 file is a dynamic-quantized derivative of the same Apache-2.0 weights.

## ONNX Runtime Web

- Project: [Microsoft ONNX Runtime](https://github.com/microsoft/onnxruntime)
- Version: 1.26.0.
- Local files: `assets/onnxruntime/ort.wasm.min.mjs`, `assets/onnxruntime/ort-wasm-simd-threaded.mjs`, `assets/onnxruntime/ort-wasm-simd-threaded.wasm`.
- License: MIT License.

The model and runtime are served by this website from the same origin. Model bytes are SHA-256 verified and cached in the user's browser. Customer images are processed locally on the device and are not sent to an AI provider.

## Supabase JavaScript client
- Project: https://github.com/supabase/supabase-js
- Version: 2.120.0 (UMD browser bundle)
- Local file: assets/vendor/supabase-2.120.0.min.js
- License: MIT (see assets/vendor/SUPABASE-LICENSE.txt).
- The browser bundle is self-hosted to remove the runtime CDN dependency and is loaded with defer to avoid parser-blocking scripts.

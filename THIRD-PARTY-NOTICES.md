# Third-party notices — Generali OneForm background removal

## IS-Net General Use (Q8 ONNX model)

- Model: [IS-Net general-use ONNX](https://huggingface.co/SacredNoir/isnet-general-use-onnx)
- Original pretrained weights: [xuebinqin/DIS](https://github.com/xuebinqin/DIS)
- Paper: X. Qin et al., “Highly Accurate Dichotomous Image Segmentation”, ECCV 2022.
- Model file: `isnet-general-use-q8.onnx`
- SHA-256: `feed6f32a5e707ca7e939576b2d891b23fb9eb4114749657a5efc64e8651e43a`
- License: Apache License 2.0. The Q8 file is a dynamic-quantized derivative of the same Apache-2.0 weights.

## ONNX Runtime Web

- Project: [Microsoft ONNX Runtime](https://github.com/microsoft/onnxruntime)
- Browser runtime: [onnxruntime-web 1.26.0](https://www.npmjs.com/package/onnxruntime-web)
- License: MIT License.

The application loads the runtime and public model from their pinned public distribution locations. No paid inference API or customer image upload to an AI service is used. The model itself is downloaded and cached in the user's browser.

/** Download sizes in MB, measured on Hugging Face: [WASM (q8), WebGPU (fp32 encoder + q4 decoder)]. */
export const MODELS = {
  tiny: { repo: 'onnx-community/whisper-tiny_timestamped', label: 'Whisper tiny', mb: [40, 118] },
  base: { repo: 'onnx-community/whisper-base_timestamped', label: 'Whisper base', mb: [76, 205] },
  small: { repo: 'onnx-community/whisper-small_timestamped', label: 'Whisper small', mb: [248, 585] },
} as const
export type ModelId = keyof typeof MODELS

import { createProgress } from './progress'

const MB = 1_000_000
const part = (file: string, loaded: number, total: number) => ({ file, loaded: loaded * MB, total: total * MB })

it('tells one advance for all the files of a model, which never goes back', () => {
  const progress = createProgress()
  const seen = [
    progress({ file: 'config.json', loaded: 100, total: 100 }),
    progress(part('onnx/encoder_model.onnx', 32, 40)),
    progress(part('onnx/decoder_model_merged_q4.onnx', 6, 60)),
    progress(part('onnx/encoder_model.onnx', 40, 40)),
    progress(part('onnx/decoder_model_merged_q4.onnx', 30, 60)),
    progress(part('onnx/decoder_model_merged_q4.onnx', 60, 60)),
  ]
  expect(seen).toEqual([null, 40, null, 46, 70, 100])
})

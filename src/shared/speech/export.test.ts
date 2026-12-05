import { saveText } from './save'

it('saves a transcript so that any program reads its letters right', async () => {
  let file: Blob | undefined
  URL.createObjectURL = (blob: Blob) => ((file = blob), 'blob:x')
  URL.revokeObjectURL = () => {}
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  saveText('Hören', [{ start: 1, end: 2, text: 'schön' }])
  expect(file!.type).toBe('text/plain;charset=utf-8')
  const bytes = new Uint8Array(await file!.arrayBuffer())
  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
  expect(new TextDecoder().decode(bytes)).toContain('[0:01] schön')
})

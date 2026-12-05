const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(data: Uint8Array) {
  let c = 0xffffffff
  for (const byte of data) c = TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export interface ZipFile {
  name: string
  data: Uint8Array<ArrayBuffer>
}

const record = (size: number, fields: [number, number, 2 | 4][]) => {
  const out = new Uint8Array(size)
  const view = new DataView(out.buffer)
  for (const [at, value, width] of fields) {
    if (width === 2) view.setUint16(at, value, true)
    else view.setUint32(at, value, true)
  }
  return out
}

/** Files put together in a zip as they are: sound is compressed already. Names are written as UTF-8. */
export function zip(files: ZipFile[], now = new Date()): Blob {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const body: Uint8Array<ArrayBuffer>[] = []
  const index: Uint8Array<ArrayBuffer>[] = []
  let offset = 0
  for (const { name, data } of files) {
    const title = new TextEncoder().encode(name)
    const sum = crc32(data)
    const shared: [number, number, 2 | 4][] = [[0, 0x0800, 2], [4, time, 2], [6, date, 2], [8, sum, 4], [12, data.length, 4], [16, data.length, 4], [20, title.length, 2]]
    const moved = (by: number) => shared.map(([at, value, width]): [number, number, 2 | 4] => [at + by, value, width])
    body.push(record(30, [[0, 0x04034b50, 4], [4, 20, 2], ...moved(6)]), title, data)
    index.push(record(46, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], ...moved(8), [42, offset, 4]]), title)
    offset += 30 + title.length + data.length
  }
  const listed = index.reduce((sum, part) => sum + part.length, 0)
  const end = record(22, [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, listed, 4], [16, offset, 4]])
  return new Blob([...body, ...index, end], { type: 'application/zip' })
}

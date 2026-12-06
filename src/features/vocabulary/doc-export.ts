import type { Entry } from '../../shared/vocabulary/store'
import { zip } from './zip'

/** Where the vocabulary lives in its repository: the page that shows it, and a way to the sound of each word. */
export interface Links {
  viewer: string
  /** The address of the sound of a word, with its beeps; nothing for a word without one. */
  audio: (entry: Entry) => string | undefined
}

export const MIME = {
  md: 'text/markdown;charset=utf-8',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
} as const

const COLUMNS = ['Word', 'Meaning', 'English', 'Known', 'Sentence', 'Audio'] as const
const cells = (e: Entry, links: Links) => [e.word, e.translation ?? '', e.english ?? e.details?.english ?? '', e.known ? 'yes' : '', e.line, links.audio(e) ?? '']

const bytes = (text: string) => new TextEncoder().encode(text)
const xml = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!).split('').filter((c) => { const n = c.charCodeAt(0); return n >= 32 || n === 9 || n === 10 || n === 13 }).join('')
const TITLE = 'Vocabulary'

export function toMarkdown(entries: Entry[], links: Links): string {
  const cell = (v: string) => v.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
  const head = `| ${COLUMNS.join(' | ')} |\n|${COLUMNS.map(() => ' --- ').join('|')}|`
  const rows = entries.map((e) => {
    const [word, meaning, english, known, line, audio] = cells(e, links)
    return `| ${[cell(word), cell(meaning), cell(english), known, cell(line), audio ? `[audio](${audio})` : ''].join(' | ')} |`
  })
  return `# ${TITLE}\n\n[Vocabulary repository](${links.viewer})\n\n${head}\n${rows.join('\n')}\n`
}

const column = (n: number) => String.fromCharCode(65 + n)

export function toXlsx(entries: Entry[], links: Links): Blob {
  const text = (ref: string, v: string) => `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`
  const link = (ref: string, url: string, label: string) => `<c r="${ref}" t="str"><f>HYPERLINK("${xml(url).replace(/"/g, '')}","${xml(label)}")</f><v>${xml(label)}</v></c>`
  const body = [
    `<row r="1">${link('A1', links.viewer, 'Vocabulary repository')}</row>`,
    `<row r="2">${COLUMNS.map((c, i) => text(`${column(i)}2`, c)).join('')}</row>`,
    ...entries.map((e, i) => {
      const r = i + 3
      const [word, meaning, english, known, line, audio] = cells(e, links)
      return `<row r="${r}">${[word, meaning, english, known, line].map((v, c) => text(`${column(c)}${r}`, v)).join('')}${audio ? link(`F${r}`, audio, 'audio') : ''}</row>`
    }),
  ].join('')
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="3" width="24" customWidth="1"/><col min="5" max="5" width="60" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${TITLE}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheet],
  ]
  return zip(files.map(([name, content]) => ({ name, data: bytes(content) })), new Date(0)).slice(0, undefined, MIME.xlsx)
}

export function toDocx(entries: Entry[], links: Links): Blob {
  const urls: string[] = []
  const relation = (url: string) => `rId${urls.push(url) + 1}`
  const run = (v: string, bold = false) => `<w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${xml(v)}</w:t></w:r>`
  const hyperlink = (url: string, label: string) => `<w:hyperlink r:id="${relation(url)}"><w:r><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr><w:t>${xml(label)}</w:t></w:r></w:hyperlink>`
  const cell = (inner: string) => `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr><w:p>${inner}</w:p></w:tc>`
  const row = (inner: string) => `<w:tr>${inner}</w:tr>`
  const table = [
    row(COLUMNS.map((c) => cell(run(c, true))).join('')),
    ...entries.map((e) => {
      const [word, meaning, english, known, line, audio] = cells(e, links)
      return row([cell(run(word, true)), cell(run(meaning)), cell(run(english)), cell(run(known)), cell(run(line)), cell(audio ? hyperlink(audio, 'audio') : '')].join(''))
    }),
  ].join('')
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body><w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${run(TITLE, true)}</w:p><w:p>${hyperlink(links.viewer, 'Vocabulary repository')}</w:p><w:tbl><w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:color="BBBBBB"/>`).join('')}</w:tblBorders></w:tblPr>${table}</w:tbl><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900"/></w:sectPr></w:body></w:document>`
  const rels = urls.map((u, i) => `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xml(u)}" TargetMode="External"/>`).join('')
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`],
    ['word/document.xml', document],
  ]
  return zip(files.map(([name, content]) => ({ name, data: bytes(content) })), new Date(0)).slice(0, undefined, MIME.docx)
}

/** Characters the standard PDF fonts can write (Western European); the others are written as a question mark. */
const latin = (v: string) => Array.from(v.normalize('NFC'), (c) => (c.charCodeAt(0) < 256 && c.charCodeAt(0) >= 32 ? c : '?')).join('')
const pdfText = (v: string) => latin(v).replace(/[\\()]/g, (c) => `\\${c}`)

/** A PDF in A4 with a line for each word and its sentence below, the first line pointing to the repository and each word to its sound. */
export function toPdf(entries: Entry[], links: Links): Blob {
  const W = 595
  const H = 842
  const M = 40
  const MAX = W - 2 * M
  const wrap = (v: string, size: number) => {
    const per = Math.max(10, Math.floor(MAX / (size * 0.5)))
    const out: string[] = []
    let line = ''
    for (const word of latin(v).split(/\s+/).filter(Boolean)) {
      if (`${line} ${word}`.trim().length > per) { if (line) out.push(line); line = word.slice(0, per) } else line = `${line} ${word}`.trim()
    }
    return line ? [...out, line] : out
  }
  type Piece = { text: string; size: number; bold?: boolean; link?: string; gap?: number }
  const pieces: Piece[] = [{ text: TITLE, size: 20, bold: true, gap: 6 }, { text: links.viewer, size: 10, link: links.viewer, gap: 12 }]
  for (const e of entries) {
    const [word, meaning, english, , line, audio] = cells(e, links)
    pieces.push({ text: [word, meaning && `- ${meaning}`, english && `(${english})`].filter(Boolean).join(' '), size: 12, bold: true })
    for (const l of wrap(line, 10)) pieces.push({ text: l, size: 10 })
    if (audio) pieces.push({ text: `audio: ${audio}`, size: 8, link: audio })
    pieces[pieces.length - 1].gap = 8
  }
  const pages: { ops: string[]; links: { rect: [number, number, number, number]; url: string }[] }[] = []
  let page = { ops: [] as string[], links: [] as { rect: [number, number, number, number]; url: string }[] }
  let y = H - M
  for (const p of pieces) {
    const lines = p.link ? [p.text.slice(0, Math.floor(MAX / (p.size * 0.5)))] : wrap(p.text, p.size)
    for (const l of lines) {
      if (y - p.size < M) { pages.push(page); page = { ops: [], links: [] }; y = H - M }
      y -= p.size * 1.3
      page.ops.push(`BT /${p.bold ? 'F2' : 'F1'} ${p.size} Tf ${p.link ? '0.02 0.39 0.76 rg' : '0 g'} ${M} ${y.toFixed(1)} Td (${pdfText(l)}) Tj ET`)
      if (p.link) page.links.push({ rect: [M, y - 2, Math.min(W - M, M + l.length * p.size * 0.5), y + p.size], url: p.link })
    }
    y -= p.gap ?? 1
  }
  pages.push(page)
  // Objects: 1 catalog, 2 pages, 3 and 4 fonts, then a page, its content and its link notes in turn.
  const objects: string[] = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>']
  const kids: number[] = []
  for (const p of pages) {
    const at = objects.length + 1
    kids.push(at)
    const notes = p.links.map((_, i) => `${at + 2 + i} 0 R`).join(' ')
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${at + 1} 0 R /Annots [${notes}] >>`)
    const content = p.ops.join('\n')
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
    for (const l of p.links) objects.push(`<< /Type /Annot /Subtype /Link /Rect [${l.rect.map((n) => n.toFixed(1)).join(' ')}] /Border [0 0 0] /A << /S /URI /URI (${pdfText(l.url)}) >> >>`)
  }
  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`
  let out = '%PDF-1.4\n'
  const offsets = objects.map((o, i) => {
    const at = out.length
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
    return at
  })
  const start = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`
  // Every character is under 256: one byte each.
  return new Blob([Uint8Array.from(out, (c) => c.charCodeAt(0))], { type: MIME.pdf })
}

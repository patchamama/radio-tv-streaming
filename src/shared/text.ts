// One way to turn what stations and publishers send into readable text, whatever they get wrong.

// The names of the characters from 160 to 255, in order.
const LATIN = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'

const ENTITIES: Record<string, string> = {
  ...Object.fromEntries(LATIN.split(' ').map((name, i) => [name, String.fromCharCode(160 + i)])),
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„', hellip: '…', euro: '€', bull: '•',
}

/** What Windows puts at 128 to 159, where other alphabets have nothing that can be seen. */
const WINDOWS = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'

const visible = (text: string) => text.replace(/[\u0080-\u009f]/g, (c) => WINDOWS[c.charCodeAt(0) - 0x80])

export const decodeEntities = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (m, e: string) => {
    if (e[0] !== '#') return ENTITIES[e] ?? ENTITIES[e.toLowerCase()] ?? m
    const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))
    return code <= 0x10ffff ? visible(String.fromCodePoint(code)) : m
  })

const byteOf = (c: string) => {
  const at = WINDOWS.indexOf(c)
  return at < 0 ? c.charCodeAt(0) : 0x80 + at
}

const CONTINUED = `[\\u0080-\\u00bf${WINDOWS}]`
/** UTF-8 read letter by letter as Latin: "Ã¶" for "ö", "â€“" for a dash. */
const MISREAD = new RegExp(`[\\u00c2-\\u00df]${CONTINUED}|\\u00e2${CONTINUED}{2}`, 'g')

/**
 * Undoes a double encoding. Only a text whose every special letter belongs to one is touched: a
 * single sound letter shows that it was read well, and that such a pair is meant as written.
 */
function repair(text: string) {
  if (/\P{ASCII}/u.test(text.replace(MISREAD, ''))) return text
  return text.replace(MISREAD, (pair) => {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(pair, byteOf))
    } catch {
      return pair
    }
  })
}

/** For any title or description from outside: entities, misread letters and accents put in order. */
export const cleanText = (s: string) => repair(visible(decodeEntities(s))).normalize('NFC')

const decoder = (label: string) => {
  try {
    return new TextDecoder(label)
  } catch {
    return new TextDecoder()
  }
}

/** The alphabet the first bytes announce, if they do. */
const marked = (b: Uint8Array) =>
  b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 'utf-8' : b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : undefined

/**
 * Bytes as text. A mark at the start decides; then the alphabet the server or the file names. What
 * claims to be UTF-8, or claims nothing, and mostly is not, is read as Windows writes Latin.
 */
export function decodeBytes(bytes: Uint8Array, contentType = ''): string {
  const mark = marked(bytes)
  if (mark) return decoder(mark).decode(bytes)
  const named = /charset=["']?([\w-]+)/i.exec(contentType)?.[1]
  const head = String.fromCharCode(...bytes.subarray(0, 1024))
  const declared = /^[^>]*?<\?xml[^>]*encoding=["']([\w-]+)/i.exec(head)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1]
  // A server that says nothing often adds "UTF-8" by itself, so the file has the last word then.
  const label = (named && !/^utf-?8$/i.test(named) ? named : (declared ?? named)) ?? 'utf-8'
  const text = decoder(label).decode(bytes)
  if (!/^utf-?8$/i.test(label)) return visible(text)
  const broken = text.split('�').length - 1
  const sound = text.match(/[^\p{ASCII}�]/gu)?.length ?? 0
  return broken > sound ? visible(decoder('windows-1252').decode(bytes)) : text
}

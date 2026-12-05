/** Four or more punctuation marks, with or without room between them. */
const MARKS = /(?:\s*[,.;:!?…·\-–—]){4,}/g
/** One word, or a short run of words, said four times or more in a row. */
const WORDS = /(?<![\p{L}\p{N}])(\p{L}+(?:[\s,]+\p{L}+){0,5}?)(?:[\s,.!?]+\1){3,}(?![\p{L}\p{N}])[,.!?]*/giu
/** One letter held on and on. */
const LETTER = /(\p{L})\1{5,}/gu

/**
 * The model sometimes gets stuck on silence or noise and writes the same thing over and over:
 * that becomes three dots.
 */
export function tidy(text: string): string {
  return text
    .replace(LETTER, '$1$1$1...')
    .replace(WORDS, '$1...')
    .replace(MARKS, '...')
    .replace(/\.\.\.(?:\s*\.\.\.)+/g, '...')
    .trim()
}

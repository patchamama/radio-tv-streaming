/** The names of the languages words can be in. */
export const NAMES: Record<string, string> = { de: 'Deutsch', en: 'English', es: 'Español', pt: 'Português' }

export type Pair = [string, string]

/** A word heard in one language of the pair goes into the other; any other language into the second. */
export const targetOf = (heard: string, [first, second]: Pair) => (heard === second ? first : second)

export const cleanWord = (text: string) => text.replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')

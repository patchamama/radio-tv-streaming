import type { Edition } from './types'

export const REGIONS: Record<Edition, { country: string; lang: string; archive: string[] }> = {
  de: { country: 'DE', lang: 'german', archive: ['German', 'ger', 'deu'] },
  'en-GB': { country: 'GB', lang: 'english', archive: ['English', 'eng'] },
  'en-US': { country: 'US', lang: 'english', archive: ['English', 'eng'] },
  'es-ES': { country: 'ES', lang: 'spanish', archive: ['Spanish', 'spa'] },
  'es-MX': { country: 'MX', lang: 'spanish', archive: ['Spanish', 'spa'] },
  'es-CU': { country: 'CU', lang: 'spanish', archive: ['Spanish', 'spa'] },
  'pt-PT': { country: 'PT', lang: 'portuguese', archive: ['Portuguese', 'por'] },
  'pt-BR': { country: 'BR', lang: 'portuguese', archive: ['Portuguese', 'por'] },
}

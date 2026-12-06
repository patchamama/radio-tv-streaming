import { EXAMPLE_VIEWER, parseRepo } from '../../shared/github'
import { usePrefs } from '../../shared/i18n/prefs'
import { useSecrets } from '../../shared/secrets'
import { clipName } from '../../shared/vocabulary/repo'
import { extensionOf } from '../../shared/vocabulary/clips'
import type { Entry } from '../../shared/vocabulary/store'
import type { Links } from './doc-export'

/** The page of a repository published in GitHub Pages: where the vocabulary and its sounds can be read by anyone with the link. */
export const pagesOf = (repo: string) => {
  const [user, name] = parseRepo(repo).split('/')
  return `https://${user.toLowerCase()}.github.io/${name}/`
}

/** The repository with the vocabulary of this device: the one of the vault that saves it, and the example while there is none. */
export function dataRepoViewer(): string {
  const mine = useSecrets.getState().accounts?.find((a) => a.platform === 'github' && a.fields.use !== 'sources' && a.fields.repo)
  try {
    return mine ? pagesOf(mine.fields.repo) : EXAMPLE_VIEWER
  } catch {
    return EXAMPLE_VIEWER
  }
}

/** Links for the documents: the address of the page and, for each word with sound, its sound with the beeps. */
export async function exportLinks(entries: Entry[], viewer = dataRepoViewer()): Promise<Links> {
  const { beepSound } = usePrefs.getState()
  const audio = new Map<string, string>()
  for (const e of entries) {
    const name = await clipName(e)
    if (name && e.clip) audio.set(e.id, beepSound === 'off' ? `${viewer}vocabulary-audio/${name}.${extensionOf(e.clip.type)}` : `${viewer}vocabulary-audio-beep/${name}-${beepSound}.wav`)
  }
  return { viewer, audio: (e) => audio.get(e.id) }
}

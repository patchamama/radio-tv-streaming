import { syncFile, type GitHubAccount } from '../../shared/github'
import { merge, type Stamped } from '../../shared/library/merge'
import { useLibrary, type LibraryData } from '../../shared/library/store'

export { DEFAULT_REPO, parseRepo, syncFile, type GitHubAccount } from '../../shared/github'

const FILES: Record<keyof LibraryData, string> = {
  favorites: 'favorites.json',
  bookmarks: 'bookmarks.json',
  sources: 'sources.custom.json',
}

export async function syncLibrary(account: GitHubAccount) {
  for (const name of Object.keys(FILES) as (keyof LibraryData)[]) {
    const merged = await syncFile<Stamped>(account, FILES[name], useLibrary.getState()[name])
    // Merge again: the user may have edited while the request was in flight.
    useLibrary.getState().absorb({ [name]: merge<Stamped>(useLibrary.getState()[name], merged) })
  }
}

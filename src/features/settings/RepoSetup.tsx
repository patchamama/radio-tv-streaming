import { useState } from 'react'
import { dataUrl, fetchJson } from '../../shared/catalog/useCatalog'
import { useT } from '../../shared/i18n/prefs'
import type { Source } from '../../shared/types'
import { copyDefaultSources, ensureRepo } from './setup'
import { syncLibrary, type GitHubAccount } from './sync'

export function RepoSetup({ account, run }: { account: GitHubAccount; run: (work: () => Promise<string>) => void }) {
  const t = useT()
  const [copy, setCopy] = useState(true)
  const setUp = async () => {
    const repo = await ensureRepo(account)
    if (copy) copyDefaultSources(await fetchJson<Source[]>(dataUrl('sources.json')))
    await syncLibrary(account)
    return `${t(repo.created ? 'repoCreated' : 'repoExists')} ${repo.private ? '' : t('repoPublic')}`
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <label className="text-sm">
        <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} /> {t('copyDefaults')}
      </label>
      <button type="button" className="btn" onClick={() => run(setUp)}>{t('setupRepo')}</button>
    </span>
  )
}

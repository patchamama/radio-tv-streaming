import { useSubscriptions } from '../../shared/catalog/subscriptions'
import { useT } from '../../shared/i18n/prefs'
import { readSources } from './source-repo'
import type { Account } from '../../shared/secrets'

/** Reads one repository and stores its sources. Returns how many were read. */
export async function loadRepo(account: Account): Promise<number> {
  const sources = await readSources({ repo: account.fields.repo, token: account.fields.token ?? '' })
  useSubscriptions.getState().set(account.id, sources)
  return sources.length
}

export function SourceRepoActions({ account, run }: { account: Account; run: (work: () => Promise<string>) => void }) {
  const t = useT()
  const count = useSubscriptions((s) => s.repos[account.id]?.length)
  return (
    <span className="flex flex-wrap items-center gap-2">
      {count !== undefined && <span className="text-sm">{count} {t('sourcesCount')}</span>}
      <button type="button" className="btn-primary" onClick={() => run(async () => `${await loadRepo(account)} ${t('sourcesCount')}`)}>{t('loadSources')}</button>
    </span>
  )
}

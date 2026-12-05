import { useEffect } from 'react'
import { Icon } from '../../shared/components/Icon'
import { UpdateAction } from '../../shared/components/UpdateAction'
import { History } from '../../shared/changelog/History'
import { useT } from '../../shared/i18n/prefs'
import { useUpdate } from '../../shared/update-store'

/** Opening the settings asks the server for the published version. */
export function VersionSection() {
  const t = useT()
  const { next, state, check } = useUpdate()
  useEffect(() => void check(), [check])
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>v{__APP_VERSION__}</span>
      <span role="status">
        {state === 'checking' && t('checkingVersion')}
        {state === 'failed' && t('versionUnknown')}
        {state === 'checked' && !next && t('upToDate')}
      </span>
      {next && (
        <span className="inline-flex items-center gap-1">
          {t('latestVersion')}:<UpdateAction version={next} />
        </span>
      )}
      <button type="button" className={`icon-action${state === 'checking' ? ' is-busy' : ''}`} disabled={state === 'checking'} aria-label={t('checkAgain')} title={t('checkAgain')} onClick={() => void check()}>
        {state === 'checking' ? <span className="spinner" aria-hidden="true" /> : <Icon name="refresh" />}
      </button>
      <History />
    </div>
  )
}

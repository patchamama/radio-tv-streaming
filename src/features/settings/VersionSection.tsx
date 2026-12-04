import { useEffect } from 'react'
import { UpdateAction } from '../../shared/components/UpdateAction'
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
      {next && <UpdateAction version={next} />}
      <button type="button" className="btn" disabled={state === 'checking'} onClick={() => void check()}>{t('checkAgain')}</button>
    </div>
  )
}

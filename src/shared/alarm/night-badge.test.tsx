import { render, screen } from '@testing-library/react'
import { act } from 'react'
import { App } from '../../App'
import { usePrefs } from '../i18n/prefs'
import { usePlayer } from '../player/store'
import { nightTrack } from './night'
import { useAlarm } from './store'

it('says beside the version that night mode is on, only while it is', () => {
  usePrefs.setState({ lang: 'en' })
  // Night mode only stays on while there is something to wait for.
  useAlarm.setState({ starting: 1 })
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('Night mode')
  act(() => usePlayer.setState({ track: nightTrack('Night mode') }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/v\d+\.\d+\.\d+.*Night mode/)
  act(() => usePlayer.setState({ track: null }))
  expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('Night mode')
})

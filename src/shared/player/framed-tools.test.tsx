import { render, screen } from '@testing-library/react'
import { usePrefs } from '../i18n/prefs'
import { PlayerBar } from './PlayerBar'
import { usePlayer } from './store'

const arte = { id: 'arte:1', title: 'Psycho', url: 'https://www.arte.tv/de/videos/1/', live: false, video: true, embed: 'https://www.arte.tv/embeds/de/128784-010-A?autoplay=true' }

it('offers the transcription tools for a programme shown in the frame of its publisher too', () => {
  usePrefs.setState({ lang: 'en' })
  usePlayer.setState({ track: arte, autoplay: true })
  render(<PlayerBar tools={() => <p>transcription tools</p>} />)
  expect(screen.getByText('transcription tools', { selector: 'p' })).toBeInTheDocument()
})

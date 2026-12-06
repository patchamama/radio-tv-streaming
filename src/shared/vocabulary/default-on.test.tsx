import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { usePrefs } from '../i18n/prefs'
import { usePicking } from './store'
import { VocabularyBar } from './VocabularyBar'

it('starts with the vocabulary button pressed', () => {
  usePrefs.setState({ lang: 'en' })
  usePicking.setState(usePicking.getInitialState())
  render(<VocabularyBar list={createRef<HTMLOListElement>()} lines={[]} language="de" track={{ id: 'a', title: 'A', url: 'https://x.test/a.mp3', live: true }} />)
  expect(screen.getByRole('button', { name: 'Vocabulary' })).toHaveAttribute('aria-pressed', 'true')
})

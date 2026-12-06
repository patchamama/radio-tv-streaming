import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { usePrefs } from '../../shared/i18n/prefs'
import { useVocabulary, type Entry } from '../../shared/vocabulary/store'
import { Owl } from './Owl'
import { PHRASES, phrase } from './owl-phrases'
import { cheer } from './feedback'
import { VocabularyPage } from './VocabularyPage'

const e = (id: string, word: string, translation: string) => ({ id, word, translation, lang: 'de', into: 'es', line: `Das ist ${word}`, at: 1, updatedAt: 1, source: { title: 'x' } }) as unknown as Entry
const words = Object.fromEntries([e('a', 'Haus', 'casa'), e('b', 'Hund', 'perro'), e('c', 'Katze', 'gato'), e('d', 'Baum', 'árbol'), e('f', 'Tisch', 'mesa')].map((x) => [x.id, x]))

beforeEach(() => {
  usePrefs.setState({ lang: 'en', owl: true, feedback: true, giphy: false })
  useVocabulary.setState({ words })
})
afterEach(() => vi.restoreAllMocks())

it('has phrases of encouragement for a right and a wrong answer in every language of the app', () => {
  for (const lang of ['es', 'en', 'de'] as const) {
    expect(PHRASES[lang].right.length).toBeGreaterThanOrEqual(8)
    expect(PHRASES[lang].wrong.length).toBeGreaterThanOrEqual(8)
  }
  expect(phrase('de', true, () => 0)).toBe(PHRASES.de.right[0])
  expect(phrase('xx', false, () => 0.99)).toBe(PHRASES.en.wrong.at(-1))
})

it('draws an owl with a graduation cap, eyes and feet that move, and the phrase', () => {
  usePrefs.setState({ lang: 'en' })
  const { container } = render(<Owl phrase="Well done!" right />)
  expect(screen.getByRole('img', { name: 'Owl with a graduation cap' })).toBeInTheDocument()
  expect(container.querySelectorAll('.owl-pupil')).toHaveLength(2)
  expect(container.querySelectorAll('.owl-foot')).toHaveLength(2)
  expect(container.querySelectorAll('.owl-wing')).toHaveLength(2)
  expect(container.querySelector('.owl-tassel')).not.toBeNull()
  expect(screen.getByRole('status')).toHaveTextContent('Well done!')
})

it('says the praise in the language of the word, of the app or not at all, and nothing with the sound off', () => {
  const spoken: string[] = []
  vi.stubGlobal('speechSynthesis', { speak: (u: { text: string; lang: string }) => spoken.push(`${u.lang} ${u.text}`) })
  vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; constructor(public text: string) {} })
  vi.useFakeTimers()
  const say = (right: boolean, word: string, app: string) => { cheer(right, word, app); vi.advanceTimersByTime(2000) }
  say(true, 'de', 'es')
  say(false, 'de', 'es')
  usePrefs.setState({ voice: 'app' })
  say(true, 'de', 'es')
  usePrefs.setState({ voice: 'off' })
  say(true, 'de', 'es')
  usePrefs.setState({ voice: 'word', feedback: false })
  say(true, 'de', 'es')
  expect(spoken).toEqual(['de-DE Super!', 'de-DE Schade!', 'es-ES ¡Muy bien!'])
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('starts with Start, then says Next round, and lists what was seen with the word and the right answer', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.9)
  render(<VocabularyPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Practice' }))
  expect(screen.queryByRole('button', { name: 'Next round' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Start' }))
  expect(screen.getByRole('button', { name: 'Next round' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument()
  const word = screen.getByText(/^(Haus|Hund|Katze|Baum|Tisch)$/, { selector: '.practice-word' }).textContent!.trim().split(' ')[0]
  const right = Object.values(words).find((x) => x.word === word)!.translation!
  const group = screen.getByRole('radiogroup', { name: 'Meaning' })
  await userEvent.click(within(group).getAllByRole('radio').find((r) => r.textContent !== right)!)
  await userEvent.click(screen.getByRole('button', { name: 'Check' }))
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  const log = screen.getByRole('region', { name: 'Last seen' })
  expect(within(log).getByRole('img', { name: 'Wrong' })).toBeInTheDocument()
  expect(log).toHaveTextContent(`${word} → ${right}`)
})

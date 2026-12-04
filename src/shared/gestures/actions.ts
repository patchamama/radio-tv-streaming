import { playerElement } from '../player/element'
import { useRandom } from '../random'
import type { Source } from '../types'
import { playNextOfActive } from './play-next'
import type { Action } from './store'

const FORWARD = 30
const BACK = 15

const cardsOf = (area: HTMLElement) => [...area.querySelectorAll<HTMLElement>('ul.cards > li')]

/** The card the person is on: the one reached by a gesture or playing, else the first in view. */
function position(cards: HTMLElement[]) {
  const playing = cards.findIndex((c) => c.getAttribute('aria-current') === 'true')
  const marked = cards.findIndex((c) => c.hasAttribute('data-here'))
  // A mark on a card that cannot play is where the reader is, whatever sounds elsewhere.
  const reading = marked >= 0 && !cards[marked].querySelector('[data-play]')
  const at = reading || playing < 0 ? marked : playing
  return { at, inView: Math.max(0, cards.findIndex((c) => c.getBoundingClientRect().bottom > 0)) }
}

function show(cards: HTMLElement[], target: HTMLElement) {
  cards.forEach((c) => c.removeAttribute('data-here'))
  target.setAttribute('data-here', '')
  target.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}

/**
 * Moves to the next or previous card of the open page: a channel or episode starts playing,
 * anything without sound (a news story) is brought into view.
 */
export function stepCard(area: HTMLElement, step: 1 | -1) {
  const cards = cardsOf(area)
  const { at, inView } = position(cards)
  const target = cards[at < 0 ? inView : at + step]
  if (!target) return
  show(cards, target)
  target.querySelector<HTMLButtonElement>('[data-play]')?.click()
}

/**
 * Shows the following entry of the same channel as the touched card, or of the current one.
 * When the page holds no more of it, the whole channel is opened.
 */
export function nextOfChannel(area: HTMLElement, touched?: Element | null) {
  const cards = cardsOf(area)
  const { at, inView } = position(cards)
  const chosen = cards.findIndex((c) => !!touched && c.contains(touched))
  const from = chosen >= 0 ? chosen : at >= 0 ? at : inView
  const base = cards[from]
  if (!base) return
  const channel = base.dataset.channel
  const target = channel ? cards.slice(from + 1).find((c) => c.dataset.channel === channel) : cards[from + 1]
  if (target) show(cards, target)
  else base.querySelector<HTMLAnchorElement>('a[href^="#channel/"]')?.click()
}

interface Context {
  area: HTMLElement
  section: (step: 1 | -1) => void
  sources: Source[]
  touched?: Element | null
}

export function runAction(action: Action, { area, section, sources, touched }: Context) {
  const element = playerElement.current
  const jump = (seconds: number) => {
    if (element) element.currentTime = Math.max(0, element.currentTime + seconds)
  }
  const run: Record<Action, () => void> = {
    none: () => {},
    'section-next': () => section(1),
    'section-prev': () => section(-1),
    // Without a channel to follow, the next card of the page is what comes next.
    'channel-play': () => void playNextOfActive(sources).then((done) => done || stepCard(area, 1)),
    'channel-next': () => nextOfChannel(area, touched),
    'item-next': () => stepCard(area, 1),
    'item-prev': () => stepCard(area, -1),
    'play-pause': () => {
      if (element?.paused) void element.play()?.catch(() => {})
      else element?.pause()
    },
    forward: () => jump(FORWARD),
    back: () => jump(-BACK),
    random: () => useRandom.getState().pick?.(),
  }
  run[action]()
}

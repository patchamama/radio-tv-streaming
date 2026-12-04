import { playerElement } from '../player/element'
import { useRandom } from '../random'
import type { Action } from './store'

const FORWARD = 30
const BACK = 15

/**
 * Moves to the next or previous card of the open page: a channel or episode starts playing,
 * anything without sound (a news story) is brought into view.
 */
export function stepCard(area: HTMLElement, step: 1 | -1) {
  const cards = [...area.querySelectorAll<HTMLElement>('ul.cards > li')]
  const playing = cards.findIndex((c) => c.getAttribute('aria-current') === 'true')
  const marked = cards.findIndex((c) => c.hasAttribute('data-here'))
  // A mark on a card that cannot play is where the reader is, whatever sounds elsewhere.
  const reading = marked >= 0 && !cards[marked].querySelector('[data-play]')
  const at = reading || playing < 0 ? marked : playing
  const inView = Math.max(0, cards.findIndex((c) => c.getBoundingClientRect().bottom > 0))
  const target = cards[at < 0 ? inView : at + step]
  if (!target) return
  cards.forEach((c) => c.removeAttribute('data-here'))
  target.setAttribute('data-here', '')
  target.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  target.querySelector<HTMLButtonElement>('[data-play]')?.click()
}

export function runAction(action: Action, area: HTMLElement, section: (step: 1 | -1) => void) {
  const element = playerElement.current
  const jump = (seconds: number) => {
    if (element) element.currentTime = Math.max(0, element.currentTime + seconds)
  }
  const run: Record<Action, () => void> = {
    none: () => {},
    'section-next': () => section(1),
    'section-prev': () => section(-1),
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

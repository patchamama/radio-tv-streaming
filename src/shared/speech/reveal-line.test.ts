import { bringIntoView } from './fit'

const box = (top: number, bottom: number) => ({ top, bottom, left: 0, right: 0, width: 0, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect

function setup(line: DOMRect, body: DOMRect) {
  document.body.innerHTML = '<div class="panel-body"><ol class="transcript"><li>x</li></ol></div>'
  const panel = document.querySelector('.panel-body') as HTMLElement
  const item = document.querySelector('li') as HTMLElement
  panel.getBoundingClientRect = () => body
  item.getBoundingClientRect = () => line
  panel.scrollTop = 100
  return { panel, item }
}

it('scrolls the player down to a line that lies below what it shows', () => {
  const { panel, item } = setup(box(520, 560), box(0, 500))
  bringIntoView(item)
  expect(panel.scrollTop).toBe(100 + 60 + 6)
})

it('scrolls it up to a line above, and leaves a line in view alone', () => {
  const above = setup(box(-30, 10), box(0, 500))
  bringIntoView(above.item)
  expect(above.panel.scrollTop).toBe(100 - 30 - 6)
  const inside = setup(box(100, 140), box(0, 500))
  bringIntoView(inside.item)
  expect(inside.panel.scrollTop).toBe(100)
})

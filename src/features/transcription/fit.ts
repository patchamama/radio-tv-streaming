const SMALLEST = 80
const MARGIN = 14

/**
 * Makes the transcript end where the player ends, whatever stands above it (a picture, options):
 * otherwise its last line would be below the screen.
 */
export function fitInPlayer(list: HTMLElement) {
  const player = list.closest<HTMLElement>('section')
  const body = list.closest<HTMLElement>('.panel-body')
  if (!player || !body) return
  const limit = parseFloat(getComputedStyle(player).maxHeight)
  const height = Number.isFinite(limit) ? limit : player.clientHeight
  // Measured from the start of the scrolled content, so that having scrolled changes nothing.
  const above = list.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop + (body.getBoundingClientRect().top - player.getBoundingClientRect().top)
  const room = Math.floor(height - above - MARGIN)
  if (height > 0) list.style.maxHeight = `${Math.max(SMALLEST, room)}px`
  // With very little room even the smallest list may start too low: bring its end into view.
  const hidden = list.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom
  if (hidden > 1) body.scrollTop += hidden
}

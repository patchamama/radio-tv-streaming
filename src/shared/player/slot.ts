import { useLayoutEffect, useRef } from 'react'
import { create } from 'zustand'
import { usePrefs } from '../i18n/prefs'

/** Room that playing cards on screen keep for the player. */
export const useSlots = create<{ slots: HTMLElement[] }>()(() => ({ slots: [] }))

export const addSlot = (slot: HTMLElement) => useSlots.setState((s) => ({ slots: [...s.slots, slot] }))
export const removeSlot = (slot: HTMLElement) => useSlots.setState((s) => ({ slots: s.slots.filter((o) => o !== slot) }))

/** The room the player takes now, if it is shown inside a card. */
export function useCardSlot(): HTMLElement | undefined {
  const wanted = usePrefs((s) => s.playerInCard && s.playerPanel === 'normal')
  const slot = useSlots((s) => s.slots[0])
  return wanted ? slot : undefined
}

function lay(player: HTMLElement, slot: HTMLElement) {
  const at = slot.getBoundingClientRect()
  const parent = player.offsetParent
  const from = parent && parent !== document.body && parent !== document.documentElement ? parent.getBoundingClientRect() : { top: -window.scrollY, left: -window.scrollX }
  slot.style.height = `${player.offsetHeight}px`
  player.style.top = `${at.top - from.top}px`
  player.style.left = `${at.left - from.left}px`
  player.style.width = `${at.width}px`
}

function release(player: HTMLElement, slot: HTMLElement) {
  slot.style.height = ''
  player.style.top = player.style.left = player.style.width = ''
}

/**
 * Lays the player over the room of its card. Only styles change: moving the audio or video
 * to another place of the page would start it again.
 */
export function useDock(slot: HTMLElement | undefined) {
  const player = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = player.current
    if (!el || !slot) return
    const place = () => lay(el, slot)
    place()
    const sizes = window.ResizeObserver && new ResizeObserver(place)
    for (const watched of [el, slot, document.body]) sizes?.observe(watched)
    const events = ['resize', 'scroll', 'animationend', 'transitionend']
    for (const name of events) window.addEventListener(name, place, true)
    // Cards can move without changing size, when what is above them arrives late.
    const timer = setInterval(place, 300)
    return () => {
      clearInterval(timer)
      sizes?.disconnect()
      for (const name of events) window.removeEventListener(name, place, true)
      release(el, slot)
    }
    // Only another slot starts over: giving its room back on every change would jump the page up.
  }, [slot])
  return player
}

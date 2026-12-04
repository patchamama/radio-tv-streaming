import { useEffect } from 'react'
import { useUpdate } from '../update-store'
import { UpdateAction } from './UpdateAction'

const EVERY = 15 * 60_000

/** Appears beside the version when a later one has been published. */
export function UpdateButton() {
  const { next, check } = useUpdate()

  useEffect(() => {
    const visible = () => document.visibilityState === 'visible' && void check()
    void check()
    const timer = setInterval(() => void check(), EVERY)
    document.addEventListener('visibilitychange', visible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [check])

  return next ? <UpdateAction version={next} /> : null
}

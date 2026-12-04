import type { ReactNode } from 'react'
import { ScrollRow } from './ScrollRow'

/** The header menu: folded into one sliding line, or unfolded so everything is in sight. */
export function MenuLine({ folded, current, children }: { folded: boolean; current: string; children: ReactNode }) {
  const width = 'w-full md:w-auto md:flex-1'
  if (!folded) return <div className={`min-w-0 ${width}`}>{children}</div>
  return (
    <ScrollRow current={current} className={width}>
      {children}
    </ScrollRow>
  )
}

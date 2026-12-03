import type { ReactNode } from 'react'
import { Labeled } from './Labeled'
import { ScrollRow } from './ScrollRow'

interface Option {
  value: string
  text: string
  icon: ReactNode
  always?: boolean
}

export function Chips({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}) {
  return (
    <ScrollRow current={value} className="w-full">
      <div role="radiogroup" aria-label={label} className="flex w-max items-center gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className="chip"
            onClick={() => onChange(o.value)}
          >
            <Labeled icon={o.icon} text={o.text} always={o.always} />
          </button>
        ))}
      </div>
    </ScrollRow>
  )
}

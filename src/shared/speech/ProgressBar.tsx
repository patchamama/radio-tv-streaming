/** How far something has come, from 0 to 1, as a bar with its figure. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="meter flex w-full items-center gap-3 text-sm">
      <progress className="bar" max={1} value={value} aria-label={label} />
      <span className="w-11 text-right font-semibold tabular-nums">{Math.round(value * 100)}%</span>
    </div>
  )
}

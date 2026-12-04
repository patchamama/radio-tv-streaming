export function PlayButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" data-play className="icon-action" aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M8 5v14l11-7z" />
      </svg>
    </button>
  )
}

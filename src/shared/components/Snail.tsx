/** A snail with headphones, in no hurry at all. */
export function Snail({ label }: { label: string }) {
  return (
    <svg className="snail" role="img" aria-label={label} viewBox="0 0 200 130" width="200" height="130">
      <g className="snail-notes" fill="currentColor" fontSize="20">
        <text x="150" y="28">♪</text>
        <text x="172" y="46">♫</text>
        <text x="132" y="14">♪</text>
      </g>
      <path className="snail-trail" d="M6 116H70" stroke="#94a3b8" strokeWidth="4" strokeDasharray="6 8" strokeLinecap="round" fill="none" />
      <g className="snail-body">
        <path d="M30 112c30 4 90 6 120-2 14-4 22-18 20-34-2-14-20-16-24-4-4 14-6 20-20 22-24 4-70 0-96 18z" fill="#f4b86a" />
        <circle cx="82" cy="68" r="40" fill="#9333ea" />
        <path d="M82 68m0-6a6 6 0 1 1-6 6a13 13 0 1 1 13 13a21 21 0 1 1-21-21a29 29 0 0 1 29-8" stroke="#f5d0fe" strokeWidth="5" fill="none" strokeLinecap="round" />
        <g className="snail-head">
          <path d="M150 76L142 46M164 76l10-30" stroke="#f4b86a" strokeWidth="6" strokeLinecap="round" />
          <g fill="#fff" stroke="#1e1b4b" strokeWidth="2">
            <circle cx="141" cy="42" r="9" />
            <circle cx="176" cy="42" r="9" />
          </g>
          <g className="snail-eyes" fill="#1e1b4b">
            <circle cx="143" cy="43" r="3.5" />
            <circle cx="173" cy="43" r="3.5" />
          </g>
          <path d="M139 78a21 20 0 0 1 36 0" stroke="#1e1b4b" strokeWidth="5" fill="none" />
          <rect x="133" y="74" width="11" height="18" rx="5" fill="#f43f5e" />
          <rect x="170" y="74" width="11" height="18" rx="5" fill="#f43f5e" />
          <path d="M150 95q8 7 16 0" stroke="#1e1b4b" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

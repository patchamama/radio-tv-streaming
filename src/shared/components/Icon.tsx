const PATHS = {
  radio: 'M4 9h16v11H4zM4 9l12-6M8 14.5a1.5 1.5 0 1 0 .01 0M13 13h4M13 17h4',
  tv: 'M3 6h18v12H3zM8 22h8M9 2l3 4 3-4',
  news: 'M4 4h13v16H5a1 1 0 0 1-1-1zM17 8h3v11a1 1 0 0 1-2 0M7 8h7M7 12h7M7 16h4',
  podcast: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
  youtube: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  audiobooks: 'M4 18v-6a8 8 0 0 1 16 0v6M4 15h3v5H4zM17 15h3v5h-3z',
  search: 'M11 4a7 7 0 1 0 .01 0M16 16l5 5',
  library: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z',
  settings:
    'M12 9a3 3 0 1 0 .01 0M10.3 3h3.4l.5 2.6 1.6.9 2.5-.9 1.7 3-2 1.7v1.9l2 1.7-1.7 3-2.5-.9-1.6.9-.5 2.6h-3.4l-.5-2.6-1.6-.9-2.5.9-1.7-3 2-1.7v-1.9l-2-1.7 1.7-3 2.5.9 1.6-.9z',
  all: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  culture: 'M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0',
  documentary: 'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',
  youth: 'M13 2L4 14h7l-1 8 9-12h-7z',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  learning: 'M2 9l10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6M22 9v6',
  phone: 'M7 2h10v20H7zM11 18h2',
  key: 'M8 10a5 5 0 1 0 .01 0M12 14l9-9M17 9l3 3',
  palette: 'M12 3a9 9 0 1 0 0 18c2 0 1-3 3-3h3c2 0 3-2 3-6a9 9 0 0 0-9-9zM7.5 11h.01M10 7h.01M15 7h.01',
  plus: 'M12 5v14M5 12h14',
  data: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  text: 'M5 6V4h14v2M12 4v16M9 20h6',
  play: 'M8 5v14l11-7z',
  pause: 'M9 5v14M15 5v14',
  mediathek: 'M3 7h18v13H3zM7 4h10M10 10v7l6-3.5z',
  record: 'M12 3a9 9 0 1 0 .01 0zM12 8.5a3.5 3.5 0 1 0 .01 0z',
  stopSave: 'M12 3a9 9 0 1 0 .01 0zM9 9h6v6H9z',
  savedText: 'M4 5h10M4 10h7M4 15h6M4 20h6M14 11v9l7-4.5z',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  index: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l4 2',
  expand: 'M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7',
  normal: 'M4 14h6v6M10 14l-7 7M20 10h-6V4M14 10l7-7',
  minimize: 'M5 19h14',
  close: 'M6 6l12 12M18 6L6 18',
  refresh: 'M21 12a9 9 0 0 1-15.5 6.200M3 12a9 9 0 0 1 15.5-6.200M18.5 2v4h-4M5.5 22v-4h4',
  offline: 'M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1 0 8M12 11v9m-3-3 3 3 3-3',
  download: 'M12 4v11m-4-4 4 4 4-4M5 20h14',
  saved: 'M5 13l4 4L19 7M5 20h14',
  failed: 'M12 8v5m0 3h.01M12 3 2 20h20Z',
  pin: 'M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6m3 11v5',
  trash: 'M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13',
  channel: 'M4 6h11M4 12h11M4 18h7m8-8v8l4-4Z',
  alarm: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4l3 2M5 3 2 6m17-3 3 3',
  gesture: 'M9 11V5a1.5 1.5 0 0 1 3 0v6m0-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2-2l2 2',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 10.5l6.8-4M8.6 13.5l6.8 4',
  dockRight: 'M3 4h18v16H3zM14 4v16M17.5 9v6',
  dockLeft: 'M3 4h18v16H3zM10 4v16M6.5 9v6',
  dockTop: 'M3 4h18v16H3zM3 10h18M9 7h6',
  dockBottom: 'M3 4h18v16H3zM3 14h18M9 17h6',
  fold: 'M7 15l5-5 5 5',
  unfold: 'M7 9l5 5 5-5',
  random: 'M3 7h3l10 10h5M3 17h3l3-3M14 9l2-2h5M18 4l3 3-3 3M18 14l3 3-3 3',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  article: 'M6 2h9l5 5v15H6zM14 2v6h6M9 12h8M9 16h8M9 8h2',
  web: 'M12 3a9 9 0 1 0 .01 0M3 12h18M12 3c6 5 6 13 0 18-6-5-6-13 0-18',
  more: 'M6 15l6-6 6 6',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  )
}

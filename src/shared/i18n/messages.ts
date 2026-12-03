export const LANGS = ['es', 'en', 'de'] as const
export type Lang = (typeof LANGS)[number]

const es = {
  language: 'Idioma', live: 'En vivo', player: 'Reproductor', playError: 'No se pudo reproducir esta fuente.',
  speed: 'Velocidad', close: 'Cerrar', listen: 'Escuchar', watch: 'Ver', site: 'Sitio web', open: 'Abrir',
  edition: 'Edición', category: 'Categoría', level: 'Nivel', all: 'Todos', filterText: 'Filtrar por nombre',
  loading: 'Cargando…', loadError: 'No se pudo cargar.', empty: 'Sin resultados.',
  'cat.news': 'Noticias', 'cat.culture': 'Cultura', 'cat.documentary': 'Documental', 'cat.youth': 'Joven',
  'cat.learning': 'Aprendizaje',
  'nav.radio': 'Radio',
  views: 'vistas', play: 'Reproducir', more: 'Ver más', 'nav.tv': 'Televisión', 'nav.news': 'Noticias', 'nav.podcast': 'Podcasts', 'nav.youtube': 'Videos',
}

export type MessageKey = keyof typeof es

const en: typeof es = {
  language: 'Language', live: 'Live', player: 'Player', playError: 'This source could not be played.',
  speed: 'Speed', close: 'Close', listen: 'Listen to', watch: 'Watch', site: 'Website', open: 'Open',
  edition: 'Edition', category: 'Category', level: 'Level', all: 'All', filterText: 'Filter by name',
  loading: 'Loading…', loadError: 'Could not load.', empty: 'No results.',
  'cat.news': 'News', 'cat.culture': 'Culture', 'cat.documentary': 'Documentary', 'cat.youth': 'Youth',
  'cat.learning': 'Learning',
  'nav.radio': 'Radio',
  views: 'views', play: 'Play', more: 'Load more', 'nav.tv': 'TV', 'nav.news': 'News', 'nav.podcast': 'Podcasts', 'nav.youtube': 'Videos',
}

const de: typeof es = {
  language: 'Sprache', live: 'Live', player: 'Player', playError: 'Diese Quelle kann nicht abgespielt werden.',
  speed: 'Tempo', close: 'Schließen', listen: 'Anhören:', watch: 'Ansehen:', site: 'Webseite', open: 'Öffnen',
  edition: 'Ausgabe', category: 'Kategorie', level: 'Niveau', all: 'Alle', filterText: 'Nach Name filtern',
  loading: 'Wird geladen…', loadError: 'Laden fehlgeschlagen.', empty: 'Keine Ergebnisse.',
  'cat.news': 'Nachrichten', 'cat.culture': 'Kultur', 'cat.documentary': 'Doku', 'cat.youth': 'Jugend',
  'cat.learning': 'Lernen',
  'nav.radio': 'Radio',
  views: 'Aufrufe', play: 'Abspielen', more: 'Mehr laden', 'nav.tv': 'Fernsehen', 'nav.news': 'Nachrichten', 'nav.podcast': 'Podcasts', 'nav.youtube': 'Videos',
}

export const messages: Record<Lang, typeof es> = { es, en, de }

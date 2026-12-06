export type OwlLang = 'es' | 'en' | 'de'

/** Words of encouragement of the owl, for a right answer and for a wrong one, in the languages of the app. */
export const PHRASES: Record<OwlLang, { right: string[]; wrong: string[] }> = {
  es: {
    right: ['¡Muy bien! Sigue así.', '¡Excelente memoria!', '¡Eso es! Vas volando.', 'Cada palabra cuenta, y esa ya es tuya.', '¡Sabia elección!', '¡Bravo! La práctica da frutos.', 'Tu vocabulario crece, pluma a pluma.', '¡Así se aprende!'],
    wrong: ['No pasa nada: equivocarse también enseña.', 'Casi. La próxima vez seguro que sí.', 'Hasta las lechuzas repasan dos veces.', 'Ánimo, la repetición hace al maestro.', 'Esta palabra volverá, y la dominarás.', 'Respira y vuelve a intentarlo.', 'Cada error acerca al acierto.', 'Poco a poco se llega lejos.'],
  },
  en: {
    right: ['Well done! Keep it up.', 'Excellent memory!', 'That is it! You are flying.', 'Every word counts, and that one is yours now.', 'A wise choice!', 'Bravo! Practice pays off.', 'Your vocabulary grows, feather by feather.', 'That is how you learn!'],
    wrong: ['No worries: mistakes teach too.', 'Almost. Next time for sure.', 'Even owls review twice.', 'Cheer up, repetition makes the master.', 'This word will come back, and you will know it.', 'Take a breath and try again.', 'Every mistake brings you closer.', 'Little by little you go far.'],
  },
  de: {
    right: ['Sehr gut! Weiter so.', 'Ausgezeichnetes Gedächtnis!', 'Genau! Du fliegst.', 'Jedes Wort zählt, und dieses gehört jetzt dir.', 'Eine weise Wahl!', 'Bravo! Üben zahlt sich aus.', 'Dein Wortschatz wächst, Feder für Feder.', 'So lernt man!'],
    wrong: ['Nicht schlimm: Auch Fehler lehren.', 'Fast. Beim nächsten Mal klappt es.', 'Sogar Eulen wiederholen zweimal.', 'Kopf hoch, Wiederholung macht den Meister.', 'Dieses Wort kommt wieder, und dann sitzt es.', 'Atme durch und versuche es noch einmal.', 'Jeder Fehler bringt dich näher.', 'Schritt für Schritt kommt man weit.'],
  },
}

export const phrase = (lang: string, right: boolean, pick: () => number = Math.random): string => {
  const list = PHRASES[(lang in PHRASES ? lang : 'en') as OwlLang][right ? 'right' : 'wrong']
  return list[Math.floor(pick() * list.length) % list.length]
}

/** How often the owl shows up after an answer: now and then, not every time. */
export const OWL_CHANCE = 0.3

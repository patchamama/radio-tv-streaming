import { tidy } from './tidy'

it.each([
  ['Und dann , , , , , , , , , , ging er.', 'Und dann... ging er.'],
  ['Ja,,,,,,,,,,,,,,,,,,,,', 'Ja...'],
  ['Warte...... bitte!!!!!', 'Warte... bitte...'],
  ['- - - - Nachrichten', '... Nachrichten'],
  ['das das das das das das ist gut', 'das... ist gut'],
  ['Ich bin da, ich bin da, ich bin da, ich bin da, ich bin da.', 'Ich bin da...'],
  ['aaaaaaaaaaaaaaaaaaaa', 'aaa...'],
])('puts three dots where the model got stuck: %s', (heard, written) => {
  expect(tidy(heard)).toBe(written)
})

it.each([
  'Nein, nein, nein! Wirklich?!',
  'Er sagte: "Gut." – Dann ging er ...',
  'Um 20.000 Uhr, am 4.12.2026, kostete es 1,5 Euro.',
  'Die Schifffahrt auf dem See… sehr, sehr schön.',
  'Es waren 1000000 Menschen.',
])('leaves ordinary writing alone: %s', (text) => {
  expect(tidy(text)).toBe(text)
})

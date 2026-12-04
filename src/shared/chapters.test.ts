import { chaptersOf } from './chapters'

it('reads the times of a video description, wherever they sit on the line', () => {
  const text = `Learn German!\n\n0:00 Intro\n(02:15) - Das Passiv\nBeispiele 1:02:03\n[1:10:00] | Ende\nFollow me at 10 sites`
  expect(chaptersOf(text)).toEqual([
    { time: 0, title: 'Intro' },
    { time: 135, title: 'Das Passiv' },
    { time: 3723, title: 'Beispiele' },
    { time: 4200, title: 'Ende' },
  ])
})

it('orders them and drops repeats', () => {
  expect(chaptersOf('3:00 B\n1:00 A\n3:00 B again').map((c) => c.title)).toEqual(['A', 'B'])
})

it.each(['', 'Live every day at 20:00', 'Version 1:5, ratio 3:2', '10:00 only one', '0:75 bad\n0:99 worse'])('finds no index in %j', (text) => {
  expect(chaptersOf(text)).toEqual([])
})

it('drops the length that some lists write after each entry', () => {
  expect(chaptersOf('0:00:00 01.mp4 (0:10:35)\n0:10:35 02.mp4 (0:15:33)\n0:26:08 Part (two)')).toEqual([
    { time: 0, title: '01.mp4' },
    { time: 635, title: '02.mp4' },
    { time: 1568, title: 'Part (two)' },
  ])
})

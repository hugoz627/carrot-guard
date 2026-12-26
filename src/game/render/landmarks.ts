import type { PropKind, Tile } from '../types'
import { ink, Pen, tau } from './ink'

export function landmark(p: Pen, kind: Tile | 'portal' | 'mystery', exit = false) {
  if (kind === 'hill') {
    p.rect(-44, -36, 88, 80, 16, '#b87433', ink, 3)
    p.rect(-44, -43, 88, 77, 16, p.gradient(-43, 79, '#fff9ab', '#ffc438'), '#8c5628', 4)
    p.rect(-35, -35, 70, 60, 11, '#ffdf64', '#fffbc7', 3)
    const d = 'M-17 10 L0 -1 L17 10 M-17 -6 L0 -17 L17 -6'
    p.line(d, '#bb6727', 12)
    p.line(d, '#fffdeb', 6)
  } else if (kind === 'ice') {
    p.rect(-42, -42, 84, 84, 16, p.gradient(-42, 84, '#98f8ff', '#4ea7ff'), '#3569be', 3)
    p.path('M-40 11 L12 -40 H36 L-40 34Z M40 -18 V-7 L-7 40 H-18Z', '#fff9')
    p.line('M-16 14 L0 2 L16 14 M-16 -4 L0 -16 L16 -4', '#286dc9', 10)
    p.star(-28, -25, 12, 'white', undefined, 2, 4)
  } else if (kind === 'shoal') {
    p.rect(-43, -43, 86, 86, 16, p.gradient(-42, 84, '#37c1cd', '#78f4e0'), '#258eab', 4)
    for (const dy of [-13, 9])
      p.group(0, dy, 1, () => {
        p.line('M-29 1 Q-18 -13 -5 0 Q7 13 26 -1', '#268db6', 10)
        p.line('M-29 -2 Q-18 -16 -5 -3 Q7 10 26 -4', 'white', 5)
      })
    p.oval(28, 24, 6, 6, '#67d7ff', 'white', 2)
  } else if (kind === 'portal') {
    const color = exit ? '#86fff0' : '#ffd463'
    p.oval(0, 0, 44, 44, '#604895', ink, 4)
    p.oval(0, 0, 37, 37, p.gradient(-37, 74, '#251952', '#6d37af', '#23baf7'), color, 6)
    p.line('M-21 15 C8 50 45 2 16 -18 Q-15 -36 -21 -7', '#eeeaff', 3)
    for (let i = 0; i < 6; i++)
      p.group(0, 0, 1, () => p.star(0, -40, 8, color, ink, 1.6, 4), (tau * i) / 6)
    p.label(exit ? '出' : '入', 0, 0, 32, 'white', '#3c235e', 5)
  } else {
    p.rect(-36, -26, 72, 59, 11, p.gradient(-26, 60, '#ea9aff', '#9e56e8'), ink, 4)
    p.rect(-37, -26, 74, 21, 8, '#bd71fb', ink, 3)
    for (const x of [-31, 20]) p.rect(x, -24, 11, 54, 3, '#ffd543', ink, 2)
    p.oval(0, 2, 21, 22, '#793bbd', '#ffeb7c', 3)
    p.label('?', 0, 1, 36, '#fffaaa')
    p.star(30, -26, 14, '#ffeb77', 'white', 3, 4)
    p.star(-25, -34, 8, 'white', undefined, 1, 4)
  }
}

export function souvenir(p: Pen, kind: PropKind) {
  if (kind === 'palm') {
    p.oval(0, 69, 62, 14, '#fbb854', ink)
    p.path('M-12 67 Q11 18 -17 -35 H3 Q39 25 23 69Z', p.gradient(-10, 78, '#ffd17e', '#b46935'), ink, 4)
    p.line('M5 13 l14 -4 M5 32 l18 -4 M2 51 l20 -3', '#96532e', 4)
    for (const [a, s] of [
      [-1.75, 1.05],
      [1.8, 1],
      [-0.94, 1.08],
      [0.86, 1],
      [-0.28, 0.76],
      [-2.42, 0.9],
      [2.3, 0.88],
    ])
      p.group(
        -5,
        -28,
        s,
        () => {
          p.path(
            'M0 0 Q-36 -42 3 -82 Q-3 -55 14 -43 L8 -40 L16 -32 Q19 -14 0 0Z',
            p.gradient(-80, 78, '#d2f64b', '#40bc69', '#178556'),
            ink,
            3.6,
          )
          p.line('M-1 -6 Q-4 -26 -6 -48', '#32844c', 3)
        },
        a,
      )
    for (const [x, y] of [
      [-18, -14],
      [10, -14],
      [-5, -4],
    ]) {
      p.oval(x, y, 13, 14, '#a4562e', ink)
      p.oval(x - 4, y - 5, 4, 3, '#ffbd76')
    }
  } else if (kind === 'parasol') {
    p.line('M-11 33 L3 -15', ink, 10)
    p.line('M-11 33 L3 -15', '#ffecb6', 4)
    p.group(
      2,
      -10,
      1,
      () => {
        p.path(
          'M-42 9 Q-36 -22 0 -25 Q34 -24 42 9 Q32 20 22 9 Q1 23 -20 9 Q-31 19 -42 9Z',
          p.gradient(-24, 40, '#ff9585', '#e64756'),
          ink,
        )
        p.path('M-20 9 Q-16 -16 0 -24 Q17 -16 22 9 Q1 23 -20 9Z', '#fff5c9', ink, 2)
        p.oval(0, -25, 5, 5, '#ffca3e', ink, 2)
      },
      0.29,
    )
  } else if (kind === 'coral') {
    p.oval(0, 28, 34, 10, '#f4ba7d', ink)
    const d = 'M-4 24 Q6 -6 -7 -32 M-2 10 Q-29 9 -27 -15 M-3 -9 Q16 -12 16 -30 M0 18 Q28 20 29 -4'
    p.line(d, ink, 17)
    p.line(d, p.gradient(-33, 64, '#ffb38a', '#f04c5f'), 11)
    p.line('M-8 -32 l1 5 M-28 -15 v6 M16 -30 v4 M29 -3 v4', '#ffeabc', 4)
  } else if (kind === 'shellStar') {
    p.group(
      0,
      0,
      1,
      () => {
        p.star(0, 0, 42, p.gradient(-42, 84, '#ffa674', '#f45b37'), ink, 3, 5, 0.48)
        for (let i = 0; i < 5; i++)
          p.group(0, 0, 1, () => p.oval(0, -21, 3, 5, '#ffefac'), (i * tau) / 5)
        p.oval(0, 0, 6, 6, '#ffe584')
      },
      0.26,
    )
  } else if (kind === 'driftwood') {
    p.path(
      'M-75 -4 L-54 -1 L-65 -19 L14 -12 L34 -32 L44 -25 L38 -13 L79 -8 L69 9 L79 24 L-72 22Z',
      p.gradient(-22, 45, '#ffdfa6', '#b37952'),
      ink,
      4,
    )
    p.line('M-39 -5 Q-20 2 3 -3 M-34 11 Q4 16 20 7 T54 6', '#915734', 4)
    p.oval(-63, 9, 9, 13, '#f7c181', ink, 2)
    p.oval(32, 3, 8, 5, '#b57042', ink, 2)
  } else if (kind === 'dial') {
    p.oval(0, 4, 79, 78, '#785099', ink, 5)
    p.oval(0, -2, 78, 77, p.gradient(-77, 154, '#fffa8d', '#ed9042'), ink, 5)
    p.oval(0, -2, 63, 63, p.gradient(-60, 120, '#302659', '#7b63bc'), ink)
    for (let i = 0; i < 12; i++)
      p.group(0, -2, 1, () => p.line('M0 -51 V-59', '#ffdb77', 4), (tau * i) / 12)
    p.group(
      0,
      -2,
      1,
      () => {
        p.star(0, 0, 57, '#ffdd79', ink, 3, 4, 0.36)
        p.star(0, 0, 35, '#76f3fe', ink, 3, 4, 0.44)
        p.oval(0, 0, 10, 10, '#f692ff', ink)
      },
      0.37,
    )
  } else if (kind === 'hat') {
    p.oval(0, 21, 40, 13, '#a375fa', ink)
    p.path(
      'M-25 17 Q-13 -43 9 -40 L28 -27 L13 -26 Q12 -8 26 17Z',
      p.gradient(-40, 60, '#c48aff', '#493896'),
      ink,
    )
    p.path('M-22 4 Q0 9 20 3 L25 13 Q0 20 -24 14Z', '#ff8d52', ink, 2)
    p.star(0, 9, 11, '#ffea59', ink, 2)
    p.star(26, -25, 8, '#fff492', ink, 1.5, 4)
  } else if (kind === 'gemcap') {
    p.rect(-14, -1, 28, 36, 12, p.gradient(0, 33, '#aa6eff', '#a8ffff'), ink)
    p.path(
      'M-38 2 L-28 -21 L0 -39 L28 -21 L38 2 L25 12 H-25Z',
      p.gradient(-39, 54, '#cdfbff', '#75aeff', '#c675ff'),
      ink,
    )
    p.path('M-25 -18 L-10 -12 L1 -36 L10 -12 L25 -18 L14 0 L-14 0Z', '#ffffff78')
    p.star(5, -7, 14, 'white', undefined, 1, 4)
  } else if (kind === 'ore') {
    p.oval(0, 25, 77, 13, '#846bc3', ink)
    for (const x of [-53, 47, -28, 21, 0])
      p.group(
        x,
        25,
        1 - Math.abs(x) / 160,
        () => {
          p.path(
            'M-17 -2 L-21 -41 L0 -68 L21 -41 L15 -1Z',
            p.gradient(-61, 64, '#fdf4ff', x ? '#cf7dff' : '#80eeff', '#565dd1'),
            ink,
          )
          p.path('M-18 -41 L0 -65 L-6 -40 L1 -4Z M0 -65 L18 -40 L6 -37Z', '#ffffffbc')
        },
        x * 0.008,
      )
    p.star(12, -25, 11, 'white', undefined, 1, 4)
  } else {
    const night = kind === 'meteor'
    p.rect(-36, -27, 72, 58, 12, night ? '#6e4a9d' : '#995238', ink, 4)
    p.rect(-35, -30, 70, 30, 10, night ? '#a675ff' : '#35b8c9', ink)
    for (const x of [-29, 19]) p.rect(x, -28, 10, 56, 3, '#ffd450', ink, 2)
    p.rect(-37, -8, 74, 11, 4, '#ffdb58', ink, 2)
    if (night) p.star(0, 1, 18, '#80fbff', ink, 2, 4)
    else p.path('M-13 -8 L0 -16 L13 -8 L9 10 H-9Z', '#ffee96', ink, 2)
    p.oval(0, 1, 4, 5, ink)
    p.star(28, -26, 14, '#fefb88', 'white', 2, 4, 0.38)
  }
}

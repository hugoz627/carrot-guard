import type { Outfit, Theme } from '../types'
import { carrot, leaf, monster } from './characters'
import { ink, Pen, random, tau } from './ink'

export function flower(p: Pen, x: number, y: number, s: number, color: string) {
  p.group(x, y, s, () => {
    for (let i = 0; i < 5; i++) p.group(0, 0, 1, () => p.oval(0, -8, 5.8, 7.5, color), (i * tau) / 5)
    p.oval(0, 0, 5.5, 5.5, '#f9b33d')
  })
}
function cloud(p: Pen, x: number, y: number, s: number) {
  p.group(x, y, s, () => {
    const d =
      'M-110 0 Q-129 -33 -85 -31 C-79 -69 -46 -71 -21 -56 C-4 -115 76 -93 74 -41 Q115 -42 118 -8 Q142 -6 137 3 Q25 18 -110 0Z'
    p.group(0, 8, 1, () => p.path(d, '#d8fbf7'))
    p.path(d, '#fffef1')
    p.oval(-129, 2, 13, 5, '#fffef1')
  })
}
function windmill(p: Pen, x: number, y: number, s: number) {
  p.group(x, y, s, () => {
    p.path('M-56 8 L-40 -126 L40 -126 L56 8Z', '#ffedbf', '#a17055', 4)
    p.rect(-16, -42, 32, 59, 15, '#b87a54', '#91543d', 4)
    p.rect(-11, -85, 22, 29, 9, '#81c6cd', '#a4664b', 4)
    p.path('M-63 -113 Q-27 -179 0 -181 Q27 -179 63 -113Z', '#ef7755', '#925345', 4)
    p.line('M-59 -112 H59', '#91543d', 7)
    for (let i = 0; i < 4; i++)
      p.group(
        0,
        -118,
        1,
        () => {
          p.line('M0 0 V-104', '#935530', 7)
          p.path('M-3 -33 H19 L28 -112 H-3Z', '#fff8d8', '#956241', 4)
          p.line('M0 -70 H21 M0 -97 H24 M0 -46 H18', '#e5bd8d', 3)
        },
        0.55 + (i * tau) / 4,
      )
    p.oval(0, -118, 13, 13, '#ffba52', '#91543d', 4)
  })
}
// 背景按视口宽度延展，中心内容始终处在同一坐标系。
export function landscape(p: Pen, w: number, h: number, pad: number, padY: number, theme: Theme) {
  const snow = theme === 'frost'
  const rnd = random(75),
    horizon = h * 0.59
  const l = -pad - 20,
    r = w + pad + 20,
    b = h + padY + 20
  if (theme === 'cosmos' || theme === 'bay') {
    const night = theme === 'cosmos'
    p.rect(
      l,
      -padY - 20,
      r - l,
      b + padY + 40,
      0,
      night
        ? p.gradient(-padY, h + padY, '#25215c', '#73499f', '#e488bb')
        : p.gradient(0, h, '#58c8fc', '#fff9c5', '#ffde76'),
    )
    for (let i = 0; i < 125; i++)
      p.star(
        l + rnd() * (r - l),
        rnd() * (b + padY) - padY,
        2 + rnd() * 6,
        '#fffdf1ae',
        undefined,
        1,
        4,
        0.35,
      )
    p.oval(w * 0.8, h * 0.26, 83, 83, night ? '#fff7bf' : '#ffe462', '#fffce2', 7)
    if (night) {
      for (const [x, y, s] of [
        [0.82, 0.23, 16],
        [0.76, 0.26, 11],
        [0.83, 0.31, 10],
      ])
        p.oval(w * x, h * y, s, s, '#f9e5a4')
      for (let i = 0; i < 13; i++)
        p.group(l + rnd() * (r - l), rnd() * h * 0.55, 1, () => {
          p.line('M0 0 l62 -28', '#ffffff85', 4)
          p.star(0, 0, 12, '#feed97', undefined, 1, 4)
        })
    } else {
      cloud(p, w * 0.07, h * 0.25, 0.82)
      cloud(p, w * 0.91, h * 0.35, 0.6)
    }
    for (let i = 0; i < 3; i++)
      for (let x = l; x < r + 100; x += 142) {
        p.oval(
          x,
          horizon + i * 86,
          162,
          65 + rnd() * 46,
          (night ? ['#615197', '#4e3c87', '#393579'] : ['#50c8da', '#5be2df', '#ffdf8e'])[i],
        )
      }
    p.rect(l, horizon + 180, r - l, b - horizon, 0, night ? '#393579' : '#ffdf8e')
    for (let i = 0; i < 85; i++)
      p.oval(
        l + rnd() * (r - l),
        horizon + 100 + rnd() * (b - horizon - 100),
        4 + rnd() * 24,
        4,
        '#ffffff61',
      )
    return
  }
  p.rect(
    l,
    -padY - 20,
    r - l,
    b + padY + 40,
    0,
    p.gradient(
      -padY,
      horizon + padY,
      snow ? '#86a6ee' : '#66c9fa',
      snow ? '#c9efff' : '#acf2ff',
      '#fff5c6',
    ),
  )
  for (let i = 0; i < 32; i++)
    p.oval(l + rnd() * (r - l), rnd() * h * 0.52, 2 + rnd() * 5, 2, '#ffffff82')
  p.group(w * 0.77, h * 0.26, 0.95, () => {
    for (let i = 0; i < 14; i++)
      p.group(0, 0, 1, () => p.line('M0 -106 L0 -124', '#fffcc0', 9), (i * tau) / 14)
    p.oval(0, 0, 91, 91, '#fff898', '#fffeed', 7)
    p.oval(-35, -36, 18, 10, '#fffcdc', undefined, 0, -0.54)
  })
  cloud(p, w * 0.04, h * 0.18, 0.86)
  cloud(p, w * 0.52, h * 0.12, 0.59)
  cloud(p, w * 0.98, h * 0.31, 1.12)
  cloud(p, w * 0.63, h * 0.39, 0.67)
  for (let row = 0; row < 2; row++) {
    for (let x = l - 30; x < r + 180; x += 160 + rnd() * 95) {
      const a = 125 + rnd() * 80,
        ht = 90 + rnd() * 85 - row * 44
      const color = snow ? ['#b2cdf1', '#a5c5e8'] : ['#85d5bb', '#61c596']
      p.oval(x, horizon + 8, a, ht, color[row])
      p.oval(x - 32, horizon - ht + 24, 43, 11, '#ffffff47', undefined, 0, -0.23)
    }
  }
  windmill(p, w * 0.91, horizon + 8, 0.94)
  for (let x = l; x < r + 60; x += 30 + rnd() * 48) {
    const y = horizon + rnd() * 25,
      ht = 38 + rnd() * (x > w * 0.83 ? 10 : 80)
    p.oval(x, y - ht * 0.35, ht * 0.42, ht * 0.65, snow ? '#7fafd6' : '#59af70')
    p.oval(x - 7, y - ht * 0.52, ht * 0.32, ht * 0.49, snow ? '#e3f7ff' : '#a9dc60')
    p.line('M' + x + ' ' + y + ' v-' + ht * 0.5, snow ? '#6695c1' : '#519b68', 6)
  }
  p.rect(
    l,
    horizon,
    r - l,
    b - horizon,
    0,
    p.gradient(
      horizon,
      b - horizon,
      snow ? '#fff' : '#e4f683',
      snow ? '#d4edff' : '#a8de5c',
      snow ? '#a1defc' : '#65c05c',
    ),
  )
  p.group(w * 0.55, horizon, 1, () => {
    p.path(
      'M-8 0 Q238 12 130 62 C-100 148 -211 202 47 660 H620 C-293 164 538 73 54 0Z',
      snow ? '#c8e7f6' : '#ffe39e',
    )
  })
  for (const side of [-1, 1])
    p.group(side < 0 ? 0 : w, horizon + 42, 1, () => {
      p.c.scale(-side, 1)
      for (const y of [0, 33]) p.rect(-pad - 50, y, pad + 258, 18, 4, '#efb571', '#a86e45', 3)
      for (let x = 188; x > l - 30; x -= 73)
        p.group(
          x,
          6,
          1,
          () => {
            p.rect(-14, -34, 28, 108, 8, '#ffc983', '#aa6946', 3)
            p.line('M-9 -24 V49', '#ffe3a3', 4)
            for (const y of [2, 36]) p.oval(0, y, 3.7, 3.7, '#9e5a3a')
          },
          rnd() * 0.16 - 0.08,
        )
    })
  for (let i = 0; i < 235; i++) {
    const x = l + rnd() * (r - l),
      y = horizon + 10 + rnd() * (b - horizon)
    if (i % 5 === 0) flower(p, x, y, 0.42 + 0.4 * rnd(), i % 4 === 0 ? '#ff9685' : '#fffce0')
    else
      p.oval(x, y, 3 + rnd() * 11, 2 + rnd() * 3, snow ? '#ffffff9a' : i % 2 ? '#f7ffab96' : '#69ba596c')
  }
  for (const side of [-1, 1])
    p.group(side < 0 ? 0 : w, h, 1, () => {
      p.c.scale(-side, 1)
      const limit = w < 850 ? 154 : 275
      for (let i = -pad - 20; i < limit; i += 43) {
        const y = Math.max(0, i) * 0.47 - 54
        p.oval(i, y + padY, 86, 116 + padY, snow ? '#83bee0' : '#459955')
        p.oval(i, y - 48, 72, 61, snow ? '#d8efff' : '#6fc44b')
      }
      for (let i = -pad - 10; i < limit; i += 58) {
        const y = Math.max(0, i) * 0.5 - 40
        leaf(p, i, y, 1.6 + rnd(), rnd() * 1.4 - 0.65)
      }
      for (let i = -pad + 18; i < limit; i += 94) {
        const y = Math.max(0, i) * 0.48 - 64
        flower(p, i, y, 1.3 + rnd() * 0.78, rnd() > 0.48 ? '#fffce9' : '#ff9276')
      }
    })
}
export function hero(p: Pen, portrait: boolean, t: number, outfit: Outfit) {
  const x = portrait ? 350 : 825,
    y = portrait ? 566 : 445
  p.group(x, y, portrait ? 0.86 : 1, () => {
    p.oval(0, 144, 162, 32, '#577c423d')
    p.oval(0, 142, 94, 17, '#476c383d')
    p.group(0, 0, 3.34, () => carrot(p, 10, t, true, 0, outfit), 0.12)
    for (const [dx, dy, s, a] of [
      [-186, 95, 1.55, -0.24],
      [180, 111, 1.58, 0.2],
    ]) {
      p.group(
        dx,
        dy,
        s,
        () => {
          p.shadow(27)
          monster(p, dx < 0 ? 'bud' : 'runner', t)
        },
        a,
      )
    }
    for (const [dx, dy] of [
      [170, -100],
      [-174, -40],
      [140, -166],
      [-195, -83],
    ]) {
      p.star(dx, dy, 14 + 5 * Math.sin(t * 3 + dx), '#fff16b', 'white', 4, 4, 0.35)
    }
  })
}
export function logo(p: Pen, x: number, y: number, s: number) {
  p.group(
    x,
    y,
    s,
    () => {
      const text = '守卫小萝卜'
      const colors = ['#fffcb4', '#fffcb4', '#ffcf55', '#ff9645', '#ff9645']
      for (const layer of [0, 1, 2, 3]) {
        Array.from(text).forEach((ch, i) => {
          p.group(
            (i - 2) * 109,
            [3, -7, 4, -9, -1][i],
            1,
            () => {
              const c = p.c
              c.font = '1000 116px "PingFang SC","Microsoft YaHei",sans-serif'
              c.textAlign = 'center'
              c.textBaseline = 'middle'
              if (layer === 0 || layer === 1 || layer === 2) {
                c.strokeStyle = ['#8750364d', '#fffef2', ink][layer]
                c.lineWidth = [33, 32, 20][layer]
                c.strokeText(ch, 0, layer === 0 ? 15 : layer === 1 ? 6 : 7)
              } else {
                c.strokeStyle = ink
                c.lineWidth = 18
                c.strokeText(ch, 0, 0)
                c.strokeStyle = colors[i]
                c.lineWidth = 4
                c.strokeText(ch, 0, 0)
                c.fillStyle = p.gradient(-55, 110, '#fffde2', colors[i], i > 1 ? '#fb6324' : '#ffda67')
                c.fillText(ch, 0, 0)
              }
            },
            [-0.12, 0.05, -0.04, 0.05, 0.13][i],
          )
        })
      }
      leaf(p, 108, -64, 0.91, -0.86)
      leaf(p, 116, -63, 0.86, 0.85)
      p.group(0, 113, 1, () => {
        p.rect(-189, -26, 378, 54, 27, '#4d963e', '#fffef1', 6)
        for (const k of [-1, 1]) p.star(k * 158, 1, 12, '#ffec68')
        if ('letterSpacing' in p.c) p.c.letterSpacing = '4px'
        p.label('CARROT GUARD', 0, 0, 27, 'white')
      })
    },
    -0.04,
  )
}

import type { Battle } from '../engine/battle'
import { boardWidth, boardHeight, gridWidth, gridHeight, center, dist, key } from '../engine/path'
import type { GameEvent, Outfit, Point, Prop, Theme } from '../types'
import { towers } from '../data/units'
import { ink, Pen, random, tau } from './ink'
import { anchor, bubble, carrot, leaf, monster, tower } from './characters'
import { landmark, souvenir } from './landmarks'
import { flower } from './landscape'

// 以战盘为原点向视口四边延展。只在布局变化时绘制，刘海、手势区和操作栏共用一幅底图。
export function battleBackdrop(
  p: Pen,
  theme: Theme,
  left: number,
  top: number,
  right: number,
  bottom: number,
  boardW = boardWidth,
  boardH = boardHeight,
) {
  const rnd = random(812),
    w = right - left,
    h = bottom - top
  const snow = theme === 'frost',
    night = theme === 'cosmos',
    bay = theme === 'bay'
  const colors = {
    garden: ['#e5f786', '#9ada5c', '#56b564'],
    frost: ['#87ccee', '#e2fcff', '#99d4f5'],
    bay: ['#29bdd0', '#7eeadd', '#ffdc89'],
    cosmos: ['#23235d', '#634198', '#32225e'],
  }
  p.rect(left - 2, top - 2, w + 4, h + 4, 0, p.gradient(top, h, ...colors[theme]))
  const crystal = () => {
    p.oval(0, 3, 23, 7, '#504b9733')
    p.path(
      'M-16 -30 L1 -57 L17 -28 L11 -3 L0 4 L-12 -5Z',
      night ? '#bb96ff' : '#81cdf9',
      night ? '#7657ba' : '#559bc6',
      3,
    )
    p.path('M1 -57 L0 -20 L-16 -30Z', '#fffeee')
    p.path('M0 -20 L17 -28 L11 -3 L0 4Z', night ? '#8c67df' : '#5aafe8')
    p.path('M1 -57 L17 -28 L0 -20Z', '#91fbff')
    p.star(-12, -35, 11, '#ffffff', undefined, 1, 4, 0.22)
  }
  if (night) {
    for (let i = 0; i < 24; i++)
      p.oval(
        left + rnd() * w,
        top + rnd() * h,
        110 + rnd() * 180,
        18 + rnd() * 52,
        i % 2 ? '#bc83ff21' : '#739fff24',
        undefined,
        1,
        -0.36,
      )
    for (let i = 0; i < (w * h) / 4700; i++) {
      const x = left + rnd() * w,
        y = top + rnd() * h
      p.star(x, y, 2 + rnd() * 8, i % 3 ? '#fdfcffbd' : '#ffe791', undefined, 1, 4, 0.28)
      if (i % 12 === 0) p.group(x, y, 0.65 + rnd(), crystal, rnd() - 0.5)
    }
  } else if (bay) {
    const shore = top + h * 0.43
    for (let i = 0; i < (w * h) / 8200; i++)
      p.group(left + rnd() * w, top + rnd() * h * 0.48, 0.5 + rnd(), () =>
        p.line('M-34 0 Q-22 -8 -9 0 T16 0 M-8 10 H8', '#e1ffff8c', 4),
      )
    for (let x = left; x < right + 170; x += 158)
      p.oval(x, shore + 112, 157, 100 + rnd() * 69, '#ffdf91', '#fffdeb', 10)
    p.rect(
      left - 2,
      shore + 110,
      w + 4,
      bottom - shore,
      0,
      p.gradient(shore + 110, bottom - shore - 110, '#ffdf91', '#ffce74'),
    )
    for (let i = 0; i < (w * h) / 6700; i++) {
      const x = left + rnd() * w,
        y = shore + 88 + rnd() * (bottom - shore - 84)
      p.oval(x, y, 3 + rnd() * 7, 3, '#c5803b73')
      if (i % 5 === 0)
        p.group(
          x,
          y,
          0.75 + rnd() * 0.7,
          () => {
            if (i % 10) {
              p.star(0, 0, 21, '#ff916a', '#c56942', 3, 5, 0.52)
              p.oval(-3, -3, 4, 4, '#ffdaa0')
            } else {
              p.path(
                'M-6 12 Q-28 -2 -13 -10 Q-7 -20 0 -14 Q11 -19 15 -8 Q27 0 6 12Z',
                '#fff1d7',
                '#c38052',
                2.5,
              )
              p.line('M-10 -5 L-3 6 M0 -9 V5 M10 -5 L3 6', '#efaf83', 3)
            }
          },
          rnd() * 1.6 - 0.8,
        )
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const y = top + h * (0.16 + 0.27 * i)
      for (let x = left; x < right + 300; x += 245)
        p.oval(
          x,
          y + 102,
          345,
          118 + rnd() * 73,
          snow
            ? ['#b9e2fa', '#e4f8ff', '#c3e8fa', '#f3fcff'][i]
            : ['#a2dc56', '#84ce59', '#72c863', '#56b769'][i],
        )
    }
    if (snow) {
      for (let row = 0; row < 2; row++)
        for (let x = left + 30; x < right + 40; x += 65 + rnd() * 100)
          p.group(x, top + h * (row ? 0.93 : 0.19) + rnd() * 62, (row ? 1 : 0.58) + rnd() * 0.46, () => {
            p.oval(0, 0, 46, 10, '#5698c03b')
            p.rect(-8, -32, 16, 32, 5, '#a47652', '#805945', 3)
            for (let i = 0; i < 3; i++)
              p.group(0, -22 - i * 32, 1 - i * 0.19, () => {
                p.path('M-44 0 L0 -69 L44 0 Q0 27 -44 0Z', '#70adca', '#4885a5', 3)
                p.path(
                  'M-43 -4 L0 -70 L43 -4 Q34 7 23 -4 Q9 15 -6 0 Q-16 10 -26 -7 Q-35 1 -43 -4',
                  '#f7ffff',
                )
              })
          })
      for (let x = left + 22; x < right; x += 113 + rnd() * 111)
        p.group(x, top + h * (0.28 + rnd() * 0.7), 0.63 + rnd(), crystal, rnd() * 0.5 - 0.25)
    } else {
      const fence = top + h * 0.28
      for (const offset of [-25, 8])
        p.rect(left - 3, fence + offset, w + 6, 16, 4, '#ecb363', '#ab693e', 3)
      for (let x = left + 26; x < right + 20; x += 70)
        p.group(
          x,
          fence,
          1,
          () => {
            p.path('M-13 38 V-37 L0 -49 L13 -37 V38Z', '#ffda8b', '#a56439', 3)
            p.line('M-8 -32 V23', '#fff2bb', 4)
            p.oval(1, -15, 3, 3, '#ae6b41')
          },
          rnd() * 0.14 - 0.07,
        )
      for (const y of [fence + 49, bottom - 6])
        for (let x = left + 14; x < right + 70; x += 90 + rnd() * 80) {
          p.group(x, y + rnd() * 20, 0.72 + rnd() * 0.55, () => {
            p.path(
              'M-79 6 Q-87 -37 -44 -33 C-37 -91 30 -82 41 -38 Q85 -39 81 7 Q2 31 -79 6Z',
              p.gradient(-65, 85, '#b1e34a', '#4eb85c', '#399954'),
              '#509746',
              3,
            )
            for (let j = 0; j < 6; j++)
              flower(
                p,
                rnd() * 110 - 55,
                rnd() * 32 - 33,
                0.41 + rnd() * 0.44,
                j % 2 ? '#fff4bb' : '#ffae88',
              )
          })
        }
    }
    for (let i = 0; i < (w * h) / 6000; i++) {
      const x = left + rnd() * w,
        y = top + rnd() * h
      if (snow) p.star(x, y, 2 + rnd() * 9, '#ffffffc9', undefined, 1, 4, 0.37)
      else {
        p.oval(x, y, 6 + rnd() * 28, 4 + rnd() * 12, '#fffaba38', undefined, 1, -0.4)
        if (i % 4 === 0) flower(p, x, y, 0.4 + rnd() * 0.56, '#fff8df')
      }
    }
  }
  // 细亮边和有色坡脚勾出可建塔范围，与上下状态条自然衔接。
  const rim = night ? '#ab95fc' : bay ? '#efad5b' : snow ? '#7cb5d9' : '#6ea345'
  p.rect(-9, -6, boardW + 18, boardH + 18, 16, '#462b4530')
  p.rect(-6, -6, boardW + 12, boardH + 12, 11, rim, night ? '#86e1ff' : '#fff3c1', 3)
}

function entrance(p: Pen, theme: Theme) {
  const snow = theme === 'frost',
    night = theme === 'cosmos',
    bay = theme === 'bay'
  p.shadow(32, 44)
  p.path(
    'M-45 29 L-42 -12 L-29 -35 L-5 -42 L25 -38 L43 -16 L46 29Z',
    night ? '#9774d2' : bay ? '#c8894d' : snow ? '#78a5cd' : '#ac744d',
    ink,
    4,
  )
  p.path('M-31 28 C-33 -38 29 -38 31 28Z', '#4d3541', ink, 4)
  for (const k of [-1, 1]) p.oval(k * 9, 8, 4, 6, '#ffd660')
  p.path(
    'M-46 -9 Q-48 -41 -25 -40 Q-10 -56 13 -43 Q39 -44 44 -10 Q36 -2 25 -16 Q12 -9 -4 -22 Q-21 -14 -30 -16 Q-40 -4 -46 -9',
    night ? '#8ab9ff' : bay ? '#40c394' : snow ? 'white' : '#91d745',
    ink,
  )
  if (night) p.star(0, -32, 12, '#ffed8b', ink, 2, 4)
  if (bay) p.star(0, -32, 14, '#ff805f', ink, 2)
  p.rect(-44, 25, 88, 10, 4, '#ca8657', ink)
}
export function terrain(p: Pen, b: Battle) {
  const snow = b.level.theme === 'frost',
    night = b.level.theme === 'cosmos',
    bay = b.level.theme === 'bay',
    rnd = random(46)
  p.rect(
    0,
    0,
    boardWidth,
    boardHeight,
    0,
    night ? '#3e2e65' : bay ? '#dfa452' : snow ? '#94c5e7' : '#8ac451',
  )
  for (let y = 0; y < gridHeight; y++)
    for (let x = 0; x < gridWidth; x++) {
      const isDark = (x + y) % 2 === 0
      p.group(50 + x * 100, 50 + y * 100, 1, () => {
        const color = night
          ? isDark
            ? '#594484'
            : '#654e92'
          : bay
            ? isDark
              ? '#ffe8a4'
              : '#ffdc87'
            : snow
              ? isDark
                ? '#d5f3ff'
                : '#c4eaff'
              : isDark
                ? '#b5e667'
                : '#a7df62'
        p.rect(-49.4, -49.4, 99, 99, 11, color)
        p.line('M-45 -34 Q-45 -45 -32 -45 H15', '#ffffff47', 3)
        if (rnd() > 0.55) p.oval(-17, 28, 17, 5, '#47895c10')
        for (let i = 0; i < 5; i++) {
          const a = rnd() * 74 - 37,
            d = rnd() * 74 - 37
          p.oval(a, d, 1 + rnd() * 4, 1 + rnd() * 2, i % 2 ? '#ffffff5f' : '#417b751e')
        }
        if (!b.road.has(key(x, y))) {
          if (night) p.star(18, 20, 5 + rnd() * 6, '#ffeac7a1', undefined, 1, 4, 0.32)
          else if (bay) p.line('M-32 16 q12 -6 21 0 M-18 23 h11', '#efa95487', 4)
          else if (rnd() > 0.58) flower(p, 22, 22, 0.56, snow ? '#ffffff' : '#fffad7')
          else
            p.group(
              -20,
              22,
              0.85,
              () => p.line('M-5 2 L-9 -4 M0 0 V-8 M5 3 L9 -4', snow ? '#99cdec' : '#84c54e', 3.6),
              0.19,
            )
        }
      })
    }
  const paths = b.paths.map((route) =>
    route
      .map(
        (c, i) =>
          (i && dist(route[i - 1], c) <= 1 ? 'L' : 'M') + (50 + 100 * c.x) + ' ' + (50 + 100 * c.y),
      )
      .join(' '),
  )
  for (const [w, color, dy] of [
    [99, night ? '#362055' : bay ? '#9b6539' : snow ? '#6ba6c5' : '#679a40', 3],
    [95, night ? '#62cee9' : bay ? '#904a29' : snow ? '#4886b0' : '#b98643', 1],
    [90, night ? '#fff5ff' : bay ? '#fff3b0' : snow ? '#ebffff' : '#ffefad', -2],
    [82, night ? '#807aca' : bay ? '#b47645' : snow ? '#76b4d8' : '#e3ab60', 0],
  ] as const) {
    p.group(0, dy, 1, () => paths.forEach((path) => p.line(path, color, w)))
  }
  for (const idx of b.road) {
    const x = idx % gridWidth,
      y = Math.floor(idx / gridWidth)
    p.group(50 + x * 100, 50 + y * 100, 1, () => {
      if (night) {
        p.rect(-40, -40, 80, 80, 16, p.gradient(-40, 80, '#f0edff', '#c1c7ff'), '#aaa4fc', 3)
        p.line('M-34 5 V-20 Q-34 -34 -21 -34 H17', '#fff', 4)
        p.star(0, 0, 16, '#fffcf6', '#a2b8f2', 2, 4, 0.38)
        return
      }
      if (bay) {
        for (const k of [-1, 1]) {
          p.rect(
            -40,
            k * 20 - 18,
            80,
            36,
            7,
            p.gradient(k * 20 - 18, 36, '#ffd89a', '#efab66'),
            '#935633',
            2,
          )
          p.line('M-17 ' + k * 20 + ' q12 -4 29 0', '#cf864a', 3)
          for (const x of [-31, 31]) p.oval(x, k * 20, 3, 3, '#b56e43')
        }
        if (idx % 3 === 0)
          p.group(
            27,
            24,
            0.88,
            () => {
              p.path('M-5 11 Q-27 -8 -10 -10 Q0 -20 9 -10 Q26 -8 5 11Z', '#fff6d2', '#ae6746', 2)
              p.line('M-4 -7 L-1 5 M5 -7 L1 5', '#eda184', 2)
            },
            0.56,
          )
        return
      }
      for (const k of [-1, 1]) {
        p.rect(-39, k * 20 - 18, 78, 37, 10, snow ? '#8bc3df' : '#c88b49')
        p.rect(-39, k * 20 - 20, 78, 36, 9, snow ? '#e4faff' : '#ffdc8b')
        p.rect(-38, k * 20 - 16, 76, 32, 8, snow ? '#9ed7f3' : '#f8ca7d')
        const a = rnd() * 56 - 28
        p.oval(a, k * 20, 4, 2, snow ? '#a4d9e9' : '#e9b367')
        p.oval(a + 9, k * 20 + 4, 2, 2, '#ffffff70')
      }
      if (rnd() > 0.48) p.oval(36, 36, 4, 3, snow ? '#f3ffff' : '#ffe6aa')
    })
  }
  for (const [idx, tile] of b.tiles) {
    let angle = 0
    if (tile === 'ice') {
      for (const route of b.paths) {
        const i = route.findIndex((c) => key(c.x, c.y) === idx)
        if (i < 0 || !route[i + 1]) continue
        const next = route[i + 1]
        angle = Math.atan2(next.y - route[i].y, next.x - route[i].x) + Math.PI / 2
        break
      }
    }
    p.group(
      50 + (idx % gridWidth) * 100,
      50 + Math.floor(idx / gridWidth) * 100,
      1,
      () => landmark(p, tile),
      angle,
    )
  }
  b.level.portals?.forEach(([[x, y], [u, v]], index) => {
    const len = Math.hypot(u - x, v - y) * 100
    p.group(
      50 + x * 100,
      50 + y * 100,
      1,
      () => {
        const color = index ? '#a0ffef' : '#ffde71'
        const line = 'M48 0 H' + (len - 48)
        p.line(line, '#40316c', 7)
        p.line(line, color, 2.8)
        for (let i = 66; i < len - 55; i += 45)
          p.group(i, 0, 1, () => {
            p.line('M-7 -10 L4 0 L-7 10', '#493268', 11)
            p.line('M-7 -10 L4 0 L-7 10', color, 6)
          })
      },
      Math.atan2(v - y, u - x),
    )
    p.group(50 + x * 100, 50 + y * 100, 1, () => landmark(p, 'portal'))
    p.group(50 + u * 100, 50 + v * 100, 1, () => landmark(p, 'portal', true))
  })
  b.paths.forEach((route) => {
    const a = route[0],
      d = route[1]
    p.group(50 + 100 * a.x, 50 + 100 * a.y, 1, () => entrance(p, b.level.theme))
    p.group(
      50 + 100 * d.x,
      50 + 100 * d.y,
      1,
      () => {
        for (const x of [-9, 9])
          p.group(x, 0, 1, () => p.line('M-5 -12 L6 0 L-5 12', snow ? '#72b8d1' : '#d1934e', 7))
      },
      Math.atan2(d.y - a.y, d.x - a.x),
    )
  })
}
function obstacle(p: Pen, o: Prop, snow: boolean) {
  const { kind } = o
  const bark = '#905433'
  p.shadow(o.h === 2 ? 69 : 32, o.w === 2 ? 77 : 37)
  if (kind === 'tree' || kind === 'pine') {
    p.path('M-29 71 Q-9 47 -19 -4 H17 Q12 52 35 71 Q19 80 1 72 Q-10 79 -29 71', '#c58a51', ink, 4)
    p.line('M-7 39 L-10 62 M5 49 L12 65', bark, 4)
    if (kind === 'tree') {
      for (const [x, y, s] of [
        [-37, 4, 1],
        [37, 4, 1],
        [0, -28, 1.22],
        [-1, 8, 0.8],
      ]) {
        p.group(x, y, s, () => {
          p.oval(0, 0, 47, 45, p.gradient(-44, 85, '#c8eb4f', '#6bc143', '#2e914b'), '#386739', 4)
          p.oval(-21, -21, 13, 6, '#f2fb91', undefined, 0, -0.7)
        })
      }
      for (const [x, y] of [
        [-50, 6],
        [17, -43],
        [41, 15],
        [-7, 18],
      ]) {
        p.oval(x, y, 11, 12, '#ff6246', '#91362a', 2)
        p.oval(x - 4, y - 5, 3, 3, '#fff6ba')
        leaf(p, x, y - 10, 0.32, 0.9)
      }
    } else {
      for (let i = 0; i < 3; i++)
        p.group(0, 28 - i * 33, 1 - 0.22 * i, () => {
          p.path(
            'M-83 10 Q-43 -31 0 -94 Q39 -35 81 11 Q15 55 -83 10',
            p.gradient(-66, 99, '#66ccb8', '#237a79'),
            '#39657d',
            5,
          )
          p.path(
            'M-78 -5 L-10 -91 Q0 -111 11 -91 L77 -6 Q77 17 31 2 Q2 31 -24 7 Q-72 26 -78 -5',
            p.gradient(-45, 70, 'white', '#b9edff'),
            '#4682a1',
            4,
          )
        })
    }
  } else if (kind === 'log') {
    for (const [x, y] of [
      [17, 12],
      [-10, -12],
    ])
      p.group(
        x,
        y,
        1,
        () => {
          p.rect(-65, -22, 133, 42, 19, '#ae673a', ink)
          p.line('M-33 -11 H39 M-15 8 H54', '#834329', 4)
          p.oval(-49, 0, 19, 21, '#ffce84', ink)
          p.oval(-49, 0, 11, 13, '#f1a951', bark, 2)
          p.oval(-49, 0, 4, 5, bark)
          if (snow) p.rect(-61, -27, 130, 15, 8, 'white', '#699ec3', 2)
          else leaf(p, 46, -9, 0.58, 0.9)
        },
        -0.07,
      )
  } else if (kind === 'mushroom') {
    p.rect(-15, -4, 30, 40, 14, '#fff0c4', ink)
    p.path(
      'M-37 3 Q-31 -39 0 -37 Q28 -39 38 3 Q37 16 0 11 Q-38 15 -37 3',
      p.gradient(-35, 50, '#ff9465', '#ee4946'),
      ink,
    )
    p.oval(-15, -16, 9, 8, '#ffefbd')
    p.oval(12, -6, 7, 7, '#fff2c8')
    p.oval(10, -27, 5, 4, '#ffedb4')
  } else if (kind === 'pumpkin') {
    for (const x of [-17, 17, 0])
      p.oval(x, 5, 21, 28, p.gradient(-19, 49, '#ffe05e', '#f89a23', '#ee6821'), '#94462b')
    p.line('M0 -22 Q-6 -34 4 -37', '#61792e', 8)
    leaf(p, 1, -23, 0.63, 1.14)
    p.line('M-9 -7 Q-11 -2 -11 6', '#ffe888', 4)
  } else if (kind === 'crystal') {
    for (const k of [-1, 1, 0])
      p.group(
        k * 14,
        25,
        k ? 0.69 : 1,
        () => {
          p.path(
            'M-16 0 L-19 -52 L0 -69 L20 -47 L12 0Z',
            p.gradient(-65, 65, '#f3ffff', '#5edcff', '#6781ea'),
            '#436ca2',
          )
          p.path('M0 -66 L-3 -49 L-15 -45Z M-3 -49 L16 -46 L1 -11Z', '#eeffff')
        },
        k * 0.61,
      )
    p.oval(0, 28, 36, 8, 'white', '#7fb0ce', 2)
  } else if (kind === 'snowman') {
    p.oval(0, 15, 29, 24, '#f6ffff', '#4c7d9b')
    p.oval(0, -14, 23, 22, 'white', '#4c7d9b')
    p.rect(-24, -39, 48, 17, 8, '#f56652', ink)
    p.oval(9, -39, 8, 6, '#ffe560', ink, 2)
    p.rect(-24, 0, 49, 10, 5, '#fb7455', ink, 2)
    for (const x of [-10, 10]) p.oval(x, -15, 3, 4, ink)
    p.path('M-2 -11 L18 -6 L-2 -4Z', '#ff9632', ink, 1)
  } else if (kind === 'mystery') landmark(p, kind)
  else if (kind !== 'chest') souvenir(p, kind)
  else {
    p.rect(-36, -27, 72, 58, 12, '#be663b', ink, 4)
    p.rect(-35, -30, 70, 30, 10, '#f49042', ink)
    for (const x of [-29, 19]) p.rect(x, -28, 10, 56, 3, '#ffd450', ink, 2)
    p.rect(-37, -8, 74, 11, 4, '#ffdb58', ink, 2)
    p.rect(-10, -6, 20, 22, 5, '#ffda32', ink, 2)
    p.oval(0, 4, 3.5, 5, ink)
    p.star(28, -26, 14, '#fefb88', 'white', 2, 4, 0.38)
  }
  if (o.hp < o.maxHp * 0.55) p.line('M-8 -13 L-2 -4 L-8 3 L4 10 L1 15', '#5c3635a8', 4)
}
function bar(p: Pen, y: number, fraction: number, w = 66) {
  p.rect(-w / 2 - 2, y - 2, w + 4, 12, 6, '#53313d')
  p.rect(-w / 2, y, w * Math.max(0, fraction), 8, 4, fraction > 0.4 ? '#7cee56' : '#ff695b')
}
export type Marker = { x: number; y: number; range: number }
export class Field {
  constructor(public outfit: Outfit = 'scarf') {}
  events: (GameEvent & { age: number })[] = []
  bounce = 0
  bite = 0
  boss = 0
  event(e: GameEvent) {
    if (e.cue === 'boss') this.boss = 2.6
    if (e.cue === 'warning') this.boss = 0
    if (e.cue === 'bite') this.bite = 0.48
    this.events.push({ ...e, age: 0 })
  }
  draw(p: Pen, b: Battle, selection: Marker | null, dt: number) {
    const t = b.time,
      snow = b.level.theme === 'frost'
    const at = (v: Point, draw: () => void, s = 1) => p.group(v.x * 100 + 50, v.y * 100 + 50, s, draw)
    const focus = [...b.props, ...b.enemies].find((v) => v.id === b.focus)
    if (selection)
      at(selection, () => {
        if (selection.range)
          p.oval(0, 0, selection.range * 100, selection.range * 100, '#ffffff3b', '#fffbe0', 5)
        p.rect(-46, -46, 92, 92, 13, '#ffffaa5a', 'white', 5)
      })
    for (const o of b.props)
      at(center(o), () => {
        p.group(0, 0, 1 - o.flash * 0.48, () => obstacle(p, o, snow))
        if (o.hp < o.maxHp || o === focus) bar(p, o.h === 2 ? 72 : 33, o.hp / o.maxHp, o.w * 63)
      })
    for (const v of b.towers)
      at(v, () => {
        tower(p, v.kind, v.level, v.angle, t)
        if (v.stun) {
          p.oval(0, 0, 42, 40, '#49315f66', '#fff093', 4)
          for (let i = 0; i < 3; i++)
            p.group(0, 0, 1, () => p.star(0, -34, 14, '#ffdf46', ink, 2), (i * tau) / 3 + t * 4)
          p.label('点醒', 0, 0, 23, 'white', ink)
        }
        if (v.chill) p.star(25, -23, 19, '#59dbfb', ink, 2, 6)
      })
    const jump = this.bounce > 0 ? Math.sin((this.bounce / 0.49) * Math.PI) * 24 : 0
    at(b.end, () => {
      p.shadow(39)
      p.group(0, 4 - jump, 0.82, () => carrot(p, b.hp, t, false, this.bite * 2, this.outfit))
      if (b.protected) p.group(0, 0, 1.16, () => bubble(p))
    })
    this.bounce = Math.max(0, this.bounce - dt)
    this.bite = Math.max(0, this.bite - dt)
    this.boss = Math.max(0, this.boss - dt)
    // 把飞行物和金币画在首领后面，避免遮住面部、预警和护盾。
    const effects = () => {
      for (const e of this.events) {
        e.age += dt
        at(e, () => this.effect(p, e))
      }
    }
    // 首领始终在前景，避免冲刺的小怪挡住王冠与血条。
    const visible = b.enemies
      .filter((m) => m.hp > 0)
      .sort((a, b) => Number(a.species === 'boss') - Number(b.species === 'boss'))
    for (const m of visible) {
      if (m.species === 'boss') effects()
      at(
        m,
        () => {
          const boss = m.species === 'boss'
          if (m.hidden) p.c.globalAlpha = 0.46
          if (boss && m.ability <= 1.4) {
            p.oval(0, 0, 46, 46, '#ff454733', '#ffe77c', 6 + 3 * Math.sin(t * 22))
          }
          p.shadow(27)
          p.group(
            0,
            Math.sin(t * 12 + m.id) * 3,
            1,
            () => monster(p, m.species, t, b.level.theme, m.flash > 0.04),
            Math.sin(t * 9 + m.id) * 0.08,
          )
          if (m.shield > 0) bubble(p, boss)
          if (boss && m.ability <= 1.4) p.label('!', 35, -28, 32, '#ff4925', 'white', 5)
          if (m.poison) p.oval(22, -15, 7, 8, '#bd57e5', '#f7e1ff', 2)
          if (m.slow > 0 || m.drag > 0) p.oval(0, 16, 33, 15, '#56defe39', '#4eb8dd', 3)
          if (m.freeze > 0 || b.freezeLeft) p.star(0, 0, 37, '#85e5ff40', 'white', 2, 6)
          if (
            boss ||
            (m.hp < m.maxHp &&
              !visible.some(
                (other) => other.species === 'boss' && Math.hypot(m.x - other.x, m.y - other.y) < 1,
              ))
          )
            bar(p, 33, m.hp / m.maxHp, boss ? 95 : 53)
        },
        m.species === 'tiny'
          ? 0.62
          : m.summoned
            ? 0.79
            : m.species === 'boss'
              ? 1.47
              : m.species === 'tank'
                ? 1.17
                : 1,
      )
    }
    if (!visible.some((m) => m.species === 'boss')) effects()
    if (focus)
      at(center(focus), () => {
        const r = 42 + Math.sin(t * 6) * 3
        p.oval(0, 0, r, r, '#ff542221', 'white', 9)
        p.oval(0, 0, r, r, 'transparent', '#ff4c32', 5)
        for (let i = 0; i < 4; i++)
          p.group(0, 0, 1, () => p.path('M-9 -53 L0 -28 L9 -53Z', '#ff4d31', 'white', 3), (i * tau) / 4)
      })
    if (b.level.id === '1-1' && b.wave === 0 && !b.towers.length && !selection)
      at({ x: 4, y: 2 }, () => {
        p.oval(0, 0, 40 + Math.sin(t * 6) * 5, 40 + Math.sin(t * 6) * 5, '#fff9a5a0', 'white', 6)
        p.label('+', 0, -3, 56, '#f98621', 'white', 6)
      })
    this.events = this.events.filter((e) => e.age < (e.text ? 0.93 : 0.38))
  }
  private effect(p: Pen, e: GameEvent & { age: number }) {
    const u = Math.min(1, e.age / 0.36),
      c = p.c
    const color =
      e.cue === 'heal'
        ? '#3bf486'
        : e.cue === 'burst'
          ? '#66dcff'
          : e.cue === 'cast'
            ? '#ff7053'
            : e.cue === 'drain'
              ? '#ffbe31'
              : e.tower
                ? towers[e.tower].color
                : '#ffda37'
    c.globalAlpha = 1 - u
    if (e.radius) {
      const r = e.radius * 100 * (0.2 + 0.8 * u)
      p.oval(0, 0, r, r, color + '42', color, 9)
      p.oval(0, 0, r * 0.92, r * 0.92, 'transparent', 'white', 4)
      if (e.tower === 'snowflake')
        for (let i = 0; i < 8; i++)
          p.group(0, 0, 1, () => p.star(0, r, 13, 'white', color, 2, 6), (i * tau) / 8)
    }
    if (e.source) {
      const dx = (e.source.x - e.x) * 100,
        dy = (e.source.y - e.y) * 100
      if (dx || dy) {
        const v = 1 - Math.min(1, u * 1.6),
          tail = Math.min(1, v + 0.46)
        if (e.tower === 'lightning') {
          let d = 'M0 0'
          for (let i = 1; i < 8; i++)
            d += ' L' + ((dx * i) / 8 + (i % 2 ? 9 : -9)) + ' ' + ((dy * i) / 8 + (i % 2 ? -9 : 9))
          d += ' L' + dx + ' ' + dy
          p.line(d, '#4a4bfa', 13)
          p.line(d, '#adf9ff', 7)
          p.line(d, 'white', 3)
        } else {
          p.line('M' + dx * tail + ' ' + dy * tail + ' L' + dx * v + ' ' + dy * v, color, 11)
          p.line('M' + dx * tail + ' ' + dy * tail + ' L' + dx * v + ' ' + dy * v, '#fff3a1', 4)
          p.group(
            dx * v,
            dy * v,
            1,
            () => {
              if (e.tower === 'anchor') p.group(0, 0, 0.55, () => anchor(p), u * 10)
              else if (e.cue === 'drain') p.oval(0, 0, 10, 10, '#ffcf31', ink, 2)
              else if (e.tower === 'fan') leaf(p, 0, 0, 0.59, u * 25)
              else if (e.tower === 'star') p.star(0, 0, 19, '#ffdf30', ink)
              else if (e.tower === 'rocket')
                p.path('M-21 -10 L3 -10 L19 0 L3 10 L-21 10Z', '#ff6539', ink)
              else p.oval(0, 0, 10, 10, color, 'white')
            },
            Math.atan2(-dy, -dx),
          )
        }
      }
    }
    for (let i = 0; i < 7; i++)
      p.group(
        0,
        0,
        1,
        () => {
          p.star(
            0,
            -(10 + u * (i % 2 ? 63 : 44)),
            i % 2 ? 6 : 10,
            i % 2 ? 'white' : color,
            undefined,
            1,
            4,
          )
        },
        (i * tau) / 7,
      )
    if (e.cue === 'rain') {
      const a = e.age / 0.93
      c.globalAlpha = 1 - a * a
      for (let i = 0; i < 18; i++) {
        const x = Math.sin(i * 42) * a * 165,
          y = -Math.abs(Math.sin(i * 16)) * Math.sin(a * Math.PI) * 126 + 70 * a
        p.oval(x, y, 10, 12, '#ffce21', '#944d20', 2)
        p.star(x, y, 7, '#fff88a')
      }
    }
    if (e.text) {
      c.globalAlpha = Math.min(1, 3 * (0.93 - e.age))
      const y = (e.cue === 'discover' ? 0 : -38) - e.age * 54
      p.label(
        e.text,
        Math.max(62 - e.x * 100, Math.min(boardWidth - 162 - e.x * 100, 0)),
        Math.max(-e.y * 100 - 31, y),
        27,
        e.cue === 'discover' || e.cue === 'heal' ? '#aaff84' : '#ffef54',
        ink,
        6,
      )
    }
  }
}

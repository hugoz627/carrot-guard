import type { Outfit, Species, Theme, TowerKind } from '../types'
import { enemies, towers } from '../data/units'
import { ink, Pen, tau } from './ink'

function face(p: Pen, x: number, y: number, s: number, mood = 0) {
  p.group(x, y, s, () => {
    for (const k of [-1, 1]) {
      p.oval(k * 19, 5, 6, 3.3, '#ff7776')
      if (mood === 2) p.line('M' + k * 16 + ' -5 l' + -k * 6 + ' 4 l' + k * 6 + ' 4', ink, 3)
      else {
        p.oval(k * 12, -1, 3.5, 5.6, '#432630')
        p.oval(k * 12 - 1, -3.2, 1.4, 1.7, 'white')
      }
      if (mood === 1) p.line('M' + k * 8 + ' -10 l' + k * 7 + ' 3', ink, 2)
    }
    if (mood === 0) {
      p.path('M-5 4 Q0 6 5 4 Q4 12 0 12 Q-4 12 -5 4Z', '#953d46', ink, 1.6)
      p.oval(0, 9, 2.7, 1.6, '#ff9790')
    } else p.line('M-4 9 Q0 4 4 9', ink, 2.5)
  })
}
export function leaf(p: Pen, x: number, y: number, s: number, a = 0) {
  p.group(
    x,
    y,
    s,
    () => {
      p.path(
        'M0 0 Q-25 -12 -18 -29 Q-13 -41 0 -47 Q22 -39 17 -22 Q15 -8 0 0',
        p.gradient(-44, 42, '#cbea46', '#6acd37', '#3f9d47'),
        '#406232',
        3,
      )
      p.line('M0 -2 Q-6 -18 0 -35 M-2 -15 L8 -25', '#508736', 2.6)
      p.line('M-12 -24 Q-11 -31 -6 -34', '#efffa1', 3)
    },
    a,
  )
}
function hat(p: Pen, kind: Outfit) {
  if (kind === 'straw') {
    p.path('M-28 0 Q-27 -32 0 -30 Q25 -32 28 0Z', p.gradient(-29, 30, '#fff4a4', '#e6a13c'), ink)
    p.path('M-26 -13 Q0 -5 26 -13 L28 0 H-28Z', '#fa6246', ink, 2)
    p.oval(0, 1, 43, 7, p.gradient(-6, 14, '#ffed86', '#ffb343'), ink)
    for (let x = -32; x <= 32; x += 8) p.line('M' + x + ' 0 l-2 3', '#cc7c38', 1.6)
    for (let i = 0; i < 5; i++)
      p.group(22, -10, 1, () => p.oval(0, -5, 3.6, 4.6, 'white', ink, 1.3), (i * tau) / 5)
    p.oval(22, -10, 4, 4, '#ffcd37', ink, 1.2)
  } else if (kind === 'wool') {
    p.path('M-29 0 Q-27 -34 -4 -33 Q23 -34 30 0Z', p.gradient(-30, 31, '#94f7ff', '#3487e6'), ink)
    p.line('M-23 -18 L-16 -13 L-9 -19 L-1 -13 L6 -19 L14 -13 L21 -18', 'white', 3)
    p.rect(-33, -9, 66, 15, 7, '#fffaf2', ink, 2.6)
    p.oval(-6, -33, 10, 9, 'white', ink, 2.5)
    for (let i = -24; i <= 24; i += 8) p.line('M' + i + ' -5 v7', '#abdff8', 2)
  } else if (kind === 'captain') {
    p.path(
      'M-28 0 Q-47 -26 -29 -22 Q-18 -20 -11 -30 Q0 -42 13 -29 Q21 -20 30 -23 Q46 -24 28 0Z',
      p.gradient(-34, 34, '#617ace', '#27375d'),
      ink,
    )
    p.path('M-30 -4 Q0 -12 30 -4 Q21 10 0 6 Q-22 9 -30 -4Z', '#243554', ink, 2)
    p.line('M-28 -5 Q0 -11 28 -5', '#ffc842', 3)
    p.oval(0, -25, 3, 3, '#28375c', '#fff0a5', 2)
    p.line('M0 -22 V-12 M-5 -19 H5 M-9 -17 Q0 -6 9 -17', '#fff0a5', 2.6)
  } else if (kind === 'crown') {
    p.path(
      'M-27 0 L-32 -26 L-15 -16 L0 -37 L15 -16 L32 -26 L27 0Z',
      p.gradient(-30, 32, '#fff888', '#ffa01c'),
      ink,
    )
    p.rect(-28, -6, 56, 11, 5, '#ffc531', ink, 2)
    p.star(0, -13, 11, '#c286ff', ink, 2, 4)
    p.star(0, -14, 5, 'white', undefined, 1, 4)
    for (const k of [-1, 1]) p.oval(k * 31, -27, 4, 4, '#97fcff', ink, 2)
  }
}
export function bubble(p: Pen, night = false) {
  const rim = p.gradient(-40, 80, '#fffac7', '#74ffff', '#eb83ff', '#ffeba4')
  p.oval(0, 0, 39, 39, night ? '#e780ff24' : '#5cf6ff21', '#444177', 6)
  p.oval(0, 0, 39, 39, 'transparent', rim, 4.5)
  p.line('M-30 -12 Q-26 -24 -15 -27 M19 27 L24 23', 'white', 4)
  p.star(29, -22, 9, 'white', night ? '#d281ff' : '#42ccff', 2, 4)
}
export function carrot(p: Pen, hp: number, t: number, hero = false, bite = 0, outfit: Outfit = 'scarf') {
  const mood = hp > 6 ? 0 : hp > 3 ? 1 : 2
  const wiggle = Math.sin(t * 3) * 0.045
  p.group(
    0,
    hero ? 5 : 7,
    hero ? 1 : 0.9,
    () => {
      for (const k of [-1, 1]) p.oval(k * 12, 35, 9, 5.5, '#cf6240', ink, 2.8, k * 0.25)
      p.group(
        0,
        -25,
        1,
        () => {
          leaf(p, -3, 0, 0.84, -1.05)
          leaf(p, 5, 0, 0.91, 1.08)
          leaf(p, 0, 1, 1, 0.15)
        },
        wiggle + (mood === 2 ? 1.35 : 0),
      )
      p.path(
        'M0 -35 C34 -35 42 -9 25 18 Q15 37 4 42 Q0 44 -4 42 Q-24 31 -32 5 C-40 -20 -26 -35 0 -35Z',
        p.gradient(-36, 80, '#ffdc67', '#ff9632', '#fe642c'),
        ink,
        3,
      )
      p.line('M-27 -12 Q-24 -24 -10 -27', '#fff5ac', 4.5)
      p.line('M-31 -3 l6 1 M24 -15 l7 -2 M-19 24 l8 -1 M10 31 l5 -1', '#db6226', 2.5)
      face(p, 0, -4, 1.14, mood)
      p.path('M-25 13 Q-4 23 24 13 Q25 15 21 21 Q0 31 -23 21Z', '#ef4442', ink, 2)
      p.path('M15 20 Q31 15 40 23 L35 26 L37 33 Q22 32 15 20', '#ff5542', ink, 2)
      p.star(14, 20, 6, '#ffe15f', '#98432c', 1.2)
      p.oval(-28, 12, 5.8, 9, '#ffa43d', ink, 2.3, -0.54)
      p.oval(31, hero ? -4 + wiggle * 42 : 10, 6.2, 10, '#ffab3c', ink, 2.3, 0.52)
      if (outfit !== 'scarf') p.group(0, -26, 1, () => hat(p, outfit), -0.1 + wiggle)
      if (mood > 0) {
        p.group(
          -19,
          -16,
          0.82,
          () => {
            p.rect(-10, -4, 20, 8, 3, '#ffe6ab', ink, 1.6)
            p.rect(-3, -3, 6, 6, 1, '#e5a36d')
          },
          -0.35,
        )
      }
      if (mood === 2) p.path('M19 1 Q29 13 21 14 Q12 12 19 1', '#79e3ff', ink, 1.2)
      if (bite > 0)
        for (const k of [-1, 1])
          p.group(
            27,
            0,
            1,
            () => {
              p.path('M-17 0 L-10 12 L-3 0 L4 12 L11 0 L17 10 L20 -7 Q0 -20 -17 0', 'white', ink, 2)
            },
            k * 1.5 * bite + (k === 1 ? Math.PI : 0),
          )
    },
    wiggle + bite * Math.sin(t * 45) * 0.25,
  )
}
export function monster(p: Pen, kind: Species, t: number, theme: Theme = 'garden', flash = false) {
  const snow = theme === 'frost'
  if (kind === 'starfish') {
    p.star(0, 0, 34, p.gradient(-30, 60, '#ffc87f', flash ? 'white' : '#fa6651'), ink, 3, 5, 0.58)
    face(p, 0, 0, 0.7, 1)
    return
  }
  if (kind === 'ghost') {
    p.path(
      'M-27 19 Q-31 -30 0 -31 Q26 -33 27 4 L31 22 Q23 28 14 18 Q2 33 -9 20 Q-24 31 -27 19Z',
      p.gradient(-28, 52, '#fffaff', flash ? 'white' : '#bba6ff'),
      ink,
    )
    p.star(0, -19, 7, '#fff798', '#8655a8', 1.6, 4)
    face(p, 0, 0, 0.95)
    return
  }
  if (kind === 'boss' && theme === 'cosmos') {
    for (const k of [-1, 1])
      p.group(
        k * 26,
        9 + Math.sin(t * 6) * 4,
        1,
        () => {
          p.rect(-9, -10, 18, 22, 6, '#68549e', ink)
          p.line('M-6 0 L0 5 L6 0', '#75ffff', 3)
        },
        k * 0.3,
      )
    p.path(
      'M-24 19 L-28 -12 L-17 -28 L15 -30 L28 -12 L23 20 L0 29Z',
      p.gradient(-30, 58, '#c3a6ff', flash ? 'white' : '#5d408e', '#372954'),
      ink,
    )
    p.path('M-19 3 L-13 -5 L14 -5 L20 3 L13 15 H-12Z', '#39264f', ink, 2)
    p.line('M-12 0 L-6 4 M6 4 L12 0', '#81ffff', 4)
    p.star(0, -20, 17, '#6fe6ff', ink, 2, 4)
    p.star(0, -20, 10, 'white', undefined, 1, 4)
    p.line('M-16 -14 L-24 -26 M16 -14 L24 -26', '#ffa0ff', 3)
    return
  }
  if (kind === 'boss' && theme === 'bay') {
    for (let i = -2; i <= 2; i++)
      p.group(
        i * 13,
        14 + Math.sin(i + t * 6) * 4,
        1,
        () => {
          p.oval(0, 0, 7, 15, '#f8776c', ink, 2.6)
          p.oval(1, 6, 3, 5, '#ffdba1')
        },
        i * -0.36,
      )
    p.oval(0, -4, 28, 25, p.gradient(-26, 48, '#ffb686', flash ? 'white' : '#fa665e'), ink)
    face(p, 0, 1, 1, 1)
    p.line('M-26 -8 L-9 1 L17 -15', ink, 3)
    p.oval(-11, 0, 8, 7, '#392a40', ink, 2)
    p.oval(0, 12, 6, 5, '#7a3e40', '#ffcf98', 3)
    p.group(0, -18, 0.84, () => hat(p, 'captain'), -0.18)
    return
  }
  if (kind === 'healer')
    for (let i = 0; i < 8; i++)
      p.group(0, 0, 1, () => p.oval(0, -24, 12, 13, '#ffabc5', ink, 2.5), (i * tau) / 8 + t * 0.7)
  if (kind === 'treasure') {
    p.path('M-14 -11 L-23 -34 L-10 -31 L0 -40 L9 -32 L19 -35 L10 -14Z', '#ffc133', ink)
    p.rect(-17, -25, 31, 8, 4, '#ed6942', ink, 2)
    p.line('M-28 1 H-39 M-28 11 H-45 M-24 20 H-33', '#ff9141', 4)
  }

  const color = flash ? '#fffeef' : kind === 'boss' && snow ? '#67bded' : enemies[kind].color
  const boss = kind === 'boss',
    tank = kind === 'tank',
    elite = kind === 'elite'
  for (const k of [-1, 1]) {
    p.oval(k * 14, 20 + Math.sin(t * 12) * 3 * k, 9, 5, ink)
    if (kind === 'runner')
      p.group(
        k * 13,
        -15,
        1,
        () => {
          p.oval(0, -13, 8, 19, color, ink)
          p.oval(0, -14, 3.5, 13, '#ffe5cf')
        },
        0.48 * k - 0.33,
      )
    if (elite || boss)
      p.group(k * 21, -13, 1, () => p.path('M-9 0 Q-11 -9 0 -24 Q6 -12 9 1Z', '#ffdc75', ink), k * 0.5)
  }
  if (kind === 'bud') {
    leaf(p, 0, -19, 0.5, -0.89)
    leaf(p, 0, -19, 0.37, 0.9)
  }
  if (kind === 'split') {
    p.oval(18, -14, 16, 14, '#a3fbc7', ink)
    face(p, 18, -15, 0.45)
  }
  p.path(
    'M-27 3 C-27 -36 24 -34 28 2 Q34 24 1 24 Q-30 24 -27 3Z',
    p.gradient(-24, 50, flash ? 'white' : '#fff9e6', color, color),
    ink,
    3,
  )
  p.oval(-13, -12, 7, 3, '#ffffffaf', undefined, 0, -0.51)
  if (tank || elite) {
    p.path(
      'M-29 -3 Q-26 -37 4 -30 Q27 -27 30 0 L11 -5 L1 1 L-10 -6Z',
      p.gradient(-30, 30, '#e6feff', tank ? '#6586a4' : '#ef6750'),
      ink,
    )
    p.path('M-6 -29 L-6 -10 L0 -3 L6 -10 L6 -29Z', '#fbcc55', ink, 2)
    for (const k of [-1, 1]) p.oval(18 * k, -12, 2.7, 2.7, '#fff7cb')
  }
  face(p, 0, 5, 1, boss || elite ? 1 : 0)
  if (kind === 'healer') {
    p.line('M0 -21 V-7 M-7 -14 H7', '#2a8047', 9)
    p.line('M0 -21 V-7 M-7 -14 H7', 'white', 5)
  }
  if (kind === 'shield') p.star(0, -12, 10, '#fff68b', '#347fb4', 2, 4)
  if (kind === 'treasure') p.star(0, -11, 10, '#fff47f', '#c37924', 2)
  if (boss) {
    p.path(
      'M-18 -18 L-23 -39 L-9 -31 L0 -48 L10 -31 L23 -39 L17 -18Z',
      p.gradient(-46, 29, '#fff570', '#f9a01a'),
      ink,
    )
    p.star(0, -29, 7, snow ? '#6bdeff' : '#f56b55', ink, 2)
  }
  if (snow && !tank && !elite && !boss)
    p.path('M-19 18 Q1 26 19 18 L17 25 Q0 32 -17 25Z', '#5cc3ff', ink, 2)
}
export function anchor(p: Pen) {
  p.oval(0, -26, 8, 8, '#74d9f1', ink)
  p.path(
    'M-5 -18 H5 V-12 H15 V-5 H5 V13 Q15 10 20 1 L14 -1 L29 -9 L30 9 L26 6 Q20 21 0 26 Q-20 21 -26 6 L-30 9 L-29 -9 L-14 -1 L-20 1 Q-15 10 -5 13 V-5 H-15 V-12 H-5Z',
    p.gradient(-18, 44, 'white', '#84e2ff', '#4373bf'),
    ink,
  )
  p.line('M0 -4 V12', 'white', 2)
}
export function tower(p: Pen, kind: TowerKind, level = 1, angle = -Math.PI / 2, t = 0) {
  const color = towers[kind].color
  const ring = level === 1 ? '#bc875e' : level === 2 ? '#649bbe' : '#ec9224'
  p.shadow(34, 42)
  if (level === 3)
    for (let i = 0; i < 8; i++)
      p.group(0, 18, 1, () => p.rect(-6, -40, 12, 17, 4, '#ffcc3c', ink, 2), (i * tau) / 8)
  p.oval(0, 24, 36, 18, ring, ink, 3)
  p.oval(
    0,
    17,
    36,
    18,
    p.gradient(0, 36, 'white', level === 1 ? '#ffe3ab' : level === 2 ? '#afe3eb' : '#ffd447'),
    ink,
  )
  p.oval(0, 16, 26, 12, ring, ink, 2)
  p.group(
    0,
    -6,
    0.8 + 0.1 * level,
    () => {
      if (kind === 'rocket' || kind === 'bottle' || kind === 'slime') {
        p.oval(0, 8, 24, 19, color, ink)
        p.group(
          0,
          0,
          1,
          () => {
            if (kind === 'rocket') {
              p.path('M-12 1 Q-26 4 -21 24 L0 16 L21 24 Q26 4 12 1', '#ff715b', ink)
              p.path(
                'M-12 14 Q-22 -25 0 -39 Q22 -25 12 14Z',
                p.gradient(-30, 44, 'white', '#bbdeed'),
                ink,
              )
              p.path('M-11 -23 Q-7 -35 0 -39 Q7 -35 11 -23Z', color, ink, 2)
              p.oval(0, -8, 8, 8, '#57ccee', ink, 2)
              p.oval(-2, -10, 3, 3, 'white')
            } else {
              p.rect(-10, -34, 20, 33, 5, '#88ead7', ink)
              p.rect(-14, -36, 28, 10, 4, color, ink)
              if (level >= 2) p.rect(-11, -24, 22, 7, 2, '#ffe65d', ink, 2)
              if (kind === 'slime') p.oval(0, -38, 8, 6, '#c7fa49', ink, 2)
              p.oval(0, 5, 21, 19, p.gradient(-12, 37, '#fefdbd', color), ink)
            }
          },
          angle + Math.PI / 2,
        )
        if (kind !== 'rocket') face(p, 0, 6, 0.72)
      } else if (kind === 'lightning') {
        for (const k of [-1, 1]) p.oval(k * 22, 4, 8, 14, '#82ecff', ink, 2)
        p.oval(0, -3, 25, 26, p.gradient(-29, 54, '#acf4ff', color, '#623baf'), ink)
        p.path('M-1 -34 L-20 0 H-4 L-9 24 L21 -11 H4 L13 -34Z', '#ffed55', ink, 2.5)
        p.line('M-10 -6 L1 -25', '#fffcbb', 3)
        p.star(26, -20, 7, '#fcffb7', ink, 1.5, 4)
      } else if (kind === 'poison') {
        p.rect(-17, -6, 34, 31, 12, '#ffe8ba', ink)
        face(p, 0, 10, 0.61)
        p.path(
          'M-33 0 Q-21 -36 -4 -34 Q21 -36 33 -2 Q30 7 0 3 Q-31 9 -33 0Z',
          p.gradient(-36, 42, '#f7b6ff', color, '#6736ac'),
          ink,
        )
        for (const [x, y, r] of [
          [-13, -15, 7],
          [9, -20, 5],
          [18, -9, 4],
        ])
          p.oval(x, y, r, r, '#cbff73')
        p.oval(26, -24 + Math.sin(t * 4) * 3, 5, 5, '#ccfb59', ink, 2)
      } else if (kind === 'anchor') {
        p.oval(0, 0, 29, 27, p.gradient(-27, 54, '#6ea3cd', '#243860'), ink)
        p.group(0, 0, 0.94, () => anchor(p), Math.sin(t * 3) * 0.16)
      } else if (kind === 'magnet') {
        p.group(
          0,
          0,
          1,
          () => {
            p.path(
              'M-29 -22 H-12 V-1 C-12 14 12 14 12 -1 V-22 H29 V0 C29 36 -29 36 -29 0Z',
              p.gradient(-22, 52, '#ff9690', color, '#b92253'),
              ink,
            )
            for (const k of [-1, 1]) p.rect(k * 20 - 10, -28, 20, 13, 3, '#c9efff', ink)
            p.oval(0, -9, 10, 11, '#ffce28', ink, 2)
            p.star(0, -9, 7, '#fff697')
          },
          angle + Math.PI / 2,
        )
      } else if (kind === 'sunflower') {
        for (let i = 0; i < 9; i++)
          p.group(
            0,
            1,
            1,
            () => p.oval(0, -24, 10, 14, p.gradient(-37, 25, '#fff663', '#ff9f18'), ink, 2.6),
            (i * tau) / 9 + t * 0.6,
          )
        p.oval(0, 1, 21, 21, '#ffac49', ink)
        face(p, 0, 0, 0.8)
      } else if (kind === 'fan') {
        for (let i = 0; i < 4; i++)
          p.group(
            0,
            0,
            1,
            () => {
              p.path(
                'M0 0 Q-15 -43 12 -34 Q28 -31 18 -18 L0 0',
                p.gradient(-36, 36, '#aaffa2', color),
                ink,
              )
              p.line('M6 -13 L13 -26', '#efffe6', 3)
            },
            (i * tau) / 4 + t * 3,
          )
        p.oval(0, 0, 13, 13, '#fff09a', ink)
        face(p, 0, -1, 0.46)
      } else if (kind === 'snowflake') {
        for (let i = 0; i < 6; i++)
          p.group(
            0,
            0,
            1,
            () => {
              const d = 'M0 0 V-32 M-10 -26 L0 -17 L10 -26'
              p.line(d, ink, 10)
              p.line(d, '#8aeaff', 6)
              p.line(d, '#f1ffff', 2)
            },
            (i * tau) / 6 + t * 0.55,
          )
        p.oval(0, 0, 15, 15, color, ink)
        face(p, 0, 0, 0.6)
      } else {
        p.group(
          0,
          0,
          1,
          () => {
            p.star(0, 0, 36, p.gradient(-36, 70, '#ffff91', '#ffac17'), ink, 3, 5, 0.62)
            p.line('M-19 -5 L-10 -7 L-3 -20', '#fffed2', 4)
            face(p, 0, 0, 0.81)
          },
          Math.sin(t * 4) * 0.18,
        )
      }
      if (level === 3) {
        p.path('M-13 -26 L-16 -40 L-6 -35 L0 -45 L7 -35 L16 -40 L12 -26Z', '#ffe152', ink, 2.5)
        p.oval(0, -34, 3, 3, '#ff543e')
      }
    },
    0,
  )
  for (let i = 0; i < level; i++) p.star((i - (level - 1) / 2) * 15, 34, 8, '#fff05a', ink, 2)
}

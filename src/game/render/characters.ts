import type { Species, TowerKind } from '../types'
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
export function carrot(p: Pen, hp: number, t: number, hero = false, bite = 0) {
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
export function monster(p: Pen, kind: Species, t: number, snow = false, flash = false) {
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

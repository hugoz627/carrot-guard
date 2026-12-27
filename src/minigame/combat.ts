import {
  gridWidth,
  gridHeight,
  boardWidth,
  boardHeight,
  boardTop,
  battleHeight,
} from '../game/engine/path'
import { levels, themes } from '../game/data/levels'
import { bosses, shortNames, towers } from '../game/data/units'
import { refund, type Battle } from '../game/engine/battle'
import { skillState, waveState } from '../game/engine/controls'
import { carrot, tower } from '../game/render/characters'
import type { Field } from '../game/render/field'
import { ink, tau } from '../game/render/ink'
import type { Outfit, Point } from '../game/types'
import { coin, symbol, UI } from './ui'

export function hud(ui: UI, b: Battle, field: Field, speed: number, hint: string, hudRight: number) {
  const p = ui.p,
    mid = boardTop / 2 - 2
  p.rect(0, 0, boardWidth, boardTop, 0, p.gradient(0, boardTop, '#fffadb', '#ffda9c'))
  p.rect(0, boardTop - 4, boardWidth, 4, 0, '#b97943')
  // 按可用宽度分配组间距。小屏统一缩放各组件，命中框跟随绘制坐标。
  const spacing = hudRight / 1340,
    unit = Math.min(1, spacing)
  const project = (x: number) => x * spacing
  ui.icon('back', project(53), mid, 67 * unit, 'back')
  p.group(project(199), mid, unit, () => {
    p.label(themes[b.level.theme] + ' · ' + b.level.id, 0, -16, 22, '#995520')
    p.label(b.level.name, 0, 15, 29, ink)
  })
  p.group(project(417), mid, unit, () => {
    p.rect(-114, -28, 228, 56, 23, '#fff6d7', '#bc804a', 3)
    symbol(p, 'heart', -84, 0, 36, '#ef4845')
    p.label(String(b.hp), -43, 1, 29, ink)
    coin(p, 7, 0, 17)
    p.label(String(b.coins), 66, 1, 28, ink)
  })
  p.group(project(641), mid, unit, () => {
    p.label('第 ' + (b.wave || 1) + ' / ' + b.level.waves.length + ' 波', 0, -10, 27, ink)
    p.rect(-83, 12, 166, 16, 8, '#9a633d')
    p.rect(-81, 14, (162 * b.wave) / b.level.waves.length, 12, 6, '#a8e741')
  })
  const wave = waveState(b)
  ui.text(
    'start',
    project(829),
    mid,
    166 * unit,
    67 * unit,
    wave.text,
    29 * unit,
    'green',
    wave.disabled,
  )
  for (const k of ['freeze', 'guard'] as const) {
    const state = skillState(b, k),
      x = project(k === 'freeze' ? 973 : 1064)
    ui.button(
      k,
      x,
      mid,
      80 * unit,
      68 * unit,
      state.active ? 'green' : 'blue',
      state.disabled,
      state.disabled && !state.active,
    )
    p.group(x, mid, unit, () => {
      symbol(p, k === 'freeze' ? 'ice' : 'guard', 0, -15, 28)
      p.label(state.text, 0, 13, 21, ink)
    })
  }
  ui.text(
    'speed',
    project(1150),
    mid,
    69 * unit,
    66 * unit,
    speed + '×',
    30 * unit,
    speed === 2 ? 'orange' : 'cream',
  )
  ui.icon(
    'pause',
    project(1228),
    mid,
    65 * unit,
    b.paused ? 'play' : 'pause',
    b.paused ? 'orange' : 'cream',
  )
  ui.icon('restart', project(1303), mid, 65 * unit, 'restart')
  const bottom = boardTop + boardHeight,
    y = (bottom + battleHeight) / 2,
    center = boardWidth / 2
  p.rect(0, bottom, boardWidth, battleHeight - bottom, 0, '#674334')
  const boss = b.enemies.find((m) => m.species === 'boss')
  if (boss) {
    const spec = bosses[b.level.theme]
    p.label(spec.name, center - 430, y, 26, '#fff6b8')
    p.rect(center - 334, y - 10, 421, 20, 10, '#351e32', '#ffd991', 3)
    p.rect(
      center - 331,
      y - 7,
      (415 * boss.hp) / boss.maxHp,
      14,
      7,
      p.gradient(y - 7, 14, '#ff9595', '#ff3c50'),
    )
    const warning = b.towers.some((t) => t.stun)
      ? '点击眩晕塔摇醒'
      : boss.ability <= 1.4
        ? spec.warning
        : field.boss > 0
          ? spec.name + '来袭！'
          : '点首领集火 · 再点取消'
    p.label(warning, center + 315, y, 26, '#ffe66e')
  } else p.label(hint, center, y, 26, '#fff4bf')
}

// 两侧留出卡片半宽，上下避开状态栏。靠边时在选中格的反方向铺开。
export function positions({ x, y }: Point, count: number) {
  const cx = 50 + x * 100,
    cy = boardTop + 50 + y * 100
  const ring = count > 2 && x >= 2 && x <= gridWidth - 3 && y >= 2 && y <= gridHeight - 3
  const step = count === 2 ? 178 : 137
  const left = Math.min(boardWidth - 10 - step * count, Math.max(10, cx - (step * count) / 2))
  return Array.from({ length: count }, (_, i) => {
    const a = (tau * i) / count
    return ring
      ? {
          x: Math.min(boardWidth - 315, Math.max(315, cx)) + 242 * Math.sin(a),
          y: Math.min(boardTop + boardHeight - 276, Math.max(boardTop + 276, cy)) - 195 * Math.cos(a),
        }
      : { x: left + step * (i + 0.5), y: cy + (y >= 3 ? -1 : 1) * (count === 2 ? 120 : 138) }
  })
}
export function wheel(ui: UI, b: Battle, selected: Point) {
  const p = ui.p,
    t = b.towerAt(selected.x, selected.y)
  if (t) {
    const [up, sell] = positions(selected, 2)
    const cost = towers[t.kind].cost[t.level]
    ui.button('upgrade', up.x, up.y, 164, 108, 'green', !cost || cost > b.coins)
    ui.button('sell', sell.x, sell.y, 164, 108, 'orange')
    for (const [pos, icon, text, value] of [
      [up, 'up', cost ? '升级' : '满级', cost],
      [sell, 'sale', '售卖', refund(t)],
    ] as const) {
      symbol(p, icon, pos.x - 38, pos.y - 23, 31)
      p.label(text, pos.x + 22, pos.y - 21, 30, ink)
      if (value) coin(p, pos.x - 34, pos.y + 20, 14)
      p.label(value ? String(value) : '★★★', pos.x + (value ? 16 : 0), pos.y + 21, 28, ink)
    }
    return
  }
  const pool = b.level.availableTowers
  positions(selected, pool.length).forEach(({ x, y }, i) => {
    const kind = pool[i],
      cost = towers[kind].cost[0],
      disabled = cost > b.coins
    ui.button('build-' + kind, x, y, 118, 137, 'cream', disabled)
    p.group(x, y - 32, 0.71, () => {
      if (disabled) p.c.globalAlpha = 0.5
      tower(p, kind, 1)
    })
    p.label(shortNames[kind], x, y + 12, 23, ink)
    coin(p, x - 29, y + 41, 12)
    p.label(String(cost), x + 15, y + 42, 25, disabled ? '#a22c24' : '#754123')
  })
}
export function result(ui: UI, b: Battle, outfit: Outfit) {
  const p = ui.p,
    m = b.result,
    i = levels.indexOf(b.level),
    next = m && i + 1 < levels.length
  const center = boardWidth / 2
  ui.panel(center, battleHeight / 2, 865, 730, 52)
  p.label(m ? '守卫成功！' : '萝卜被吃掉了', center, 149, 65, m ? '#ffbe40' : '#ff8d66', ink, 12)
  p.group(center, 357, 2.35, () => carrot(p, b.hp, 0, true, 0, outfit))
  p.label(
    b.level.id + '　' + b.level.name + '　·　第 ' + b.wave + ' / ' + b.level.waves.length + ' 波',
    center,
    506,
    35,
    ink,
  )
  if (m) {
    p.rect(center - 285, 551, 252, 68, 29, m.gold ? '#ffd446' : '#dcdfef', ink, 4)
    symbol(p, 'crown', center - 226, 584, 43)
    p.label(m.gold ? '金萝卜' : '银萝卜', center - 126, 586, 36, ink)
    p.rect(center - 3, 551, 293, 68, 29, m.clear ? '#b5e56b' : '#f4d3a0', ink, 4)
    if (m.clear) symbol(p, 'check', center + 56, 584, 44)
    p.label(
      m.clear ? '道具全清' : '剩 ' + b.props.length + ' 个道具',
      m.clear ? center + 176 : center + 144,
      586,
      34,
      ink,
    )
  } else p.label('试试在弯道内侧建塔，别忘了升级！', center, 583, 36, '#965230')
  ui.text('back', next ? center - 262 : center - 147, 696, 222, 94, '选关', 36)
  ui.text(
    'restart',
    next ? center : center + 140,
    696,
    252,
    94,
    '重新挑战',
    36,
    next ? 'cream' : 'orange',
  )
  if (next) ui.text('level-' + (i + 1), center + 262, 696, 222, 94, '下一关', 36, 'orange')
}

import { levels, themes } from '../game/data/levels'
import { bosses, shortNames, towers } from '../game/data/units'
import { refund, type Battle } from '../game/engine/battle'
import { skillState, waveState } from '../game/engine/controls'
import { carrot, tower } from '../game/render/characters'
import type { Field } from '../game/render/field'
import { ink, tau } from '../game/render/ink'
import type { Outfit, Point } from '../game/types'
import { coin, symbol, UI } from './ui'

export const boardTop = 100
export function hud(ui: UI, b: Battle, field: Field, speed: number, hint: string) {
  const p = ui.p
  p.rect(0, 0, 1200, 100, 0, p.gradient(0, 100, '#fffadb', '#ffcb83'), ink, 5)
  ui.icon('back', 54, 49, 75, 'back')
  p.label(themes[b.level.theme] + ' · ' + b.level.id, 192, 29, 22, '#995520')
  p.label(b.level.name, 192, 66, 29, ink)
  p.rect(294, 9, 147, 82, 16, '#fff6d7', '#b9753e', 3)
  symbol(p, 'heart', 327, 31, 33, '#ef4845')
  coin(p, 327, 69, 15)
  p.label(String(b.hp), 388, 31, 29, ink)
  p.label(String(b.coins), 388, 70, 27, ink)
  p.label('第 ' + (b.wave || 1) + ' / ' + b.level.waves.length + ' 波', 536, 37, 26, ink)
  p.rect(465, 60, 142, 17, 8, '#9a633d')
  p.rect(467, 62, (138 * b.wave) / b.level.waves.length, 13, 6, '#a8e741')
  const wave = waveState(b)
  ui.text('start', 697, 49, 148, 75, wave.text, 28, 'green', wave.disabled)
  for (const k of ['freeze', 'guard'] as const) {
    const state = skillState(b, k),
      x = k === 'freeze' ? 825 : 918
    ui.button(
      k,
      x,
      49,
      82,
      78,
      state.active ? 'green' : 'blue',
      state.disabled,
      state.disabled && !state.active,
    )
    symbol(p, k === 'freeze' ? 'ice' : 'guard', x, 33, 31)
    p.label(state.text, x, 64, 22, ink)
  }
  ui.text('speed', 1007, 49, 72, 75, speed + '×', 33, speed === 2 ? 'orange' : 'cream')
  ui.icon('pause', 1085, 49, 69, b.paused ? 'play' : 'pause', b.paused ? 'orange' : 'cream')
  ui.icon('restart', 1161, 49, 69, 'restart')
  p.rect(0, 800, 1200, 56, 0, '#593a34')
  const boss = b.enemies.find((m) => m.species === 'boss')
  if (boss) {
    const spec = bosses[b.level.theme]
    p.label(spec.name, 94, 829, 30, '#fff6b8')
    p.rect(188, 814, 426, 28, 14, '#351e32', '#ffd991', 3)
    p.rect(191, 817, (420 * boss.hp) / boss.maxHp, 22, 11, p.gradient(817, 22, '#ff9595', '#ff3c50'))
    const warning = b.towers.some((t) => t.stun)
      ? '点击眩晕塔摇醒'
      : boss.ability <= 1.4
        ? spec.warning
        : field.boss > 0
          ? spec.name + '来袭！'
          : '点首领集火 · 再点取消'
    p.label(warning, 906, 829, 31, '#ffe66e')
  } else p.label(hint, 600, 829, 30, '#fff4bf')
}

// 两侧留出卡片半宽，上下避开状态栏。靠边时在选中格的反方向铺开。
export function positions({ x, y }: Point, count: number) {
  const cx = 50 + x * 100,
    cy = boardTop + 50 + y * 100
  const ring = count > 2 && x >= 2 && x <= 9 && y >= 2 && y <= 4
  const step = count === 2 ? 178 : 137
  const left = Math.min(1190 - step * count, Math.max(10, cx - (step * count) / 2))
  return Array.from({ length: count }, (_, i) => {
    const a = (tau * i) / count
    return ring
      ? {
          x: Math.min(885, Math.max(315, cx)) + 242 * Math.sin(a),
          y: Math.min(524, Math.max(376, cy)) - 195 * Math.cos(a),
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
  ui.panel(600, 425, 865, 730, 52)
  p.label(m ? '守卫成功！' : '萝卜被吃掉了', 600, 149, 65, m ? '#ffbe40' : '#ff8d66', ink, 12)
  p.group(600, 357, 2.35, () => carrot(p, b.hp, 0, true, 0, outfit))
  p.label(
    b.level.id + '　' + b.level.name + '　·　第 ' + b.wave + ' / ' + b.level.waves.length + ' 波',
    600,
    506,
    35,
    ink,
  )
  if (m) {
    p.rect(315, 551, 252, 68, 29, m.gold ? '#ffd446' : '#dcdfef', ink, 4)
    symbol(p, 'crown', 374, 584, 43)
    p.label(m.gold ? '金萝卜' : '银萝卜', 474, 586, 36, ink)
    p.rect(597, 551, 293, 68, 29, m.clear ? '#b5e56b' : '#f4d3a0', ink, 4)
    if (m.clear) symbol(p, 'check', 656, 584, 44)
    p.label(m.clear ? '道具全清' : '剩 ' + b.props.length + ' 个道具', m.clear ? 776 : 744, 586, 34, ink)
  } else p.label('试试在弯道内侧建塔，别忘了升级！', 600, 583, 36, '#965230')
  ui.text('back', next ? 338 : 453, 696, 222, 94, '选关', 36)
  ui.text('restart', next ? 600 : 740, 696, 252, 94, '重新挑战', 36, next ? 'cream' : 'orange')
  if (next) ui.text('level-' + (i + 1), 862, 696, 222, 94, '下一关', 36, 'orange')
}

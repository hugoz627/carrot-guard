import type { Point } from '../types'
import type { Battle } from './battle'
import { dist } from './path'

// 两端都以格心为整数坐标。先摇醒眩晕塔，再判断萝卜、集火和建塔。
export function tapCell(b: Battle, pos: Point, selected: Point | null) {
  const x = Math.round(pos.x),
    y = Math.round(pos.y)
  const tower = b.towerAt(x, y)
  if (tower && b.wake(tower)) return { selected: null }
  if (x === b.end.x && y === b.end.y) return { selected: null, bounce: true, pop: true }
  const target =
    b.propAt(x, y) ?? b.enemies.find((m) => dist(m, pos) < (m.species === 'boss' ? 0.61 : 0.43))
  if (target) {
    b.lock(target.id)
    const hint =
      b.focus === null
        ? '已取消集火'
        : 'species' in target
          ? '已锁定怪物 · 再点一次取消集火'
          : '已锁定道具 · 再点一次取消集火'
    return { selected: null, pop: true, hint }
  }
  if (!tower && !b.free(x, y)) {
    b.lock(null)
    return { selected: null, hint: '' }
  }
  return { selected: selected?.x === x && selected.y === y ? null : { x, y }, pop: true }
}

export type Skill = 'freeze' | 'guard'
export function skillState(b: Battle, k: Skill) {
  const active = k === 'freeze' ? b.freezeLeft > 0 : b.protected
  const disabled = b.paused || active || !!b.cooldowns[k] || (k === 'freeze' && !b.enemies.length)
  const text = active
    ? k === 'freeze'
      ? b.freezeLeft.toFixed(1) + 's'
      : '守护中'
    : b.cooldowns[k]
      ? Math.ceil(b.cooldowns[k]) + 's'
      : k === 'freeze'
        ? '冰冻'
        : '护盾'
  return { active, disabled, text }
}

export function waveState(b: Battle) {
  const disabled = b.countdown < 0 || b.paused || b.status !== 'playing'
  const text =
    b.status !== 'playing'
      ? '已结束'
      : b.paused
        ? '已暂停'
        : b.countdown < 0
          ? '战斗中'
          : '开波 ' + Math.ceil(b.countdown) + 's'
  return { disabled, text }
}

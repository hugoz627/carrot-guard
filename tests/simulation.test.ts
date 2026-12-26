import { expect, it } from 'vitest'
import { levels } from '../src/game/data/levels'
import { Battle } from '../src/game/engine/battle'
import type { TowerKind } from '../src/game/types'

// 从左上角起，依次指定横坐标、纵坐标、塔种、目标等级。金币不足时等到下一秒。
type Order = [x: number, y: number, kind: TowerKind, goal: number]
const plans: Record<string, Order[]> = {
  '1-1': [
    [4, 2, 'sunflower', 3],
    [2, 3, 'rocket', 2],
    [8, 3, 'rocket', 2],
    [2, 3, 'rocket', 3],
  ],
  '1-2': [
    [3, 2, 'sunflower', 3],
    [6, 3, 'snowflake', 2],
    [5, 3, 'rocket', 3],
    [0, 3, 'rocket', 1],
    [11, 3, 'star', 2],
    [5, 2, 'bottle', 3],
  ],
  '1-3': [
    [3, 2, 'sunflower', 3],
    [6, 2, 'rocket', 3],
    [5, 2, 'star', 3],
    [8, 5, 'snowflake', 3],
    [9, 4, 'rocket', 3],
  ],
  '2-1': [
    [4, 3, 'sunflower', 3],
    [2, 2, 'rocket', 3],
    [7, 3, 'star', 3],
    [8, 4, 'rocket', 3],
    [5, 2, 'fan', 3],
  ],
  '2-2': [
    [6, 2, 'sunflower', 3],
    [5, 4, 'snowflake', 3],
    [5, 2, 'rocket', 3],
    [6, 4, 'rocket', 3],
    [7, 4, 'star', 3],
    [9, 3, 'rocket', 3],
    [3, 2, 'rocket', 3],
  ],
  '2-3': [
    [4, 3, 'sunflower', 3],
    [4, 1, 'rocket', 3],
    [5, 4, 'star', 3],
    [6, 2, 'snowflake', 3],
    [7, 2, 'rocket', 3],
    [5, 5, 'star', 3],
  ],
  '1-4': [
    [3, 3, 'lightning', 3],
    [7, 3, 'rocket', 3],
    [4, 2, 'poison', 3],
    [1, 2, 'rocket', 3],
    [9, 4, 'lightning', 3],
    [6, 3, 'slime', 3],
  ],
  '2-4': [
    [4, 3, 'lightning', 3],
    [7, 4, 'rocket', 3],
    [3, 2, 'star', 3],
    [6, 3, 'poison', 3],
    [4, 2, 'snowflake', 3],
    [9, 3, 'rocket', 3],
  ],
  '3-1': [
    [4, 3, 'anchor', 3],
    [8, 2, 'rocket', 3],
    [2, 4, 'magnet', 3],
    [5, 3, 'rocket', 3],
    [7, 3, 'snowflake', 3],
    [8, 3, 'slime', 3],
  ],
  '3-2': [
    [4, 2, 'anchor', 3],
    [6, 4, 'lightning', 3],
    [8, 3, 'rocket', 3],
    [5, 2, 'poison', 3],
    [5, 4, 'snowflake', 3],
    [9, 3, 'rocket', 3],
  ],
  '3-3': [
    [3, 2, 'anchor', 3],
    [7, 4, 'lightning', 3],
    [3, 4, 'rocket', 3],
    [5, 4, 'magnet', 3],
    [6, 4, 'snowflake', 3],
    [8, 3, 'anchor', 3],
  ],
  '3-4': [
    [4, 2, 'anchor', 3],
    [6, 4, 'lightning', 3],
    [8, 3, 'rocket', 3],
    [4, 4, 'poison', 3],
    [6, 3, 'snowflake', 3],
    [9, 3, 'rocket', 3],
    [3, 2, 'magnet', 3],
  ],
  '4-1': [
    [4, 3, 'poison', 3],
    [7, 3, 'rocket', 3],
    [2, 2, 'magnet', 3],
    [5, 3, 'star', 3],
    [4, 2, 'sunflower', 3],
    [9, 2, 'rocket', 3],
  ],
  '4-2': [
    [3, 2, 'anchor', 3],
    [8, 4, 'lightning', 3],
    [2, 2, 'poison', 3],
    [6, 4, 'star', 3],
    [8, 3, 'snowflake', 3],
    [3, 3, 'rocket', 3],
    [9, 3, 'lightning', 3],
  ],
  '4-3': [
    [3, 3, 'anchor', 3],
    [8, 3, 'lightning', 3],
    [3, 4, 'magnet', 3],
    [3, 2, 'poison', 3],
    [8, 2, 'snowflake', 3],
    [10, 4, 'rocket', 3],
    [7, 4, 'rocket', 3],
    [2, 3, 'lightning', 3],
  ],
  '4-4': [
    [3, 2, 'anchor', 3],
    [8, 2, 'lightning', 3],
    [9, 4, 'rocket', 3],
    [6, 3, 'poison', 3],
    [8, 4, 'snowflake', 3],
    [3, 3, 'rocket', 3],
    [5, 5, 'rocket', 3],
    [9, 2, 'rocket', 3],
    [2, 4, 'lightning', 3],
  ],
}
for (const level of levels) {
  const plan = plans[level.id]
  it(level.id + ' 道路与多格道具不重叠', () => {
    const game = new Battle(level)
    expect(new Set(level.availableTowers).size).toBe(level.availableTowers.length)
    expect(level.availableTowers.length).toBeGreaterThanOrEqual(5)
    expect(level.availableTowers.length).toBeLessThanOrEqual(7)
    for (const [idx, tile] of game.tiles) {
      expect(game.road.has(idx)).toBe(tile !== 'hill')
      expect(game.propAt(idx % 12, Math.floor(idx / 12))).toBeUndefined()
    }
    for (const p of level.props)
      for (let x = p.x; x < p.x + p.w; x++)
        for (let y = p.y; y < p.y + p.h; y++) {
          expect(x >= 0 && x < 12 && y >= 0 && y < 7).toBe(true)
          expect(game.road.has(y * 12 + x), JSON.stringify(p)).toBe(false)
          expect(game.propAt(x, y)).toBe(game.props[level.props.indexOf(p)])
        }
    for (const path of game.paths) {
      expect(path.at(-1)).toEqual(game.end)
      for (const { x, y } of path) expect(x >= 0 && x < 12 && y >= 0 && y < 7).toBe(true)
    }
  })
  it(level.id + ' 满血通关并清空道具', () => {
    const game = new Battle(level)
    let order = 0
    for (let second = 0; second < 600 && game.status === 'playing'; second++) {
      while (order < plan.length) {
        const [x, y, kind, goal] = plan[order]
        if (!game.towerAt(x, y) && !game.build(x, y, kind)) break
        const tower = game.towerAt(x, y)!
        if (tower.level < goal && !game.upgrade(tower)) break
        if (tower.level >= goal) order++
      }
      game.step(1)
    }
    expect(game.hp).toBe(10)
    expect(game.props).toHaveLength(0)
    expect(game.wave).toBe(level.waves.length)
    expect(game.result).toEqual({ gold: true, clear: true })
  })
  it(level.id + ' 不设防必败', () => {
    const game = new Battle(level)
    game.step(600)
    expect(game.status).toBe('lose')
  })
}

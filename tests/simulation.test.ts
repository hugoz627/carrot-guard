import { expect, it } from 'vitest'
import { levels } from '../src/game/data/levels'
import { gridWidth, gridHeight, key } from '../src/game/engine/path'
import { Battle } from '../src/game/engine/battle'
import type { TowerKind } from '../src/game/types'

// 从左上角起，依次指定横坐标、纵坐标、塔种、目标等级。金币不足时等到下一秒。
type Order = [x: number, y: number, kind: TowerKind, goal: number]
const plans: Record<string, Order[]> = {
  '1-1': [
    [4, 2, 'sunflower', 3],
    [2, 3, 'rocket', 2],
    [11, 3, 'rocket', 2],
    [2, 3, 'rocket', 3],
  ],
  '1-2': [
    [3, 2, 'sunflower', 3],
    [8, 3, 'snowflake', 2],
    [6, 3, 'rocket', 3],
    [0, 3, 'rocket', 1],
    [13, 2, 'rocket', 2],
    [6, 2, 'bottle', 3],
  ],
  '1-3': [
    [3, 2, 'sunflower', 3],
    [8, 2, 'rocket', 3],
    [6, 2, 'star', 3],
    [11, 5, 'snowflake', 3],
    [12, 4, 'rocket', 3],
  ],
  '2-1': [
    [5, 3, 'sunflower', 3],
    [2, 2, 'rocket', 3],
    [9, 3, 'star', 3],
    [11, 4, 'rocket', 3],
    [6, 2, 'fan', 3],
  ],
  '2-2': [
    [7, 2, 'sunflower', 3],
    [6, 4, 'snowflake', 3],
    [6, 2, 'rocket', 3],
    [7, 4, 'rocket', 3],
    [9, 4, 'star', 3],
    [12, 3, 'rocket', 3],
    [3, 2, 'rocket', 3],
  ],
  '2-3': [
    [5, 3, 'sunflower', 3],
    [5, 1, 'rocket', 3],
    [6, 4, 'star', 3],
    [8, 2, 'snowflake', 3],
    [9, 2, 'rocket', 3],
    [6, 5, 'star', 3],
    [11, 3, 'rocket', 2],
  ],
  '1-4': [
    [3, 3, 'lightning', 3],
    [9, 3, 'rocket', 3],
    [4, 2, 'poison', 3],
    [1, 2, 'rocket', 3],
    [12, 4, 'lightning', 3],
    [8, 3, 'slime', 3],
  ],
  '2-4': [
    [4, 3, 'lightning', 3],
    [9, 4, 'rocket', 3],
    [3, 2, 'star', 3],
    [7, 3, 'poison', 3],
    [4, 2, 'snowflake', 3],
    [12, 3, 'rocket', 3],
  ],
  '3-1': [
    [4, 3, 'anchor', 3],
    [11, 2, 'rocket', 3],
    [2, 4, 'magnet', 3],
    [6, 3, 'rocket', 3],
    [9, 3, 'snowflake', 3],
    [11, 3, 'slime', 3],
  ],
  '3-2': [
    [4, 2, 'anchor', 3],
    [7, 4, 'lightning', 3],
    [11, 3, 'rocket', 3],
    [6, 2, 'poison', 3],
    [6, 4, 'snowflake', 3],
    [12, 3, 'rocket', 3],
  ],
  '3-3': [
    [3, 2, 'anchor', 3],
    [9, 4, 'lightning', 3],
    [3, 4, 'rocket', 3],
    [6, 4, 'magnet', 3],
    [8, 4, 'snowflake', 3],
    [11, 3, 'anchor', 3],
    [13, 2, 'star', 3],
  ],
  '3-4': [
    [4, 2, 'anchor', 3],
    [7, 4, 'lightning', 3],
    [11, 3, 'rocket', 3],
    [4, 4, 'poison', 3],
    [7, 3, 'snowflake', 3],
    [12, 3, 'rocket', 3],
    [3, 2, 'magnet', 3],
  ],
  '4-1': [
    [4, 3, 'poison', 3],
    [9, 3, 'rocket', 3],
    [2, 2, 'magnet', 3],
    [6, 3, 'star', 3],
    [4, 2, 'sunflower', 3],
    [12, 2, 'rocket', 3],
  ],
  '4-2': [
    [3, 2, 'anchor', 3],
    [11, 4, 'lightning', 3],
    [2, 2, 'poison', 3],
    [8, 4, 'star', 3],
    [11, 3, 'snowflake', 3],
    [3, 3, 'rocket', 3],
    [12, 3, 'lightning', 3],
  ],
  '4-3': [
    [4, 3, 'anchor', 3],
    [10, 3, 'lightning', 3],
    [4, 4, 'magnet', 3],
    [4, 2, 'poison', 3],
    [10, 2, 'snowflake', 3],
    [14, 4, 'rocket', 3],
    [9, 4, 'rocket', 3],
    [11, 3, 'sunflower', 3],
  ],
  '4-4': [
    [3, 2, 'anchor', 3],
    [11, 2, 'lightning', 3],
    [12, 4, 'rocket', 3],
    [10, 3, 'poison', 3],
    [11, 4, 'snowflake', 3],
    [10, 4, 'rocket', 3],
    [6, 5, 'rocket', 3],
    [12, 2, 'rocket', 3],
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
    const tiles = Object.values(level.tiles ?? {}).flat()
    expect(game.tiles.size).toBe(tiles.length)
    for (const [x, y] of tiles) expect(x >= 0 && x < gridWidth && y >= 0 && y < gridHeight).toBe(true)
    for (const [a, b] of level.portals ?? []) {
      expect(
        game.paths.some((path) =>
          path.some(
            (p, i) => p.x === a[0] && p.y === a[1] && path[i + 1]?.x === b[0] && path[i + 1]?.y === b[1],
          ),
        ),
      ).toBe(true)
    }
    for (const [idx, tile] of game.tiles) {
      expect(game.road.has(idx)).toBe(tile !== 'hill')
      expect(game.propAt(idx % gridWidth, Math.floor(idx / gridWidth))).toBeUndefined()
    }
    for (const p of level.props)
      for (let x = p.x; x < p.x + p.w; x++)
        for (let y = p.y; y < p.y + p.h; y++) {
          expect(x >= 0 && x < gridWidth && y >= 0 && y < gridHeight).toBe(true)
          expect(game.road.has(key(x, y)), JSON.stringify(p)).toBe(false)
          expect(game.propAt(x, y)).toBe(game.props[level.props.indexOf(p)])
        }
    for (const path of game.paths) {
      expect(path[0].x).toBe(0)
      expect(game.end.x).toBe(gridWidth - 1)
      expect(path.at(-1)).toEqual(game.end)
      for (const { x, y } of path) expect(x >= 0 && x < gridWidth && y >= 0 && y < gridHeight).toBe(true)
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

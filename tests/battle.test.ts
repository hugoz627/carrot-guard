import { it, expect } from 'vitest'
import { levels } from '../src/game/data/levels'
import { towers } from '../src/game/data/units'
import { Battle, tick } from '../src/game/engine/battle'
import { gridWidth, expand, position } from '../src/game/engine/path'
import { complete, read, write } from '../src/game/engine/save'
import type { Level, PropSpec, TowerKind } from '../src/game/types'

const level: Level = {
  ...levels[0],
  coins: 3000,
  props: [],
  routes: [
    [
      [0, 0],
      [gridWidth - 1, 0],
    ],
  ],
  waves: [{ group: ['bud'], gap: 1, power: 1 }],
}
const item = (x: number, y: number): PropSpec => ({ x, y, w: 1, h: 1, kind: 'pumpkin' })
function attack(kind: TowerKind, extra: PropSpec[] = [], upgrade = 1) {
  const game = new Battle({ ...level, props: [item(3, 3), ...extra] })
  game.build(2, 3, kind)
  for (let i = 1; i < upgrade; i++) game.upgrade(game.towers[0])
  game.lock(game.props[0].id)
  game.step(tick)
  return game
}
it('按弯道的剩余距离继续移动，在终点停下', () => {
  const path = expand([
    [0, 2],
    [2, 2],
    [2, 5],
  ])
  expect(position(path, 2.5)).toEqual({ x: 2, y: 2.5 })
  expect(position(path, 200)).toEqual({ x: 2, y: 5 })
})
it('上下两路轮流出怪，经过同一个汇合格', () => {
  const b = new Battle(levels[5])
  b.startWave()
  b.step(1)
  expect(b.enemies.map((m) => [m.route, m.y])).toEqual([
    [0, 1],
    [1, 5],
  ])
  b.step(6)
  expect(b.enemies.slice(0, 2).map((m) => m.y)).toEqual([3, 3])
  expect(b.paths[0].slice(6)).toEqual(b.paths[1].slice(6))
})
it('固定步长不受调用粒度影响', () => {
  const a = new Battle(levels[0]),
    b = new Battle(levels[0])
  a.build(4, 2, 'sunflower')
  b.build(4, 2, 'sunflower')
  a.step(27)
  for (let i = 0; i < 270; i++) b.step(0.1)
  expect([a.wave, a.coins, a.enemies, a.props]).toEqual([b.wave, b.coins, b.enemies, b.props])
})
it('瓶子炮只射击选定的一个目标，满级射速更快', () => {
  const b = attack('bottle', [item(2, 4)])
  expect(b.props.map((o) => o.hp)).toEqual([89, 100])
  expect(attack('bottle', [], 3).towers[0].cooldown).toBeLessThan(b.towers[0].cooldown)
})
it('粘液减速会持续，炮塔售出后会逐渐消失', () => {
  const b = new Battle(level)
  b.build(0, 1, 'slime')
  b.startWave()
  b.step(0.1)
  expect(b.enemies[0].slow).toBeGreaterThan(1.8)
  b.sell(b.towers[0])
  b.step(1)
  expect(b.enemies[0].distance).toBeLessThan(0.7)
  b.step(2)
  expect(b.enemies[0].slow).toBe(0)
})
it('风扇穿过射程外的后排道具，侧面的道具无损', () => {
  const b = attack('fan', [item(6, 3), item(4, 4)])
  expect(b.props.map((p) => p.hp)).toEqual([82, 82, 100])
})
it('太阳花以塔为圆心，波及背面及斜角', () => {
  expect(attack('sunflower', [item(1, 3), item(3, 4), item(4, 3)]).props.map((p) => p.hp)).toEqual([
    80, 80, 80, 100,
  ])
})
it('满级雪花同时冻结一群怪并在解冻后减速', () => {
  const b = new Battle({ ...level, waves: [{ group: ['tank', 'tank'], gap: 0.1, power: 1 }] })
  b.startWave()
  b.step(0.2)
  b.build(0, 1, 'snowflake')
  b.upgrade(b.towers[0])
  b.upgrade(b.towers[0])
  b.step(tick)
  const before = b.enemies.map((m) => m.distance)
  expect(before).toHaveLength(2)
  b.step(0.2)
  expect(b.enemies.map((m) => m.distance)).toEqual(before)
  b.step(0.1)
  expect(b.enemies.every((m) => m.freeze === 0 && m.slow > 0)).toBe(true)
})
it('星星在目标处爆炸，不会伤及塔后道具', () => {
  expect(attack('star', [item(1, 3), item(4, 3)]).props.map((v) => v.hp)).toEqual([71, 100, 71])
})
it('火箭重创远处集火目标，尾焰只灼伤沿途目标', () => {
  const b = new Battle({ ...level, props: [item(3, 3), item(6, 3), item(7, 3)] })
  b.build(2, 3, 'rocket')
  b.lock(b.props[1].id)
  b.step(tick)
  expect(b.props.map((p) => p.hp)).toEqual([68, 17, 100])
})
it('多格道具阻止建塔，拆除腾出格子并自动生成隐藏塔', () => {
  const b = new Battle({ ...level, props: [{ ...item(2, 2), w: 2, h: 2, hiddenTower: 'star' }] })
  expect(b.build(3, 3, 'rocket')).toBe(false)
  b.build(0, 2, 'rocket')
  b.lock(b.props[0].id)
  b.step(7)
  expect(b.free(3, 3)).toBe(true)
  expect(b.towerAt(2, 2)?.kind).toBe('star')
  expect(b.focus).toBeNull()
  expect(b.coins).toBeGreaterThan(2800)
})
it('暂停时可建塔、升级、切换集火及出售，但不会推进时间或波次', () => {
  const b = new Battle(levels[0])
  b.paused = true
  expect(b.build(4, 2, 'bottle')).toBe(true)
  expect(b.startWave()).toBe(false)
  b.lock(b.props[0].id)
  b.lock(b.props[1].id)
  expect(b.focus).toBe(b.props[1].id)
  const t = b.towers[0]
  expect(b.upgrade(t)).toBe(true)
  expect(b.upgrade(t)).toBe(true)
  expect(b.upgrade(t)).toBe(false)
  b.step(99)
  expect(b.time).toBe(0)
  expect(b.sell(t)).toBe(true)
  expect(b.sell(t)).toBe(false)
  expect(b.coins).toBe(420 - (80 + 100 + 140) * 0.2)
})
it('余额不足、越界及道路建塔均不扣款', () => {
  const b = new Battle({ ...level, coins: 100 })
  expect(b.build(4, 2, 'rocket')).toBe(false)
  expect(b.build(gridWidth, 2, 'bottle')).toBe(false)
  expect(b.build(-1, 2, 'bottle')).toBe(false)
  expect(b.build(1, 0, 'bottle')).toBe(false)
  expect(b.coins).toBe(100)
  b.build(2, 2, 'bottle')
  expect(b.upgrade(b.towers[0])).toBe(false)
  expect(b.coins).toBe(100 - towers.bottle.cost[0])
})
it('分裂怪被击倒后，两只小果冻继续沿原路前进', () => {
  const b = new Battle({ ...level, waves: [{ group: ['split'], power: 0.8, gap: 1 }] })
  b.startWave()
  b.step(2)
  b.build(2, 1, 'rocket')
  b.step(tick)
  expect(b.enemies.map((m) => m.species)).toEqual(['tiny', 'tiny'])
  expect(b.enemies[0].distance).toBeGreaterThan(2)
  expect(b.status).toBe('playing')
})
it('末波漏怪仍可银萝卜通关，道具未清不发全清奖章', () => {
  const b = new Battle({ ...level, props: [item(2, 2)] })
  b.startWave()
  b.step(gridWidth)
  expect(b.hp).toBe(9)
  expect(b.result).toEqual({ gold: false, clear: false })
  expect(b.build(1, 1, 'bottle')).toBe(false)
})
it('首领登场有提示，抵达终点立即判负', () => {
  const cues: string[] = []
  const b = new Battle({ ...level, waves: [{ group: ['boss'], power: 1, gap: 2 }] }, (e) =>
    cues.push(e.cue),
  )
  b.startWave()
  b.step(30)
  expect(b.hp).toBe(0)
  expect(b.result).toBeNull()
  expect(cues).toEqual(['boss', 'warning', 'cast', 'warning', 'cast', 'warning', 'cast', 'bite', 'lose'])
})
it('存档独立合并最佳奖章并保留开关，损坏数据安全回退', () => {
  let value = '{'
  const port = {
    getItem: () => value,
    setItem: (_: string, v: string) => {
      value = v
    },
  }
  const s = read(port)
  expect(s.medals).toEqual({})
  s.music = false
  s.trial = true
  complete(s, '1-1', { gold: true, clear: false })
  complete(s, '1-1', { gold: false, clear: true })
  expect(write(port, s)).toBe(true)
  expect(read(port)).toEqual({ ...s, medals: { '1-1': { gold: true, clear: true } } })
  expect(
    write(
      {
        ...port,
        setItem() {
          throw Error('Quota exceeded')
        },
      },
      s,
    ),
  ).toBe(false)
})

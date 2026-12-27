import { it, expect } from 'vitest'
import { levels } from '../src/game/data/levels'
import { enemies, towerKinds, towers } from '../src/game/data/units'
import { gridWidth, gridHeight } from '../src/game/engine/path'
import { Battle, tick } from '../src/game/engine/battle'
import { canWear, read, write, complete, unlocked, goldCount, wearing } from '../src/game/engine/save'
import type { GameEvent, Level, PropSpec, Species, TowerKind } from '../src/game/types'

function match(group: Species[], custom: Partial<Level> = {}, gap = 0.1) {
  const events: GameEvent[] = []
  const b = new Battle(
    {
      ...levels[0],
      availableTowers: towerKinds,
      props: [],
      coins: 6000,
      routes: [
        [
          [0, 0],
          [gridWidth - 1, 0],
        ],
      ],
      waves: [{ group, gap, power: 1 }],
      ...custom,
    },
    (e) => events.push(e),
  )
  b.startWave()
  return { b, events }
}
const prop = (x: number, y: number): PropSpec => ({ x, y, w: 1, h: 1, kind: 'mushroom' })
function build(b: Battle, kind: TowerKind, level = 1, x = 0, y = 1) {
  expect(b.build(x, y, kind)).toBe(true)
  const t = b.towerAt(x, y)!
  for (let i = 1; i < level; i++) expect(b.upgrade(t)).toBe(true)
  return t
}

it.each([1, 2, 3])('闪电链 %i 级逐跳选择不同目标', (level) => {
  const { b, events } = match(Array(6).fill('tank'))
  b.step(0.6)
  build(b, 'lightning', level)
  b.step(tick)
  expect(b.enemies.filter((m) => m.hp < m.maxHp)).toHaveLength(level + 2)
  const arcs = events.filter((e) => e.tower === 'lightning')
  expect(arcs).toHaveLength(level + 2)
  for (let i = 1; i < arcs.length; i++)
    expect(arcs[i].source).toEqual({ x: arcs[i - 1].x, y: arcs[i - 1].y })
})
it('泡泡先吸收伤害，闪电双倍破盾并只触发一次破泡', () => {
  const { b, events } = match(['shield'])
  build(b, 'lightning')
  b.step(tick)
  const m = b.enemies[0]
  expect(m.hp).toBe(m.maxHp)
  expect(m.shield).toBe(Math.ceil(m.maxHp * 0.8) - 52)
  b.step(1.9)
  expect(m.shield).toBe(0)
  expect(m.hp).toBeLessThan(m.maxHp)
  expect(events.filter((e) => e.cue === 'burst')).toHaveLength(1)
})
it('毒雾使铁甲蜗失去护甲，卖塔后仍每半秒流血，三秒后恢复', () => {
  const { b } = match(['tank'])
  const t = build(b, 'poison')
  b.step(tick)
  b.sell(t)
  const m = b.enemies[0]
  expect(m.hp).toBe(m.maxHp - 26)
  const bottle = build(b, 'bottle')
  b.step(tick)
  b.sell(bottle)
  expect(m.hp).toBe(m.maxHp - 37)
  b.step(0.5)
  expect(m.hp).toBeCloseTo(m.maxHp - 37 - 26 * 0.32)
  b.step(2.5)
  const hp = m.hp
  expect(m.poison).toBe(0)
  build(b, 'bottle', 1, 2)
  b.step(tick)
  expect(hp - m.hp).toBe(11 - enemies.tank.armor)
})
it.each([1, 2, 3])('船锚 %i 级优先拆最近道具，附近没有道具时弹向同伴', (level) => {
  const { b } = match(['tank', 'tank'], { props: [prop(1, 2), prop(1, 1), prop(0, 2), prop(6, 1)] })
  b.step(0.12)
  build(b, 'anchor', level)
  b.step(tick)
  expect(b.props.filter((p) => p.hp === p.maxHp)).toHaveLength(4 - level)
  expect(b.propAt(1, 1)?.hp ?? 0).toBeLessThan(100)
  expect(b.enemies.at(-1)?.hp).toBe(142)
  const other = match(Array(5).fill('tank')).b
  other.step(0.5)
  build(other, 'anchor', level)
  other.step(tick)
  expect(other.enemies.filter((m) => m.hp === m.maxHp)).toHaveLength(4 - level)
})
it('磁铁命中时轻减速并吸金，友塔击杀及拆除也有奖励', () => {
  const { b, events } = match(['bud', 'tank'], { props: [prop(1, 1)] }, 5)
  build(b, 'magnet')
  b.step(0.5)
  expect(b.enemies[0].distance).toBeCloseTo(tick + (0.5 - tick) * 0.82)
  expect(b.coins).toBe(6000 - 115 + 1)
  build(b, 'rocket', 2, 2)
  b.step(2)
  expect(events.some((e) => e.cue === 'kill')).toBe(true)
  expect(events.some((e) => e.cue === 'break')).toBe(true)
  expect(events.filter((e) => e.cue === 'drain' && e.text === '+3')).toHaveLength(2)
})
it('花灵只治疗受伤同伴且不超过上限', () => {
  const { b, events } = match(['healer', 'bud', 'tank'])
  b.step(1)
  const [healer, bud, tank] = b.enemies
  healer.hp -= 15
  bud.hp -= 6
  tank.hp -= 32
  b.step(1.6)
  expect(healer.hp).toBe(healer.maxHp - 15)
  expect(bud.hp).toBe(bud.maxHp)
  expect(tank.hp).toBeGreaterThan(tank.maxHp - 32)
  expect(events.filter((e) => e.cue === 'heal')).toHaveLength(2)
})
it('潜行幽灵即使被集火也躲避单体锁定，周期复现，靠近出口强制现身', () => {
  const { b } = match(['ghost'])
  b.step(0.1)
  const ghost = b.enemies[0]
  expect(ghost.hidden).toBe(true)
  b.lock(ghost.id)
  const t = build(b, 'bottle')
  b.step(0.7)
  expect(ghost.hp).toBe(ghost.maxHp)
  b.sell(t)
  b.step(1.5)
  expect(ghost.hidden).toBe(false)
  b.step(3)
  expect(ghost.hidden).toBe(true)
  b.step(4.9)
  expect(ghost.reveal).toBeGreaterThan(0)
  expect(ghost.hidden).toBe(false)
})
it.each(['slime', 'magnet', 'snowflake', 'sunflower', 'star', 'lightning', 'poison'] as const)(
  '%s 使潜行幽灵立即显形并进入冷却',
  (kind) => {
    const { b } = match(['ghost', 'tank'])
    b.step(0.15)
    const ghost = b.enemies[0]
    expect(ghost.hidden).toBe(true)
    const t = build(b, kind)
    b.step(tick)
    expect(ghost.hidden).toBe(false)
    b.sell(t)
    b.step(1)
    expect(ghost.hidden).toBe(false)
    expect(ghost.reveal).toBeGreaterThan(0)
  },
)
it('财宝怪逃脱不扣血也不消耗护盾，击倒有金币雨', () => {
  const { b } = match(['treasure'])
  b.rescue('guard')
  b.step(8)
  expect(b.protected).toBe(true)
  expect(b.hp).toBe(10)
  expect(b.coins).toBe(6000)
  const run = match(['treasure'])
  build(run.b, 'rocket')
  run.b.step(0.1)
  expect(run.b.coins).toBe(6000 - 200 + 120)
  expect(run.events.some((e) => e.cue === 'rain')).toBe(true)
})
it.each(['garden', 'frost', 'bay', 'cosmos'] as const)('%s 首领预警先于施法并重复触发', (theme) => {
  const { b, events } = match(['boss'], { theme })
  b.step(3.5)
  expect(events.map((e) => e.cue)).toEqual(['boss', 'warning'])
  b.step(8)
  expect(events.filter((e) => ['warning', 'cast'].includes(e.cue)).map((e) => e.cue)).toEqual([
    'warning',
    'cast',
    'warning',
    'cast',
  ])
})
it('田园重踏只震晕最近一塔，点击摇醒后立即恢复计时', () => {
  const { b } = match(['boss'])
  b.step(3.95)
  const near = build(b, 'rocket', 1, 3),
    far = build(b, 'bottle', 1, 4)
  b.step(0.1)
  expect(near.stun).toBeCloseTo(2.13, 1)
  expect(far.stun).toBe(0)
  const cd = near.cooldown
  b.step(0.6)
  expect(near.cooldown).toBe(cd)
  expect(b.wake(near)).toBe(true)
  expect(b.wake(near)).toBe(false)
  b.step(0.5)
  expect(near.cooldown).toBeCloseTo(cd - 0.5)
})
it('霜原寒风只降低最近两塔 35% 射速，效果自然消退', () => {
  const { b } = match(['boss'], { theme: 'frost' })
  b.step(3.95)
  for (const x of [2, 3, 4]) build(b, 'rocket', 1, x)
  b.step(0.1)
  const cd = b.towers.map((t) => t.cooldown)
  b.step(1)
  for (const [i, t] of b.towers.entries()) expect(cd[i] - t.cooldown).toBeCloseTo(i < 2 ? 0.65 : 1)
  b.step(3)
  expect(b.towers.every((t) => t.chill === 0)).toBe(true)
})
it('船长召唤两只冲锋海星，半血后增至三只', () => {
  const { b } = match(['boss'], { theme: 'bay' })
  b.step(4)
  expect(b.enemies.slice(1).map((m) => m.species)).toEqual(['starfish', 'starfish'])
  b.enemies[0].hp = 600
  b.step(7)
  expect(b.enemies.filter((m) => m.species === 'starfish')).toHaveLength(3)
})
it('暗影魔像开启星盾，召唤两只小幽灵', () => {
  const { b } = match(['boss'], { theme: 'cosmos' })
  b.step(4.1)
  expect(b.enemies[0].shield).toBeGreaterThan(0)
  expect(b.enemies.slice(1).map((m) => m.species)).toEqual(['ghost', 'ghost'])
  expect(b.enemies.slice(1).every((m) => m.summoned && m.hidden)).toBe(true)
})
it('高地扩大射程 15%，同时提升伤害 10%', () => {
  const { b } = match(['bud'], { tiles: { hill: [[2, 1]] } })
  const t = build(b, 'bottle', 1, 2)
  b.step(tick)
  expect(b.range(t, t.kind)).toBeCloseTo(towers.bottle.range[0] * 1.15)
  expect(b.enemies[0].hp).toBeCloseTo(49 - 11 * 1.1)
})
it.each([
  ['ice', 1.3],
  ['shoal', 0.75],
] as const)('%s 只改变格内速度', (tile, factor) => {
  const { b } = match(['bud'], { tiles: { [tile]: [[0, 0]] } })
  b.step(0.3)
  expect(b.enemies[0].distance).toBeCloseTo(0.3 * factor)
  b.step(1)
  const pos = b.enemies[0].distance
  b.step(0.3)
  expect(b.enemies[0].distance - pos).toBeCloseTo(0.3)
})
it('两路分别直接跳到对侧星门，连线下仍然可建塔', () => {
  const level = levels.find((l) => l.id === '4-3')!
  const { b, events } = match(['bud', 'bud'], { routes: level.routes, portals: level.portals })
  expect(b.free(7, 3)).toBe(true)
  expect(b.free(5, 1)).toBe(false)
  b.step(6.3)
  expect(b.enemies.map((m) => m.y)).toEqual([5, 1])
  expect(b.enemies[0].x).toBeCloseTo(9.3)
  expect(events.filter((e) => e.cue === 'warp')).toHaveLength(4)
})
it.each([
  ['3-1', 2, 3, 'tower'],
  ['4-2', 2, 3, 'rain'],
  ['3-4', 4, 3, 'freeze'],
] as const)('盲盒 %s 在不同时间切片下得到同一奖品', (id, x, y, prize) => {
  for (const dt of [0.1, tick]) {
    const { b, events } = match(['bud'], {
      id,
      availableTowers: ['rocket'],
      props: [{ ...prop(x, y), kind: 'mystery' }],
    })
    expect(b.build(1, 2, 'lightning')).toBe(false)
    build(b, 'rocket', 2, x, y + 1)
    b.lock(b.props[0].id)
    b.step(dt)
    expect(b.props).toHaveLength(0)
    expect(b.towerAt(x, y)?.kind).toBe(prize === 'tower' ? 'lightning' : undefined)
    expect(b.freezeLeft > 3).toBe(prize === 'freeze')
    expect(b.coins).toBe(6000 - 440 + 36 + (prize === 'rain' ? 150 : 0))
    expect(events.some((e) => e.cue === 'rain')).toBe(prize === 'rain')
  }
})
it('全场冰冻持续 3.5 秒，揭露幽灵并冻住后续出场者，暂停不扣冷却', () => {
  const { b } = match(['ghost', 'runner'], {}, 1)
  expect(b.rescue('freeze')).toBe(false)
  b.step(0.1)
  expect(b.rescue('freeze')).toBe(true)
  expect(b.enemies[0].hidden).toBe(false)
  const pos = b.enemies[0].x
  b.paused = true
  b.step(2)
  expect(b.cooldowns.freeze).toBe(45)
  b.paused = false
  b.step(3.5)
  expect(b.enemies.map((m) => m.x)).toEqual([pos, 0])
  expect(b.rescue('freeze')).toBe(false)
  b.step(0.1)
  expect(b.enemies[0].x).toBeGreaterThan(pos)
})
it('护盾只抵消下一次啃咬，可挡住首领的十点伤害', () => {
  const { b } = match(['boss', 'runner'], {}, 16)
  expect(b.rescue('guard')).toBe(true)
  b.step(23.5)
  expect(b.hp).toBe(10)
  expect(b.protected).toBe(false)
  expect(b.rescue('guard')).toBe(false)
  b.step(2)
  expect(b.hp).toBe(9)
})
it('首版进度、奖章和声音偏好往返保留，装扮随累计金萝卜解锁', () => {
  let data = JSON.stringify({
    medals: { '1-3': { gold: true, clear: true }, '2-2': { gold: false, clear: true } },
    sfx: false,
    music: false,
    trial: false,
  })
  const port = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v
    },
  }
  const s = read(port)
  expect(s.outfit).toBe('scarf')
  expect(s.music || s.sfx).toBe(false)
  expect(unlocked(s, '2-1', '1-4')).toBe(true)
  expect(goldCount(s)).toBe(1)
  s.trial = true
  s.outfit = 'crown'
  expect(wearing(s)).toBe('crown')
  s.trial = false
  expect(wearing(s)).toBe('scarf')
  for (const l of levels) {
    complete(s, l.id, { gold: true, clear: false })
    for (const [kind, n] of [
      ['straw', 3],
      ['wool', 6],
      ['captain', 10],
      ['crown', 15],
    ] as const)
      expect(canWear(s, kind)).toBe(goldCount(s) >= n)
  }
  expect(s.medals['2-2']).toEqual({ gold: true, clear: true })
  expect(goldCount(s)).toBe(16)
  write(port, s)
  expect(read(port)).toEqual(s)
  expect(wearing(read(port))).toBe('crown')
})

it('新存档按新增关卡顺序解锁，试玩关闭后保留奖章', () => {
  const s = read({ getItem: () => null, setItem: () => {} })
  complete(s, '1-3', { gold: true, clear: true })
  expect(unlocked(s, '2-1', '1-4')).toBe(false)
  s.trial = true
  expect(unlocked(s, '2-1', '1-4')).toBe(true)
  s.trial = false
  complete(s, '1-4', { gold: false, clear: false })
  expect(unlocked(s, '2-1', '1-4')).toBe(true)
})
it('每主题四关，塔池覆盖所有炮塔，不能从菜单以外建造', () => {
  expect(levels).toHaveLength(16)
  expect(new Set(levels.flatMap((l) => l.availableTowers))).toEqual(new Set(towerKinds))
  for (const theme of ['garden', 'frost', 'bay', 'cosmos']) {
    const group = levels.filter((l) => l.theme === theme)
    expect(group).toHaveLength(4)
    for (const l of group) {
      const b = new Battle(l)
      for (let i = 0; i < gridWidth * gridHeight; i++) {
        const x = i % gridWidth,
          y = Math.floor(i / gridWidth)
        if (!b.free(x, y)) continue
        for (const k of towerKinds.filter((k) => !l.availableTowers.includes(k)))
          expect(b.build(x, y, k)).toBe(false)
        expect(b.coins).toBe(l.coins)
        break
      }
    }
  }
})

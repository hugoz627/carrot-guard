import type {
  Enemy,
  GameEvent,
  Level,
  Medal,
  Point,
  Prop,
  Species,
  Tile,
  Tower,
  TowerKind,
} from '../types'
import { enemies, towers } from '../data/units'
import { center, contains, dist, expand, gridHeight, gridWidth, key, position } from './path'

export const tick = 1 / 60
const decay = (n: number) => (n <= tick + 1e-8 ? 0 : n - tick)
// 关号和坐标作为种子，开箱顺序、帧率及重试次数不改变奖品。
export function mystery(id: string, p: Point) {
  let seed = key(p.x, p.y)
  for (const char of id) seed = (Math.imul(seed, 1664525) + 1013904223 + char.charCodeAt(0)) >>> 0
  return (['tower', 'rain', 'freeze'] as const)[(seed >>> 16) % 3]
}
type Victim = Enemy | Prop
export const refund = (t: Tower) =>
  Math.floor(towers[t.kind].cost.slice(0, t.level).reduce((a, b) => a + b) * 0.8)
// 对多格道具测量到最近一个格心的距离，避免近处大树够不到。
function closest(origin: Point, p: Victim): Point {
  if ('species' in p) return { x: p.x, y: p.y }
  return {
    x: Math.min(p.x + p.w - 1, Math.max(origin.x, p.x)),
    y: Math.min(p.y + p.h - 1, Math.max(origin.y, p.y)),
  }
}

export class Battle {
  paths: Point[][]
  road = new Set<number>()
  towers: Tower[] = []
  enemies: Enemy[] = []
  props: Prop[]
  tiles = new Map<number, Tile>()
  freezeLeft = 0
  protected = false
  cooldowns = { freeze: 0, guard: 0 }
  coins: number
  hp = 10
  wave = 0
  paused = false
  status: 'playing' | 'win' | 'lose' = 'playing'
  focus: number | null = null
  countdown = 12
  time = 0
  private spawnIndex = 0
  private spawnIn = 0
  private nextId = 1
  private elapsed = 0
  constructor(
    public readonly level: Level,
    private emit: (e: GameEvent) => void = () => {},
  ) {
    this.coins = level.coins
    this.paths = level.routes.map((r) => expand(r, level.portals))
    for (const type of ['hill', 'ice', 'shoal'] as const)
      for (const [x, y] of level.tiles?.[type] ?? []) this.tiles.set(key(x, y), type)
    for (const path of this.paths) for (const p of path) this.road.add(key(p.x, p.y))
    this.props = level.props.map((p) => {
      const hp = 100 * p.w * p.h + (['chest', 'mystery', 'meteor', 'wreck'].includes(p.kind) ? 50 : 0)
      return { ...p, id: this.nextId++, hp, maxHp: hp, flash: 0 }
    })
  }
  get end() {
    return this.paths[0][this.paths[0].length - 1]
  }
  get result(): Medal | null {
    return this.status === 'win' ? { gold: this.hp === 10, clear: !this.props.length } : null
  }
  propAt(x: number, y: number) {
    return this.props.find((p) => contains(p, x, y))
  }
  towerAt(x: number, y: number) {
    return this.towers.find((t) => t.x === x && t.y === y)
  }
  free(x: number, y: number) {
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      x < gridWidth &&
      y >= 0 &&
      y < gridHeight &&
      !this.road.has(key(x, y)) &&
      !this.propAt(x, y) &&
      !this.towerAt(x, y)
    )
  }
  private addTower(x: number, y: number, kind: TowerKind, hidden = false) {
    const t = {
      x,
      y,
      kind,
      level: hidden && this.level.id === '2-2' ? 2 : 1,
      cooldown: 0,
      angle: -Math.PI / 2,
      stun: 0,
      chill: 0,
    }
    this.towers.push(t)
    this.emit({
      x,
      y,
      cue: hidden ? 'discover' : 'build',
      text: hidden ? '发现' + towers[kind].name : undefined,
    })
  }
  build(x: number, y: number, kind: TowerKind) {
    if (!this.level.availableTowers.includes(kind)) return false
    const cost = towers[kind].cost[0]
    if (this.status !== 'playing' || !this.free(x, y) || this.coins < cost) return false
    this.coins -= cost
    this.addTower(x, y, kind)
    return true
  }
  upgrade(t: Tower) {
    const cost = towers[t.kind].cost[t.level]
    if (this.status !== 'playing' || !this.towers.includes(t) || cost === undefined || this.coins < cost)
      return false
    this.coins -= cost
    t.level++
    this.emit({ x: t.x, y: t.y, cue: 'upgrade', text: '升级！' })
    return true
  }
  sell(t: Tower) {
    if (this.status !== 'playing' || !this.towers.includes(t)) return false
    this.towers.splice(this.towers.indexOf(t), 1)
    this.coins += refund(t)
    this.emit({ x: t.x, y: t.y, cue: 'sell', text: '+' + refund(t) })
    return true
  }
  lock(id: number | null) {
    if (
      this.status === 'playing' &&
      (id === null || this.props.some((p) => p.id === id) || this.enemies.some((m) => m.id === id))
    )
      this.focus = this.focus === id ? null : id
  }
  high(p: Point) {
    return this.tiles.get(key(p.x, p.y)) === 'hill'
  }
  range(p: Point, kind: TowerKind, level = 1) {
    return towers[kind].range[level - 1] * (this.high(p) ? 1.15 : 1)
  }
  wake(t: Tower) {
    if (this.status !== 'playing' || !this.towers.includes(t) || !t.stun) return false
    t.stun = 0
    this.emit({ x: t.x, y: t.y, cue: 'pop', text: '醒啦！' })
    return true
  }
  rescue(skill: 'freeze' | 'guard') {
    if (this.status !== 'playing' || this.paused || this.cooldowns[skill] > 0) return false
    if (skill === 'freeze') {
      if (this.freezeLeft > 0 || !this.enemies.length) return false
      this.freezeAll()
      this.cooldowns.freeze = 45
    } else {
      if (this.protected) return false
      this.protected = true
      this.cooldowns.guard = 60
      this.emit({ ...this.end, cue: 'pop' })
    }
    return true
  }
  private freezeAll() {
    this.freezeLeft = 3.5
    for (const v of this.enemies) this.reveal(v)
    this.emit({ ...this.end, cue: 'ice' })
  }
  private reveal(v: Enemy) {
    if (v.species !== 'ghost') return
    v.hidden = false
    v.reveal = 2.4
  }
  startWave() {
    if (
      this.status !== 'playing' ||
      this.paused ||
      this.countdown < 0 ||
      this.wave === this.level.waves.length
    )
      return false
    this.countdown = -1
    this.wave++
    this.spawnIn = 0
    this.spawnIndex = 0
    return true
  }
  // 调用者传入秒数。暂停不累积时间，逻辑始终以相同步长推进。
  step(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0 || this.paused) return
    this.elapsed += dt
    while (this.elapsed + 1e-10 >= tick && this.status === 'playing') {
      this.elapsed -= tick
      this.advance()
    }
  }
  private spawn(species: Species, route: number, distance: number, power: number, summoned = false) {
    const stats = enemies[species],
      hp = Math.round(stats.hp * power)
    const m = {
      ...position(this.paths[route], distance),
      species,
      route,
      distance,
      speed: stats.speed,
      hp,
      maxHp: hp,
      slow: 0,
      drag: 0,
      shield: species === 'shield' ? Math.ceil(hp * 0.8) : 0,
      ability: species === 'boss' ? 4 : species === 'ghost' ? 2 : 2.5,
      hidden: false,
      reveal: 0,
      poison: 0,
      venom: 0,
      poisonTick: 0,
      summoned,
      freeze: 0,
      id: this.nextId++,
      flash: 0,
    }
    this.enemies.push(m)
    if (species === 'boss') this.emit({ cue: 'boss', x: m.x, y: m.y })
  }
  private advance() {
    this.time += tick
    for (const k of ['freeze', 'guard'] as const) this.cooldowns[k] = decay(this.cooldowns[k])
    if (this.countdown >= 0) {
      this.countdown = Math.max(0, this.countdown - tick)
      if (this.countdown < 1e-8) this.startWave()
    }
    const wave = this.level.waves[this.wave - 1]
    if (wave && this.spawnIndex < wave.group.length && (this.spawnIn -= tick) <= 0) {
      this.spawn(wave.group[this.spawnIndex], this.spawnIndex % this.paths.length, 0, wave.power)
      this.spawnIndex++
      this.spawnIn += wave.gap
    }
    for (const p of this.props) p.flash = Math.max(0, p.flash - tick)
    for (const m of [...this.enemies]) {
      m.flash = decay(m.flash)
      if (m.poison > 0) {
        m.poison = decay(m.poison)
        m.poisonTick = decay(m.poisonTick)
        if (!m.poisonTick) {
          this.damage(m, m.venom, 'poison')
          m.poisonTick = 0.5
          if (m.hp <= 0) continue
        }
      }
      const path = this.paths[m.route]
      const tile = this.tiles.get(key(Math.round(m.x), Math.round(m.y)))
      const velocity =
        (tile === 'ice' ? 1.3 : tile === 'shoal' ? 0.75 : 1) * (m.slow ? 0.53 : m.drag ? 0.82 : 1)
      if (!this.freezeLeft && !m.freeze) {
        m.distance += m.speed * tick * velocity
        // 非相邻路径点是星门，保留本步剩余位移，绝不穿越中间地块。
        const i = Math.floor(m.distance)
        if (path[i + 1] && dist(path[i], path[i + 1]) > 1) {
          m.distance++
          this.emit({ ...path[i], cue: 'warp' })
          this.emit({ ...path[i + 1], cue: 'warp' })
        }
        Object.assign(m, position(path, m.distance))
        this.ability(m)
      } else this.reveal(m)
      m.slow = decay(m.slow)
      m.drag = decay(m.drag)
      m.freeze = decay(m.freeze)
      if (m.distance >= path.length - 1) {
        m.hp = 0
        if (m.species === 'treasure') continue
        if (this.protected) {
          this.protected = false
          this.emit({ ...this.end, cue: 'burst', text: '挡住啦！' })
          continue
        }
        this.hp = Math.max(0, this.hp - (m.species === 'boss' ? 10 : m.species === 'elite' ? 2 : 1))
        this.emit({ ...this.end, cue: 'bite', text: '痛！' })
        if (this.hp === 0) {
          this.status = 'lose'
          this.emit({ ...this.end, cue: 'lose' })
          return
        }
      }
    }
    this.freezeLeft = decay(this.freezeLeft)
    this.enemies = this.enemies.filter((m) => m.hp > 0)
    for (const t of this.towers) {
      if (!t.stun && (t.cooldown -= tick * (t.chill ? 0.65 : 1)) <= 1e-8) this.shoot(t)
      t.stun = decay(t.stun)
      t.chill = decay(t.chill)
    }
    this.props = this.props.filter((p) => p.hp > 0)
    this.enemies = this.enemies.filter((m) => m.hp > 0)
    if (this.focus !== null && ![...this.props, ...this.enemies].some((p) => p.id === this.focus))
      this.focus = null
    if (
      wave &&
      this.spawnIndex === wave.group.length &&
      this.enemies.length === 0 &&
      this.countdown < 0
    ) {
      if (this.wave === this.level.waves.length) {
        this.status = 'win'
        this.emit({ ...this.end, cue: 'win' })
      } else this.countdown = 5
    }
  }
  private ability(m: Enemy) {
    if (m.species === 'ghost') {
      m.reveal = decay(m.reveal)
      m.ability = decay(m.ability)
      if (!m.ability) m.ability = 5
      if (dist(m, this.end) <= 2.25) this.reveal(m)
      m.hidden = m.ability <= 2 && !m.reveal
      return
    }
    if (m.species !== 'healer' && m.species !== 'boss') return
    m.ability = decay(m.ability)
    const { x, y } = m
    if (m.species === 'boss' && Math.abs(m.ability - 1.4) < 1e-8) this.emit({ x, y, cue: 'warning' })
    if (m.ability) return
    if (m.species === 'healer') {
      m.ability = 2.5
      for (const a of this.enemies) {
        if (a === m || a.hp <= 0 || a.hp === a.maxHp || dist(m, a) > 2.4) continue
        a.hp = Math.min(a.maxHp, a.hp + Math.ceil(Math.min(m.maxHp, a.maxHp) * 0.22))
        this.emit({ x: a.x, y: a.y, cue: 'heal', source: { x, y }, text: '+' })
      }
      return
    }
    const theme = this.level.theme
    m.ability = 7
    this.emit({ x, y, cue: 'cast', radius: 2.8 })
    if (theme === 'garden' || theme === 'frost') {
      const near = this.towers.filter((t) => dist(t, m) <= 2.8).sort((a, b) => dist(a, m) - dist(b, m))
      if (theme === 'garden') {
        if (near[0]) near[0].stun = 2.2
      } else for (const t of near.slice(0, 2)) t.chill = 3.5
    } else {
      const night = theme === 'cosmos'
      if (night) m.shield = Math.ceil(m.maxHp * 0.09)
      const count = night || m.hp > m.maxHp / 2 ? 2 : 3
      for (let j = 0; j < count; j++)
        this.spawn(
          night ? 'ghost' : 'starfish',
          m.route,
          Math.max(0, m.distance - j * 0.6),
          (m.maxHp / enemies.boss.hp) * (night ? 0.55 : 1),
          true,
        )
    }
  }
  private shoot(t: Tower) {
    const stats = towers[t.kind],
      i = t.level - 1,
      range = this.range(t, t.kind, t.level),
      power = stats.power[i] * (this.high(t) ? 1.1 : 1)
    const candidates: Victim[] = [...this.enemies, ...this.props].filter((v) => v.hp > 0)
    // 优先锁定目标，随后选择最接近出口的怪物，最后自动拆道具。
    let target: Victim | undefined,
      best = Infinity
    for (const v of candidates) {
      const d = dist(t, closest(t, v))
      if (d > range) continue
      if (
        'species' in v &&
        v.hidden &&
        !['sunflower', 'snowflake', 'poison', 'magnet', 'slime'].includes(t.kind)
      )
        continue
      const score =
        this.focus === v.id ? -1 : 'species' in v ? this.paths[v.route].length - v.distance : 100 + d
      if (score < best) {
        best = score
        target = v
      }
    }
    if (!target) {
      t.cooldown = 0.08
      return
    }
    t.cooldown = stats.delay[i]
    const aim = closest(t, target),
      angle = Math.atan2(aim.y - t.y, aim.x - t.x)
    t.angle = angle
    const radial = t.kind === 'snowflake' || t.kind === 'sunflower'
    const radius = radial
      ? range
      : t.kind === 'poison'
        ? 1.15 + i * 0.15
        : t.kind === 'star'
          ? 1.24 + i * 0.15
          : 0
    const piercing = t.kind === 'fan' || t.kind === 'rocket'
    const reach = t.kind === 'fan' ? range + 3 : dist(t, aim)
    const end = piercing ? { x: t.x + Math.cos(angle) * reach, y: t.y + Math.sin(angle) * reach } : aim
    this.emit({
      ...(radial ? { x: t.x, y: t.y } : end),
      source: { x: t.x, y: t.y },
      cue: t.kind === 'snowflake' ? 'ice' : t.kind === 'rocket' || t.kind === 'star' ? 'boom' : 'shoot',
      tower: t.kind,
      radius,
    })
    if (t.kind === 'lightning' || t.kind === 'anchor') {
      this.damage(target, power, t.kind)
      this.bounce(t, target, candidates, power)
      return
    }
    for (const v of candidates) {
      if (v !== target) {
        if (piercing) {
          const p = center(v),
            dx = p.x - t.x,
            dy = p.y - t.y,
            along = dx * Math.cos(angle) + dy * Math.sin(angle)
          const width =
            'w' in v ? 0.45 * (v.w * Math.abs(Math.sin(angle)) + v.h * Math.abs(Math.cos(angle))) : 0.42
          if (
            along < 0.25 ||
            along > reach + 0.01 ||
            Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle)) > width
          )
            continue
        } else if (!radius || dist(radial ? t : aim, closest(radial ? t : aim, v)) > radius) continue
      }
      if ('species' in v) {
        if (t.kind === 'poison') {
          if (!v.poison) v.poisonTick = 0.5
          v.poison = 3
          v.venom = Math.max(v.venom, power * 0.32)
        }
        if (t.kind === 'magnet') v.drag = 1.1
        if (t.kind === 'slime') v.slow = 2 + i * 0.4
        if (t.kind === 'snowflake') {
          v.slow = Math.max(v.slow, 1.3)
          if (i === 2) v.freeze = 0.24
        }
      }
      if (t.kind === 'magnet') this.drain(t, v, 1)
      this.damage(v, t.kind === 'rocket' && v !== target ? Math.round(power * 0.38) : power, t.kind)
    }
  }
  private bounce(t: Tower, target: Victim, candidates: Victim[], power: number) {
    const chain = t.kind === 'lightning'
    let from = center(target)
    const remaining = candidates.filter((v) => v !== target)
    const byDistance = (a: Victim, b: Victim) =>
      dist(from, closest(from, a)) - dist(from, closest(from, b))
    const props = remaining
      .filter((v) => 'kind' in v && dist(from, closest(from, v)) <= 3)
      .sort(byDistance)
    for (let i = 0; i < t.level + Number(chain); i++) {
      const next =
        !chain && props.length
          ? props[i]
          : remaining
              .filter((v) => 'species' in v && dist(from, v) <= (chain ? 2.25 : 3))
              .sort(byDistance)[0]
      if (!next) break
      remaining.splice(remaining.indexOf(next), 1)
      const { x, y } = center(next)
      this.emit({ x, y, cue: 'shoot', tower: t.kind, source: { x: from.x, y: from.y } })
      this.damage(next, power * (chain ? 0.82 : 0.64), t.kind)
      if (chain) from = { x, y }
    }
  }
  private drain(t: Tower, v: Victim, n: number) {
    this.coins += n
    const { x, y } = center(v)
    this.emit({ x: t.x, y: t.y, cue: 'drain', tower: 'magnet', source: { x, y }, text: '+' + n })
  }
  private damage(v: Victim, power: number, kind: TowerKind) {
    const mob = 'species' in v
    let armor = 0
    if (mob) {
      this.reveal(v)
      if (v.shield > 0) {
        const factor = kind === 'lightning' ? 2 : 1
        const absorbed = Math.min(v.shield, power * factor)
        v.shield -= absorbed
        power -= absorbed / factor
        if (v.shield === 0) this.emit({ x: v.x, y: v.y, cue: 'burst', radius: 0.72 })
        if (power <= 0) return
      }
      armor = v.poison || kind === 'poison' ? 0 : enemies[v.species].armor
    }
    v.hp -= Math.max(1, power - armor)
    v.flash = 0.105
    if (v.hp > 0) return
    const reward = mob ? enemies[v.species].coins : 24 + v.w * v.h * 12
    this.coins += reward
    const { x, y } = center(v)
    for (const t of this.towers)
      if (t.kind === 'magnet' && !t.stun && dist(t, closest(t, v)) <= this.range(t, t.kind, t.level))
        this.drain(t, v, 2 + t.level)
    if (mob && v.species === 'treasure') this.emit({ x, y, cue: 'rain', text: '+' + reward })
    else if (!mob && v.kind === 'mystery') {
      const prize = mystery(this.level.id, v)
      if (prize === 'tower') this.addTower(x, y, 'lightning', true)
      else if (prize === 'freeze') this.freezeAll()
      else {
        this.coins += 150
        this.emit({ x, y, cue: 'rain', text: '+' + (150 + reward) })
      }
    } else this.emit({ x, y, cue: mob ? 'kill' : 'break', text: '+' + reward })
    if (mob && v.species === 'split') {
      for (const gap of [0, 0.38])
        this.spawn('tiny', v.route, Math.max(0, v.distance - gap), v.maxHp / enemies.split.hp)
    }
    if (!mob && v.hiddenTower) this.addTower(v.x, v.y, v.hiddenTower, true)
  }
}

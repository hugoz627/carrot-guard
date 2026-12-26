import type { Enemy, GameEvent, Level, Medal, Point, Prop, Species, Tower, TowerKind } from '../types'
import { enemies, towers } from '../data/units'
import { center, contains, dist, expand, gridHeight, gridWidth, key, position } from './path'

export const tick = 1 / 60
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
    this.paths = level.routes.map(expand)
    this.paths.flat().forEach((p) => this.road.add(key(p.x, p.y)))
    this.props = level.props.map((p) => {
      const hp = 100 * p.w * p.h + (p.kind === 'chest' ? 50 : 0)
      return { ...p, id: this.nextId++, hp, maxHp: hp, flash: 0 }
    })
  }
  get end() {
    return this.paths[0].at(-1)!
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
  private spawn(species: Species, route: number, distance: number, power: number) {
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
      freeze: 0,
      id: this.nextId++,
      flash: 0,
    }
    this.enemies.push(m)
    if (species === 'boss') this.emit({ cue: 'boss', x: m.x, y: m.y })
  }
  private advance() {
    this.time += tick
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
    for (const m of this.enemies) {
      m.flash = Math.max(0, m.flash - tick)
      m.distance += m.speed * tick * (m.freeze > 0 ? 0 : m.slow > 0 ? 0.53 : 1)
      m.slow = Math.max(0, m.slow - tick)
      m.freeze = Math.max(0, m.freeze - tick)
      const path = this.paths[m.route]
      Object.assign(m, position(path, m.distance))
      if (m.distance >= path.length - 1) {
        m.hp = 0
        this.hp = Math.max(0, this.hp - (m.species === 'boss' ? 10 : m.species === 'elite' ? 2 : 1))
        this.emit({ ...this.end, cue: 'bite', text: '痛！' })
        if (this.hp === 0) {
          this.status = 'lose'
          this.emit({ ...this.end, cue: 'lose' })
          return
        }
      }
    }
    this.enemies = this.enemies.filter((m) => m.hp > 0)
    for (const t of this.towers) if ((t.cooldown -= tick) <= 1e-8) this.shoot(t)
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
  private shoot(t: Tower) {
    const stats = towers[t.kind],
      i = t.level - 1,
      range = stats.range[i],
      power = stats.power[i]
    const candidates: Victim[] = [...this.enemies, ...this.props].filter((v) => v.hp > 0)
    // 优先锁定目标，随后选择最接近出口的怪物，最后自动拆道具。
    let target: Victim | undefined,
      best = Infinity
    for (const v of candidates) {
      const d = dist(t, closest(t, v))
      if (d > range) continue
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
    const radius = radial ? range : t.kind === 'star' ? 1.24 + i * 0.15 : 0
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
        if (t.kind === 'slime') v.slow = 2 + i * 0.4
        if (t.kind === 'snowflake') {
          v.slow = Math.max(v.slow, 1.3)
          if (i === 2) v.freeze = 0.24
        }
      }
      this.damage(v, t.kind === 'rocket' && v !== target ? Math.round(power * 0.38) : power)
    }
  }
  private damage(v: Victim, power: number) {
    const mob = 'species' in v
    v.hp -= Math.max(1, power - (mob ? enemies[v.species].armor : 0))
    v.flash = 0.105
    if (v.hp > 0) return
    const reward = mob ? enemies[v.species].coins : 24 + v.w * v.h * 12
    this.coins += reward
    const { x, y } = center(v)
    this.emit({ x, y, cue: mob ? 'kill' : 'break', text: '+' + reward })
    if (mob && v.species === 'split') {
      for (const gap of [0, 0.38])
        this.spawn('tiny', v.route, Math.max(0, v.distance - gap), v.maxHp / enemies.split.hp)
    }
    if (!mob && v.hiddenTower) this.addTower(v.x, v.y, v.hiddenTower, true)
  }
}

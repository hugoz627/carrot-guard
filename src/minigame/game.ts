import { Sound } from '../game/audio/sound'
import { levels, themes } from '../game/data/levels'
import { Battle } from '../game/engine/battle'
import { tapCell } from '../game/engine/controls'
import {
  canWear,
  complete,
  read,
  wearing,
  write,
  type Save,
  type StoragePort,
} from '../game/engine/save'
import { Field, terrain } from '../game/render/field'
import { ink, Pen } from '../game/render/ink'
import type { Outfit, Point, Theme, TowerKind } from '../game/types'
import { boardTop, hud, result, wheel } from './combat'
import { animate, dialog, dialogBox, menu, pages, type Dialog, type Menu } from './menus'
import {
  layout,
  local,
  storage,
  windowMetrics,
  type Layout,
  type Surface,
  type Touch,
  type WeChat,
} from './platform'
import { contains, UI, type Hit } from './ui'

function resize(canvas: Surface, view: Layout) {
  canvas.width = Math.round(view.w * view.ratio)
  canvas.height = Math.round(view.h * view.ratio)
  const p = new Pen(canvas.getContext('2d'))
  p.c.scale(canvas.width / view.w, canvas.height / view.h)
  return p
}
const backgrounds = {
  garden: ['#72b84d', '#306348'],
  frost: ['#9cdbef', '#3a7da2'],
  bay: ['#50d9dd', '#288eb6'],
  cosmos: ['#674997', '#262455'],
}

export class Game {
  readonly save: Save
  readonly sound: Sound
  readonly canvas: Surface
  private readonly cache: Surface
  private readonly port: StoragePort
  view!: Layout
  private pen!: Pen
  private staticHits: Hit[] = []
  hits: Hit[] = []
  screen: Menu | 'battle' = 'home'
  theme: Theme = 'garden'
  modal?: Dialog
  page = 0
  battle?: Battle
  field = new Field()
  selected: Point | null = null
  speed = 1
  private hint = ''
  private hintTime = 0
  private elapsed = 0
  private last?: number
  private hidden = false
  private interrupted = false
  private finger?: { id: number; point: Point; target?: Hit; moved: boolean }
  constructor(private wx: WeChat) {
    // 微信首次创建的是上屏画布，其后复用一张离屏画布缓存风景或战盘。
    this.canvas = wx.createCanvas()
    this.cache = wx.createCanvas()
    this.port = storage(wx)
    this.save = read(this.port)
    this.sound = new Sound(this.save, () => wx.createWebAudioContext?.())
    this.refresh()
    this.listen()
  }
  private listen() {
    const wx = this.wx
    wx.onWindowResize(() => this.refresh())
    wx.onHide(() => {
      this.hidden = true
      this.finger = undefined
      if (this.battle?.status === 'playing') this.battle.paused = true
      this.sound.mute(true)
    })
    wx.onShow(() => {
      this.hidden = false
      this.last = undefined
      this.sound.mute(this.interrupted)
      this.refresh()
    })
    wx.onAudioInterruptionBegin?.(() => {
      this.interrupted = true
      this.sound.mute(true)
    })
    wx.onAudioInterruptionEnd?.(() => {
      this.interrupted = false
      this.sound.mute(this.hidden)
    })
    wx.onTouchStart((e) => {
      this.finger = undefined
      if (this.hidden || e.touches.length !== 1) return
      this.sound.unlock()
      const t = e.touches[0],
        point = local(this.view, t)
      this.finger = {
        id: t.identifier,
        point,
        target: this.hits.find((h) => contains(h, point)),
        moved: false,
      }
    })
    wx.onTouchMove((e) => {
      const f = this.finger
      if (!f) return
      const touch = e.touches.find((t) => t.identifier === f.id)
      if (!touch) return
      const pos = local(this.view, touch)
      if (Math.hypot(pos.x - f.point.x, pos.y - f.point.y) > 30) f.moved = true
    })
    wx.onTouchCancel?.(() => (this.finger = undefined))
    wx.onTouchEnd((e) => {
      const f = this.finger
      if (!f) return
      const touch = e.changedTouches.find((t) => t.identifier === f.id)
      if (touch) this.release(touch)
    })
  }
  private release(touch: Touch) {
    const f = this.finger!
    this.finger = undefined
    const pos = local(this.view, touch),
      dx = pos.x - f.point.x,
      dy = pos.y - f.point.y
    if (this.modal && this.modal !== 'dress' && Math.abs(dx) > 100 && Math.abs(dx) > Math.abs(dy)) {
      this.turn(dx < 0 ? 1 : -1)
    } else if (!f.moved && Math.hypot(dx, dy) <= 30) {
      const hit = this.hits.find((h) => contains(h, pos))
      if (hit || f.target) {
        if (hit && !hit.disabled && !f.target?.disabled && hit.id === f.target?.id) this.action(hit.id)
      } else if (this.modal) {
        if (!contains(dialogBox(this.modal), pos)) this.modal = undefined
      } else if (
        this.battle?.status === 'playing' &&
        pos.x >= 0 &&
        pos.x < 1200 &&
        pos.y >= boardTop &&
        pos.y < 800
      ) {
        const tap = tapCell(
          this.battle,
          { x: pos.x / 100 - 0.5, y: (pos.y - boardTop) / 100 - 0.5 },
          this.selected,
        )
        this.selected = tap.selected
        if (tap.bounce) this.field.bounce = 0.49
        if (tap.pop) this.sound.cue('pop')
        this.message(tap.hint ?? '')
      }
    }
    this.draw(0)
  }
  private turn(delta: number) {
    if (!this.modal || this.modal === 'dress') return
    this.page = Math.max(0, Math.min(pages(this.modal).length - 1, this.page + delta))
  }
  private message(text: string) {
    this.hint = text
    this.hintTime = text ? 2.5 : 0
  }
  private change(screen: Menu) {
    this.modal = undefined
    this.screen = screen
    this.battle = undefined
    this.selected = null
    this.refresh()
  }
  private start(i: number) {
    this.screen = 'battle'
    this.theme = levels[i].theme
    this.speed = 1
    this.selected = null
    this.field = new Field(wearing(this.save))
    this.battle = new Battle(levels[i], (e) => {
      this.field.event(e)
      this.sound.cue(e.cue)
    })
    this.message('')
    this.last = undefined
    this.refresh()
  }
  private action(id: string) {
    const b = this.battle
    if (!/^(build-|sell|upgrade)/.test(id)) this.sound.cue('pop')
    if (id === 'levels' || id === 'back') this.change(id === 'levels' || b ? 'selection' : 'home')
    else if (id === 'music' || id === 'sfx' || id === 'trial') {
      this.save[id] = !this.save[id]
      write(this.port, this.save)
      this.refresh()
    } else if (Object.prototype.hasOwnProperty.call(themes, id)) {
      this.theme = id as Theme
      this.refresh()
    } else if (id === 'close') this.modal = undefined
    else if (
      id === 'guide' ||
      id === 'dress' ||
      id === 'towers' ||
      id === 'enemies' ||
      id === 'terrain'
    ) {
      this.modal = id === 'guide' ? 'towers' : id
      this.page = 0
    } else if (id === 'next' || id === 'prev') this.turn(id === 'next' ? 1 : -1)
    else if (id.startsWith('wear-')) {
      const outfit = id.slice(5) as Outfit
      if (canWear(this.save, outfit)) {
        this.save.outfit = outfit
        write(this.port, this.save)
        this.modal = undefined
        this.refresh()
      }
    } else if (id.startsWith('level-')) this.start(Number(id.slice(6)))
    else if (b) {
      if (id === 'restart') this.start(levels.indexOf(b.level))
      else if (id === 'speed') this.speed = 3 - this.speed
      else if (id === 'pause') {
        b.paused = !b.paused
        this.message('')
      } else if (id === 'start') b.startWave()
      else if (id === 'guard' || id === 'freeze') {
        if (b.rescue(id)) {
          this.selected = null
          this.message(id === 'guard' ? '萝卜护盾 · 抵挡下一次啃咬' : '全场冰冻 · 幽灵已显形')
        }
      } else if (this.selected) {
        const { x, y } = this.selected,
          t = b.towerAt(x, y)
        if (id.startsWith('build-')) {
          b.build(x, y, id.slice(6) as TowerKind)
          if (b.level.id === '1-1' && b.towers.length === 1)
            this.message('点南瓜集火，打破它就能发现隐藏塔')
        } else if (t && id === 'upgrade') b.upgrade(t)
        else if (t && id === 'sell') b.sell(t)
        this.selected = null
      }
    }
  }
  private refresh() {
    this.finger = undefined
    const b = this.battle,
      v = (this.view = layout(windowMetrics(this.wx), !!b))
    this.pen = resize(this.canvas, v)
    const p = resize(this.cache, v),
      ui = new UI(p)
    if (b) {
      p.rect(0, 0, v.w, v.h, 0, p.gradient(0, v.h, ...backgrounds[this.theme]))
      for (let row = 0; row < v.h + 40; row += 62)
        for (let x = 0; x < v.w + 45; x += 62)
          p.star(x + (row % 124) / 2, row, 10, '#ffffff24', undefined, 1, 4)
      p.group(v.x, v.y, v.scale, () => {
        p.rect(0, 0, 1200, 856, 0, ink, ink, 9)
        p.group(0, boardTop, 1, () => terrain(p, b))
      })
    } else if (this.screen !== 'battle') {
      const screen = this.screen
      p.group(v.x, v.y, v.scale, () => menu(ui, v, screen, this.save, this.theme))
    }
    this.staticHits = ui.hits
    this.draw(0)
  }
  frame(now: number) {
    if (this.hidden) return
    const dt = Math.max(0, Math.min(0.12, (now - (this.last ?? now)) / 1000))
    this.last = now
    const b = this.battle
    if (this.modal || (b && b.status !== 'playing')) return
    this.elapsed += dt
    if (b) {
      b.step(dt * this.speed)
      this.hintTime -= dt
      if (b.status !== 'playing') {
        this.selected = null
        this.finger = undefined
        if (b.result) {
          complete(this.save, b.level.id, b.result)
          write(this.port, this.save)
        }
      }
    }
    this.draw(dt)
  }
  private draw(dt: number) {
    const p = this.pen,
      v = this.view,
      b = this.battle,
      ui = new UI(p)
    p.c.drawImage(this.cache as CanvasImageSource, 0, 0, v.w, v.h)
    p.group(v.x, v.y, v.scale, () => {
      if (b) {
        const at = this.selected,
          t = at && b.towerAt(at.x, at.y)
        // 按住轮盘预览射程，松手确认，滑出取消。
        const pending = this.finger && !this.finger.moved ? this.finger.target?.id : undefined
        const range = t
          ? b.range(t, t.kind, t.level)
          : at && pending?.startsWith('build-')
            ? b.range(at, pending.slice(6) as TowerKind)
            : 0
        p.group(0, boardTop, 1, () => {
          p.c.beginPath()
          p.c.rect(0, 0, 1200, 700)
          p.c.clip()
          this.field.draw(p, b, at ? { ...at, range } : null, dt)
        })
        const hint =
          this.hintTime > 0
            ? this.hint
            : at && b.high(at)
              ? '高地 · 射程 +15% · 伤害 +10%'
              : b.paused
                ? '已暂停 · 仍可建塔、升级和集火'
                : b.freezeLeft
                  ? '全场冰冻 · 幽灵已显形'
                  : b.level.id === '1-1' && b.wave
                    ? '点怪物或道具集火 · 再点取消'
                    : b.level.hint
        hud(ui, b, this.field, this.speed, hint)
        if (at) wheel(ui, b, at)
      } else if (this.screen !== 'battle') {
        ui.hits = this.staticHits
        animate(ui, this.screen, this.save, this.theme, this.elapsed)
      }
      if (this.modal || (b && b.status !== 'playing')) {
        ui.hits = []
        p.rect(-v.x / v.scale, -v.y / v.scale, v.w / v.scale, v.h / v.scale, 0, '#271a39a8')
        if (this.modal) dialog(ui, this.save, this.modal, this.page)
        else if (b) result(ui, b, wearing(this.save))
      }
    })
    this.hits = ui.hits
  }
}

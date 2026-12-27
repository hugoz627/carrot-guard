import {
  gridWidth,
  gridHeight,
  boardWidth,
  boardHeight,
  boardTop,
  battleHeight,
} from '../src/game/engine/path'
import { expect, it, vi } from 'vitest'
import { levels } from '../src/game/data/levels'
import { towerKinds } from '../src/game/data/units'
import { Battle } from '../src/game/engine/battle'
import { outfits, read, wearing, write } from '../src/game/engine/save'
import { tower } from '../src/game/render/characters'
import { battleBackdrop, Field, terrain } from '../src/game/render/field'
import { entriesFor, portrait } from '../src/game/render/guide'
import { paths } from '../src/game/render/icons'
import { Pen } from '../src/game/render/ink'
import { hero, landscape, logo } from '../src/game/render/landscape'
import type { Outfit, Point } from '../src/game/types'
import { Game } from '../src/minigame/game'
import { positions } from '../src/minigame/combat'
import { linesFor, pages } from '../src/minigame/menus'
import { storage, type Info, type Touch, type WeChat } from '../src/minigame/platform'
import type { Hit } from '../src/minigame/ui'

// 只暴露旧版画布可用的方法，拒绝 Path2D 参数、非法坐标和未声明属性。
function context() {
  let depth = 0,
    paths = 0
  const labels: string[] = []
  const numbers = (...args: number[]) => {
    for (const value of args) if (!Number.isFinite(value)) throw Error('Non-finite coordinate')
  }
  function paint(...args: unknown[]) {
    if (args.length) throw Error('Unexpected shape argument')
    paths++
  }
  const context = Object.seal({
    lineWidth: 1,
    lineJoin: 'round',
    lineCap: 'round',
    fillStyle: '',
    strokeStyle: '',
    font: '',
    textAlign: '',
    textBaseline: '',
    globalAlpha: 1,
    beginPath() {},
    closePath() {},
    moveTo: numbers,
    lineTo: numbers,
    rect: numbers,
    arcTo: numbers,
    bezierCurveTo: numbers,
    quadraticCurveTo: numbers,
    arc(x: number, y: number, r: number, a: number, b: number) {
      numbers(x, y, r, a, b)
    },
    save() {
      depth++
    },
    restore() {
      if (--depth < 0) throw Error('Unbalanced restore')
    },
    scale: numbers,
    translate: numbers,
    rotate: numbers,
    stroke: paint,
    fill: paint,
    clip: paint,
    createLinearGradient() {
      return { addColorStop() {} }
    },
    fillText(text: string, x: number, y: number) {
      numbers(x, y)
      labels.push(text)
    },
    strokeText() {},
    drawImage() {
      labels.length = 0
    },
  })
  return {
    ctx: context as unknown as CanvasRenderingContext2D,
    labels,
    get depth() {
      return depth
    },
    get paths() {
      return paths
    },
  }
}

it('无高级路径接口时绘制所有地形、角色、主题、图标和弹道', () => {
  const c = context(),
    p = new Pen(c.ctx)
  expect(typeof Path2D).toBe('undefined')
  expect(c.ctx.roundRect).toBeUndefined()
  expect(c.ctx.ellipse).toBeUndefined()
  for (const d of Object.values(paths)) p.line(d)
  logo(p, 0, 0, 1)
  for (const kind of Object.keys(outfits) as Outfit[]) hero(p, false, 1, kind)
  for (const level of levels) {
    const b = new Battle(level)
    landscape(p, 1200, 800, 50, 50, level.theme)
    battleBackdrop(p, level.theme, -100, -120, 1710, 820)
    terrain(p, b)
    const field = new Field()
    for (const kind of towerKinds) {
      for (let i = 1; i <= 3; i++) tower(p, kind, i)
      field.event({ cue: 'shoot', tower: kind, x: 3, y: 3, source: { x: 7, y: 4 }, radius: 1 })
    }
    field.event({ cue: 'rain', text: '+120', x: 2, y: 1 })
    field.draw(p, b, { x: 2, y: 2, range: 2.5 }, 0.1)
  }
  for (const tab of ['towers', 'enemies', 'terrain'] as const) {
    for (const item of entriesFor(tab)) portrait(p, item.kind)
  }
  expect(c.depth).toBe(0)
  expect(c.paths).toBeGreaterThan(10000)
})
it('微信画布只接受半径序列时，圆角矩形仍可绘制', () => {
  const { ctx } = context()
  const roundRect = vi.fn((_x, _y, _width, _height, radii) => {
    if (!Array.isArray(radii)) throw new TypeError('Expected a sequence of radii')
  })
  const pen = new Pen(Object.assign(Object.create(ctx), { roundRect }))
  pen.rect(1, 2, 50, 20, 7, '#fff')
  expect(roundRect).toHaveBeenCalledWith(1, 2, 50, 20, [7])
})
it('相对指令、隐式重复、闭合回到起点、指数和曲线控制点反射', () => {
  const { ctx } = context(),
    p = new Pen(ctx)
  const lines = vi.spyOn(ctx, 'lineTo'),
    quad = vi.spyOn(ctx, 'quadraticCurveTo'),
    curve = vi.spyOn(ctx, 'bezierCurveTo')
  p.line('m1 2 3 4 h-3v2 z l1e-3-.4 M0 0 Q2 4 6 8 t4 2 C1 2 3 4 5 6 s3 4 5 6')
  expect(lines.mock.calls).toEqual([
    [4, 6],
    [1, 6],
    [1, 8],
    [1.001, 1.6],
  ])
  expect(quad).toHaveBeenLastCalledWith(10, 12, 10, 10)
  expect(curve).toHaveBeenLastCalledWith(7, 8, 8, 10, 10, 12)
  expect(() => p.line('M0 0 L9')).toThrow()
})

it('存储端口往返、内容损坏、权限和容量异常', () => {
  const store = new Map<string, string>()
  const port = storage({
    getStorageSync: (k) => store.get(k),
    setStorageSync: (k, v) => store.set(k, v),
  })
  const save = read(port)
  save.trial = true
  save.outfit = 'captain'
  save.music = false
  save.medals['3-4'] = { gold: false, clear: true }
  expect(write(port, save)).toBe(true)
  expect(read(port)).toEqual(save)
  store.set('carrot-guard.v1', '{')
  expect(read(port).trial).toBe(false)
  const fail = () => {
    throw Error('Storage unavailable')
  }
  const broken = storage({ getStorageSync: fail, setStorageSync: fail })
  expect(read(broken).outfit).toBe('scarf')
  expect(write(broken, save)).toBe(false)
})

function device(
  w: number,
  h: number,
  side: number,
  top: number,
  bottom: number,
  capWidth: number,
  capHeight: number,
) {
  return {
    info: {
      windowWidth: w,
      windowHeight: h,
      pixelRatio: 4,
      safeArea: { left: side, right: w - side, top, bottom: h - bottom },
    },
    menu: { left: w - side - capWidth - 8, right: w - side - 8, top: 8, bottom: 8 + capHeight },
  }
}
const devices = [
  device(844, 390, 47, 0, 21, 88, 32),
  device(568, 320, 0, 20, 0, 94, 34),
  device(932, 430, 59, 0, 21, 103, 37),
  device(1024, 768, 0, 24, 20, 90, 36),
  device(667, 375, 0, 0, 0, 112, 42),
  device(1280, 720, 0, 0, 0, 88, 32),
  device(390, 844, 0, 47, 34, 88, 32),
  {
    info: device(844, 390, 47, 0, 21, 88, 32).info,
    menu: { left: 746, right: 834, top: 12, bottom: 44 },
  },
]
function runtime(device = devices[0], store = new Map<string, string>(), extra: Partial<WeChat> = {}) {
  type Event = { touches: Touch[]; changedTouches: Touch[] }
  const events: Record<string, (e: Event) => void> = {}
  const on = (name: string) => (handler: (e: Event) => void) => {
    events[name] = handler
  }
  const canvases: ReturnType<typeof context>[] = []
  const createCanvas = () => {
    const c = context()
    canvases.push(c)
    return { width: 0, height: 0, getContext: () => c.ctx }
  }
  let info: Info = device.info
  const wx: WeChat = {
    createCanvas,
    getWindowInfo: () => info,
    getSystemInfoSync: () => info,
    getMenuButtonBoundingClientRect: () => device.menu,
    getStorageSync: (k) => store.get(k),
    setStorageSync: (k, v) => store.set(k, v),
    onTouchStart: on('start'),
    onTouchMove: on('move'),
    onTouchEnd: on('end'),
    onTouchCancel: on('cancel'),
    onHide: on('hide'),
    onShow: on('show'),
    onWindowResize: on('resize'),
    onAudioInterruptionBegin: on('mute'),
    onAudioInterruptionEnd: on('resume'),
    ...extra,
  }
  const game = new Game(wx)
  let time = 0
  const advance = (count = 1) => {
    for (let i = 0; i < count; i++) game.frame((time += 120))
  }
  function emit(name: string, point: Point = { x: 0, y: 0 }) {
    const v = game.view,
      touch = { identifier: 7, clientX: v.x + point.x * v.scale, clientY: v.y + point.y * v.scale }
    events[name]({ touches: name === 'end' ? [] : [touch], changedTouches: [touch] })
  }
  function tap(start: Point, end = start) {
    emit('start', start)
    emit('move', end)
    emit('end', end)
  }
  function hit(id: string) {
    const h = game.hits.find((h) => h.id === id)
    if (!h) throw Error('Missing button ' + id)
    return h
  }
  const press = (...ids: string[]) => ids.forEach((id) => tap(hit(id)))
  const cell = (x: number, y: number) => tap({ x: 50 + x * 100, y: boardTop + 50 + y * 100 })
  return {
    game,
    canvases,
    store,
    advance,
    press,
    tap,
    emit,
    hit,
    cell,
    resize: (v: Info) => {
      info = v
      emit('resize')
    },
  }
}

function disjoint(hits: Hit[]) {
  for (const [i, a] of hits.entries())
    for (const b of hits.slice(i + 1)) {
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2)
        throw Error('Overlapping buttons ' + a.id + ' ' + b.id)
    }
}
it('战斗舞台由 16×7 格、顶部操作区和底部提示条组成', () => {
  expect([gridWidth, gridHeight]).toEqual([16, 7])
  expect([boardWidth, boardHeight, boardTop, battleHeight]).toEqual([1600, 700, 86, 824])
})
it.each(devices)('窗口 $info.windowWidth 的顶栏、首行、四角格和边界触摸', (device) => {
  const { game, press, cell, tap } = runtime(device)
  press('levels', 'level-0', 'pause')
  const v = game.view,
    cap = device.menu
  expect(v.width).toBe(boardWidth)
  expect(v.height).toBe(battleHeight)
  if (v.w === 844) {
    expect(v.scale).toBeGreaterThanOrEqual(0.435)
    expect(v.scale * boardWidth).toBeGreaterThanOrEqual(700)
    expect(v.x + v.hudRight * v.scale).toBeCloseTo(cap.left - 8)
  }
  expect(v.y + boardTop * v.scale).toBeGreaterThanOrEqual(cap.bottom + 4 - 1e-6)
  expect(v.y + battleHeight * v.scale).toBeLessThanOrEqual(v.h + 1e-6)
  expect(game.hits).toHaveLength(7)
  for (const h of game.hits) {
    expect(h.y - h.h / 2).toBeGreaterThanOrEqual(0)
    expect(h.y + h.h / 2).toBeLessThanOrEqual(boardTop)
    expect(h.x + h.w / 2).toBeLessThanOrEqual(v.hudRight)
  }
  // 左上角原有树，单独在命中测试里腾出四角后走完整触摸流程。
  game.battle!.props = []
  for (const x of [0, gridWidth - 1])
    for (const y of [0, gridHeight - 1]) {
      cell(x, y)
      expect(game.selected?.x === x && game.selected?.y === y).toBe(true)
      press('build-bottle')
      expect(game.battle!.towerAt(x, y)?.kind).toBe('bottle')
      cell(x, y)
      press('sell')
    }
  for (const point of [
    { x: -1, y: boardTop + 20 },
    { x: boardWidth + 1, y: boardTop + 20 },
    { x: 100, y: boardTop + boardHeight + 1 },
  ]) {
    tap(point)
    expect(game.selected).toBeNull()
  }
})
it('四个主题全部 16 张缩略图按完整战盘等比绘制，最右一列可见', () => {
  const { press } = runtime()
  press('levels')
  const group = vi.spyOn(Pen.prototype, 'group'),
    rect = vi.spyOn(Pen.prototype, 'rect')
  try {
    for (const theme of ['garden', 'frost', 'bay', 'cosmos']) {
      group.mockClear()
      rect.mockClear()
      press(theme)
      const maps = group.mock.calls.filter(([, , s]) => s === 280 / boardWidth)
      expect(maps).toHaveLength(4)
      for (const [left, top, scale] of maps) {
        const frame = rect.mock.calls.find(([x, y, w]) => x === left && y === top && w === 280)
        expect(frame?.[3]).toBe(boardHeight * scale)
        expect(gridWidth * 100 * scale).toBe(280)
      }
      const lastColumn = group.mock.calls.filter(
        ([x, y, s]) => x === boardWidth - 50 && y % 100 === 50 && s === 1,
      )
      expect(lastColumn.length).toBeGreaterThanOrEqual(4 * gridHeight)
    }
  } finally {
    group.mockRestore()
    rect.mockRestore()
  }
})
it.each(devices)('窗口 $info.windowWidth 交互按钮均在安全区且避开胶囊', (device) => {
  const { game, press, cell, advance } = runtime(device)
  function check() {
    const v = game.view,
      safe = device.info.safeArea,
      cap = device.menu
    expect(game.canvas.width).toBe(device.info.windowWidth * 3)
    disjoint(game.hits)
    for (const h of game.hits) {
      const left = v.x + (h.x - h.w / 2) * v.scale,
        top = v.y + (h.y - h.h / 2) * v.scale
      const right = left + h.w * v.scale,
        bottom = top + h.h * v.scale
      expect(
        left >= safe.left && right <= safe.right && top >= safe.top && bottom <= safe.bottom,
        h.id,
      ).toBe(true)
      expect(right < cap.left || top > cap.bottom, h.id).toBe(true)
    }
  }
  check()
  for (const id of [
    'dress',
    'close',
    'guide',
    'next',
    'enemies',
    'next',
    'next',
    'terrain',
    'close',
    'levels',
    'trial',
    'frost',
    'bay',
    'cosmos',
    'dress',
    'wear-crown',
    'level-15',
    'pause',
  ]) {
    press(id)
    check()
  }
  cell(3, 2)
  check()
  press('build-anchor')
  cell(3, 2)
  check()
  press('restart')
  press('speed')
  for (let i = 0; i < 1000 && game.battle!.status === 'playing'; i++) advance()
  advance()
  check()
  expect(game.hits.map((h) => h.id)).toEqual(['back', 'restart'])
})
it('遍历每个格子的升级、售卖和五至七塔布局，按钮不相交或越过战盘', () => {
  for (let x = 0; x < gridWidth; x++)
    for (let y = 0; y < gridHeight; y++)
      for (const count of [2, 5, 6, 7]) {
        const w = count === 2 ? 164 : 118,
          h = count === 2 ? 108 : 137
        const hits = positions({ x, y }, count).map((p, i) => ({
          ...p,
          w,
          h,
          id: String(i),
          disabled: false,
        }))
        disjoint(hits)
        for (const p of hits) {
          expect(p.x - w / 2 >= 0 && p.x + w / 2 <= boardWidth).toBe(true)
          expect(p.y - h / 2 >= boardTop && p.y + h / 2 + 6 <= boardTop + boardHeight).toBe(true)
        }
      }
})
it('三类图鉴点击与滑动遍历所有条目，说明完整且无孤立标点', () => {
  const { game, press, tap, canvases, hit } = runtime()
  press('guide')
  for (const tab of ['towers', 'enemies', 'terrain'] as const) {
    press(tab)
    const entries = entriesFor(tab),
      groups = pages(tab)
    expect(entries.length).toBe({ towers: 11, enemies: 15, terrain: 5 }[tab])
    expect(groups.flat()).toEqual(entries)
    for (const [i, group] of groups.entries()) {
      if (i === 1) tap({ x: 930, y: 340 }, { x: 440, y: 340 })
      else if (i) press('next')
      expect(game.page).toBe(i)
      for (const entry of group) {
        expect(canvases[0].labels).toContain(entry.name)
        const lines = linesFor(entry.note)
        expect(lines.join('')).toBe(entry.note)
        for (const line of lines) {
          expect(line).toMatch(/^[^%，。].{1,14}$/)
          expect(canvases[0].labels).toContain(line)
        }
      }
    }
    expect(hit('next').disabled).toBe(true)
    press('prev')
    expect(game.page).toBe(Math.max(0, groups.length - 2))
  }
  press('close')
  expect(game.modal).toBeUndefined()
})
it('点击蒙层关闭衣柜，按住预览射程后滑出取消', () => {
  const { game, press, tap, emit, cell, hit, advance } = runtime()
  press('dress')
  tap({ x: 10, y: 12 })
  expect(game.modal).toBeUndefined()
  press('levels', 'level-0')
  cell(4, 2)
  const draw = vi.spyOn(game.field, 'draw')
  emit('start', hit('build-rocket'))
  advance()
  expect(draw.mock.lastCall?.[2]?.range).toBe(game.battle!.range({ x: 4, y: 2 }, 'rocket'))
  emit('move', { x: 10, y: 10 })
  emit('end', { x: 10, y: 10 })
  expect(draw.mock.lastCall?.[2]?.range).toBe(0)
  expect(game.battle!.towers).toHaveLength(0)
})
it('触摸完整流程：换装、布阵买卖、集火、隐藏塔、急救、胜负、重开与读档', () => {
  const { game, press, hit, cell, advance, store, canvases, emit } = runtime()
  press('music', 'sfx', 'dress')
  expect(hit('wear-crown').disabled).toBe(true)
  press('wear-crown', 'close', 'levels')
  expect(hit('level-1').disabled).toBe(true)
  press('level-1')
  expect(game.screen).toBe('selection')
  press('trial', 'dress', 'wear-crown')
  expect(wearing(game.save)).toBe('crown')
  press('level-0', 'pause')
  const b = game.battle!
  expect(game.field.outfit).toBe('crown')
  expect(b.paused).toBe(true)
  expect(hit('guard').disabled).toBe(true)
  cell(4, 2)
  press('build-bottle')
  cell(4, 2)
  press('upgrade')
  expect(b.towerAt(4, 2)?.level).toBe(2)
  cell(4, 2)
  press('sell')
  expect(b.coins).toBe(384)
  cell(4, 2)
  press('build-sunflower')
  cell(4, 2)
  press('upgrade')
  cell(gridWidth - 1, gridHeight - 1)
  expect(hit('build-rocket').disabled).toBe(true)
  press('build-rocket')
  expect(b.towers.length).toBe(1)
  cell(gridWidth - 1, gridHeight - 1)
  cell(5, 2)
  expect(b.focus).toBe(b.propAt(5, 2)?.id)
  cell(5, 2)
  expect(b.focus).toBeNull()
  cell(5, 2)
  advance(4)
  expect(b.time).toBe(0)
  press('pause', 'speed')
  advance(14)
  expect(b.towerAt(5, 2)?.kind).toBe('bottle')
  expect(b.focus).toBeNull()
  const tower = b.towerAt(5, 2)!
  tower.stun = 1
  cell(5, 2)
  expect(tower.stun).toBe(0)
  expect(game.selected).toBeNull()
  cell(b.end.x, b.end.y)
  expect(game.field.bounce).toBeGreaterThan(0)
  press('start')
  advance()
  press('pause')
  const enemy = b.enemies[0]
  cell(enemy.x, enemy.y)
  expect(b.focus).toBe(enemy.id)
  cell(enemy.x, enemy.y)
  expect(b.focus).toBeNull()
  press('pause', 'freeze', 'guard')
  expect(b.freezeLeft).toBe(3.5)
  expect(b.protected).toBe(true)
  emit('hide')
  const time = b.time
  advance(5)
  emit('show')
  expect(b.paused).toBe(true)
  expect(b.time).toBe(time)
  expect(b.cooldowns).toEqual({ freeze: 45, guard: 60 })
  // 通过真实热区部署，逐帧推进，不注入金币、生命或结算。
  press('restart', 'speed')
  const next = game.battle!
  expect(next.paused).toBe(false)
  function until(test: () => boolean) {
    for (let i = 0; i < 1200 && !test(); i++) advance()
    expect(test()).toBe(true)
  }
  for (const [x, y, kind, costs] of [
    [4, 2, 'sunflower', [150, 175, 235]],
    [2, 3, 'rocket', [200, 240]],
    [11, 3, 'rocket', [200, 240]],
  ] as const) {
    costs.forEach((cost, i) => {
      until(() => next.coins >= cost)
      cell(x, y)
      press(i ? 'upgrade' : 'build-' + kind)
    })
  }
  until(() => next.status !== 'playing')
  expect(next.result).toEqual({ gold: true, clear: true })
  expect(canvases[0].labels).toContain('道具全清')
  press('level-1')
  expect(game.battle!.level.id).toBe('1-2')
  press('speed')
  until(() => game.battle!.status === 'lose')
  expect(canvases[0].labels).toContain('萝卜被吃掉了')
  press('restart')
  expect(game.battle!.hp).toBe(10)
  expect(canvases).toHaveLength(2)
  const reload = runtime(devices[0], store)
  expect(reload.game.save).toMatchObject({
    music: false,
    sfx: false,
    trial: true,
    outfit: 'crown',
    medals: { '1-1': { gold: true, clear: true } },
  })
  reload.press('levels', 'trial')
  expect(reload.hit('level-1').disabled).toBe(false)
  expect(reload.hit('level-2').disabled).toBe(true)
  expect(wearing(reload.game.save)).toBe('scarf')
}, 15000)

it('窗口信息降级、旋转后重算、拖出和取消触摸不会误触', () => {
  const fail = () => {
    throw Error('Unsupported API')
  }
  const { game, press, resize, tap, hit, emit } = runtime(devices[1], new Map(), {
    getWindowInfo: fail,
    getMenuButtonBoundingClientRect: fail,
    createWebAudioContext: fail,
  })
  const target = hit('levels')
  tap(target, { x: target.x + 50, y: target.y })
  emit('start', target)
  emit('cancel')
  emit('end', target)
  expect(game.screen).toBe('home')
  resize({ ...devices[0].info, pixelRatio: 2 })
  expect(game.canvas.width).toBe(1688)
  press('levels', 'level-0')
  expect(game.battle!.level.id).toBe('1-1')
})

it('音频中断和切后台交错时保持静音，前台恢复后可继续合成', () => {
  vi.useFakeTimers()
  try {
    const start = vi.fn(),
      resume = vi.fn(),
      suspend = vi.fn()
    const gains: { value: number }[] = []
    const context = {
      currentTime: 0,
      sampleRate: 8000,
      resume,
      suspend,
      createGain: () => {
        const gain = { value: 1 }
        gains.push(gain)
        return { gain, connect() {} }
      },
      createBuffer: (_channels: number, length: number) => ({
        getChannelData: () => new Float32Array(length),
      }),
      createBufferSource: () => ({ start, connect() {} }),
    }
    const { press, emit } = runtime(devices[0], new Map(), {
      createWebAudioContext: () => context as unknown as AudioContext,
    })
    press('levels')
    expect(start).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(60)
    expect(start.mock.calls.length).toBeGreaterThan(2)
    press('music')
    vi.advanceTimersByTime(60)
    expect(gains[1].value).toBe(0)
    emit('mute')
    emit('hide')
    emit('resume')
    expect(gains[0].value).toBe(0)
    expect(suspend).toHaveBeenCalled()
    expect(resume).not.toHaveBeenCalled()
    emit('show')
    expect(resume).toHaveBeenCalled()
    expect(gains[0].value).toBe(1)
  } finally {
    vi.useRealTimers()
  }
})

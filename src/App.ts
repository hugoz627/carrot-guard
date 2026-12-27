import {
  boardWidth,
  boardHeight,
  gridWidth,
  gridHeight,
  boardTop,
  battleHeight,
} from './game/engine/path'
import './style.css'
import { Sound } from './game/audio/sound'
import { levels, themes } from './game/data/levels'
import { bosses, towers, shortNames } from './game/data/units'
import { Battle, refund } from './game/engine/battle'
import { tapCell, skillState, waveState } from './game/engine/controls'
import { complete, read, write, wearing, canWear } from './game/engine/save'
import { carrot } from './game/render/characters'
import { battleBackdrop, Field, terrain } from './game/render/field'
import { Pen } from './game/render/ink'
import { hero, landscape, logo } from './game/render/landscape'
import type { Outfit, Point, Theme, TowerKind } from './game/types'
import { icon } from './ui/icon'
import {
  button,
  coin,
  guide,
  home,
  hud,
  maps,
  result,
  selection,
  soundControls,
  units,
  wardrobe,
} from './ui/screens'

const get = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const app = get('#app')
app.innerHTML =
  '<canvas id="scene"></canvas><div id="stage"><canvas id="decoration"></canvas><div id="view"></div><div id="modal"></div></div>'
const stage = get('#stage'),
  view = get('#view'),
  modal = get('#modal')
const port = {
  getItem: (k: string) => localStorage.getItem(k),
  setItem: (k: string, v: string) => localStorage.setItem(k, v),
}
const save = read(port),
  sound = new Sound(save, () => (window.AudioContext ? new AudioContext() : undefined))
let screen: 'home' | 'selection' | 'battle' = 'home',
  theme: Theme = 'garden',
  portrait = false
let game: Battle | undefined,
  field = new Field(wearing(save)),
  selected: Point | null = null,
  preview = 0,
  speed = 1
let stageWidth = 1200,
  stageHeight = 800,
  scale = 1
let front: Pen
let last = performance.now(),
  hintTime = 0,
  lastCoins = -1
function canvas(selector: string, w: number, h: number, ratio: number) {
  const el = get<HTMLCanvasElement>(selector)
  el.width = Math.round(w * ratio)
  el.height = Math.round(h * ratio)
  el.style.width = w + 'px'
  el.style.height = h + 'px'
  const p = new Pen(el.getContext('2d')!)
  p.c.scale(el.width / w, el.height / h)
  return p
}
function layout() {
  const w = app.clientWidth,
    h = app.clientHeight
  portrait = w < h * 0.86
  const narrow = portrait && screen !== 'battle'
  stageWidth = game ? boardWidth : narrow ? 700 : 1200
  stageHeight = narrow
    ? screen === 'selection'
      ? 1220
      : 1100
    : game
      ? portrait
        ? 1024
        : battleHeight
      : 800
  // 只在安全区内放战盘，手势区与刘海后方继续绘制主题背景。
  const css = getComputedStyle(app)
  const left = game ? parseFloat(css.paddingLeft) : 0,
    top = game ? parseFloat(css.paddingTop) : 0
  const usableW = game ? w - left - parseFloat(css.paddingRight) : w,
    usableH = game ? h - top - parseFloat(css.paddingBottom) : h
  scale = Math.min(usableW / stageWidth, usableH / stageHeight)
  const x = left + (usableW - stageWidth * scale) / 2,
    y = top + (usableH - stageHeight * scale) / 2
  stage.style.cssText = `width:${stageWidth}px;height:${stageHeight}px;transform:translate(${x}px,${y}px) scale(${scale})`
  stage.classList.toggle('portrait', portrait)
  const ratio = Math.min(3, devicePixelRatio)
  const bg = canvas('#scene', w, h, ratio)
  const deco = canvas('#decoration', stageWidth, stageHeight, ratio * scale)
  if (game) {
    stage.style.setProperty('--board-top', boardTop + 'px')
    stage.style.setProperty('--board-height', boardHeight + 'px')
    stage.style.setProperty('--notice-height', battleHeight - boardHeight - boardTop + 'px')
    const boardY = y + boardTop * scale
    bg.group(x, boardY, scale, () =>
      battleBackdrop(bg, theme, -x / scale, -boardY / scale, (w - x) / scale, (h - boardY) / scale),
    )
    terrain(canvas('#map', boardWidth, boardHeight, ratio * scale), game)
    front = canvas('#battle', boardWidth, boardHeight, ratio * scale)
    drawBattle(0)
  } else {
    bg.group(x, y, scale, () =>
      landscape(
        bg,
        stageWidth,
        stageHeight,
        x / scale,
        y / scale,
        screen === 'selection' ? theme : 'garden',
      ),
    )
    front = deco
    if (screen === 'home') {
      bg.group(x, y, scale, () => logo(bg, 350, narrow ? 182 : 218, narrow ? 0.94 : 1))
      hero(front, portrait, performance.now() / 1000, wearing(save))
    }
  }
}
function show(where: 'home' | 'selection') {
  screen = where
  game = undefined
  selected = null
  modal.innerHTML = ''
  view.innerHTML = where === 'home' ? home(save) : selection(save, theme)
  layout()
  if (where === 'selection') {
    maps(wearing(save))
    get('.trial').setAttribute('aria-pressed', String(save.trial))
  }
}
function start(i: number) {
  field = new Field(wearing(save))
  game = new Battle(levels[i], (e) => {
    field.event(e)
    sound.cue(e.cue)
  })
  speed = 1
  preview = 0
  selected = null
  lastCoins = -1
  theme = game.level.theme
  screen = 'battle'
  modal.innerHTML = ''
  view.innerHTML = hud(game)
  get('#battle').addEventListener('click', tap)
  layout()
  hint(game.level.hint, 10)
  last = performance.now()
}
function hint(message: string, seconds = 2.8) {
  get('#hint').textContent = message
  hintTime = seconds
}
function choose(point: Point | null) {
  selected = point
  preview = 0
  const menu = get('#menu')
  if (!point || !game) {
    menu.innerHTML = ''
    return
  }
  hint('')
  const { x, y } = point,
    t = game.towerAt(x, y)
  // 中部采用环形轮盘，靠近边缘时展开为单排，始终避开选中格与状态栏。
  const wheel = !t && x >= 2 && x <= gridWidth - 3 && y >= 2 && y <= gridHeight - 3
  menu.classList.toggle('wheel', wheel)
  if (t) {
    const cost = towers[t.kind].cost[t.level]
    menu.innerHTML =
      button(
        'upgrade',
        '升级',
        `<span>${icon('up')}${cost ? '升级' : '满级'}</span><span>${cost ? coin + cost : '★★★'}</span>`,
        'upgrade',
      ) +
      button('sell', '售卖', `<span>${icon('sale')}售卖</span><span>${coin}${refund(t)}</span>`, 'sell')
    get<HTMLButtonElement>('[data-do=upgrade]').disabled = !cost || cost > game.coins
  } else {
    const pool = game.level.availableTowers
    menu.innerHTML = pool
      .map((kind) => {
        const v = towers[kind],
          cost = v.cost[0]
        return button(
          'build-' + kind,
          v.name,
          `<canvas width="180" height="180" data-unit="${kind}"></canvas>${shortNames[kind]}<span>${coin}${cost}</span>`,
          'build',
        )
      })
      .join('')
    units()
    pool.forEach((k, i) => {
      const btn = get<HTMLButtonElement>('[data-do=build-' + k + ']')
      btn.disabled = towers[k].cost[0] > game!.coins
      if (wheel) {
        const a = (Math.PI * 2 * i) / pool.length
        btn.style.left = 193 * Math.sin(a) - 51 + 'px'
        btn.style.top = -176 * Math.cos(a) - 69 + 'px'
      }
      btn.onpointerenter = () => {
        preview = game!.range(point, k)
      }
      btn.onpointerleave = () => {
        preview = 0
      }
    })
  }
  lastCoins = game.coins
  if (wheel) {
    menu.style.left = Math.max(260, Math.min(boardWidth - 260, 50 + 100 * x)) + 'px'
    menu.style.top = boardTop + Math.max(265, Math.min(boardHeight - 265, 50 + 100 * y)) + 'px'
    return
  }
  const width = menu.offsetWidth
  menu.style.left = Math.min(boardWidth - 12 - width, Math.max(12, 50 + 100 * x - width / 2)) + 'px'
  menu.style.top = boardTop + y * 100 + (y >= 3 ? -menu.offsetHeight - 7 : 107) + 'px'
}
function tap(e: MouseEvent) {
  const b = game
  if (!b || b.status !== 'playing') return
  const box = get('#battle').getBoundingClientRect()
  const pos = {
    x: ((e.clientX - box.left) * gridWidth) / box.width - 0.5,
    y: ((e.clientY - box.top) * gridHeight) / box.height - 0.5,
  }
  const hit = tapCell(b, pos, selected)
  if (hit.bounce) field.bounce = 0.49
  choose(hit.selected)
  if (hit.pop) sound.cue('pop')
  if (hit.hint !== undefined) hint(hit.hint, b.focus === null ? 1 : 1.8)
}
function pause() {
  if (!game || game.status !== 'playing') return
  const btn = get('[data-do=pause]')
  game.paused = !game.paused
  btn.innerHTML = icon(game.paused ? 'play' : 'pause')
  btn.title = game.paused ? '继续' : '暂停'
  btn.setAttribute('aria-label', btn.title)
  btn.classList.toggle('hot', game.paused)
  hint(game.paused ? '已暂停 · 仍可建塔、升级和集火' : '')
}
function action(name: string) {
  const b = game
  if (name === 'music' || name === 'sfx') {
    save[name] = !save[name]
    write(port, save)
    get('.audio').innerHTML = soundControls(save)
    sound.cue('pop')
    return
  }
  if (!name.match(/^(build-|sell|upgrade)/)) sound.cue('pop')
  if (name === 'levels') show('selection')
  else if (name === 'back') show(screen === 'battle' ? 'selection' : 'home')
  else if (name === 'trial') {
    save.trial = !save.trial
    write(port, save)
    show('selection')
  } else if (Object.hasOwn(themes, name)) {
    theme = name as Theme
    show('selection')
  } else if (name === 'dress') {
    modal.innerHTML = wardrobe(save)
    units()
  } else if (name.startsWith('wear-')) {
    const look = name.slice(5) as Outfit
    if (canWear(save, look)) {
      save.outfit = look
      write(port, save)
      show(screen === 'home' ? 'home' : 'selection')
    }
  } else if (name === 'guide' || name === 'towers' || name === 'enemies' || name === 'terrain') {
    modal.innerHTML = guide(name === 'guide' ? 'towers' : name)
    units()
  } else if (name === 'close') modal.innerHTML = ''
  else if (name.startsWith('level-')) start(Number(name.slice(6)))
  else if (b) {
    if (name === 'restart') start(levels.indexOf(b.level))
    else if (name === 'freeze' || name === 'guard') {
      if (b.rescue(name)) {
        choose(null)
        hint(name === 'freeze' ? '全场冰冻 · 幽灵已显形' : '萝卜护盾 · 抵挡下一次啃咬', 1.5)
      }
    } else if (name === 'pause') pause()
    else if (name === 'speed') {
      speed = 3 - speed
      get('[data-do=speed]').textContent = speed + '×'
    } else if (name === 'start') {
      b.startWave()
      hint('')
    } else if (selected) {
      const { x, y } = selected,
        t = b.towerAt(x, y)
      if (name.startsWith('build-')) {
        const kind = name.slice(6) as TowerKind
        b.build(x, y, kind)
        if (b.level.id === '1-1' && b.towers.length === 1) hint('点南瓜集火，打破它就能发现隐藏塔', 4)
      } else if (t && name === 'upgrade') b.upgrade(t)
      else if (t && name === 'sell') b.sell(t)
      choose(null)
    }
  }
}
app.addEventListener('pointerdown', () => sound.unlock())
app.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  const name = target.closest<HTMLButtonElement>('button')?.dataset.do
  if (name) action(name)
  if (target.classList.contains('veil') && !game) modal.innerHTML = ''
})
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  sound.unlock()
  if (e.key === 'Escape') {
    if (!game) modal.innerHTML = ''
    else if (selected) choose(null)
    else pause()
  }
  if (e.code === 'Space' && game?.status === 'playing') {
    e.preventDefault()
    pause()
  }
  if (e.code === 'KeyF' && game?.status === 'playing') action('speed')
})
function set(selector: string, text: string) {
  const el = get(selector)
  if (el.textContent !== text) el.textContent = text
}
function drawBattle(dt: number) {
  const b = game!
  front.c.clearRect(0, 0, boardWidth, boardHeight)
  const t = selected && b.towerAt(selected.x, selected.y)
  const range = t ? b.range(t, t.kind, t.level) : preview
  field.draw(front, b, selected ? { ...selected, range } : null, dt)
  // 金币变化时只更新可用性，保留按下中的触控目标。
  if (selected && b.coins !== lastCoins) {
    if (t) {
      const cost = towers[t.kind].cost[t.level]
      get<HTMLButtonElement>('[data-do=upgrade]').disabled = !cost || b.coins < cost
    } else {
      for (const kind of b.level.availableTowers) {
        get<HTMLButtonElement>('[data-do=build-' + kind + ']').disabled = b.coins < towers[kind].cost[0]
      }
    }
    lastCoins = b.coins
  }
  set('#hp', String(b.hp))
  set('#money', String(b.coins))
  set('#wave', '第 ' + (b.wave || 1) + ' / ' + b.level.waves.length + ' 波')
  get('#progress').style.width = (100 * b.wave) / b.level.waves.length + '%'
  const next = get<HTMLButtonElement>('[data-do=start]')
  const wave = waveState(b)
  next.disabled = wave.disabled
  set('[data-do=start]', wave.text)
  hintTime -= dt
  for (const k of ['guard', 'freeze'] as const) {
    const btn = get<HTMLButtonElement>('[data-do=' + k + ']')
    const { active, disabled, text } = skillState(b, k)
    btn.classList.toggle('active', active)
    btn.disabled = disabled
    set('[data-do=' + k + '] span', text)
  }
  const boss = b.enemies.find((m) => m.species === 'boss')
  set(
    '#banner',
    b.towers.some((t) => t.stun)
      ? '点击眩晕塔摇醒'
      : boss && boss.ability <= 1.4
        ? bosses[theme].warning
        : boss && field.boss > 0
          ? bosses[theme].name + '来袭！'
          : '',
  )
  if (!boss && (hintTime <= 0 || !get('#hint').textContent)) {
    const fallback = b.wave ? '点怪物或道具集火 · 再点取消' : b.level.hint
    set(
      '#hint',
      selected && b.high(selected)
        ? '高地 · 射程 +15% · 伤害 +10%'
        : b.freezeLeft > 0
          ? '全场冰冻 · 幽灵已显形'
          : b.paused
            ? '已暂停 · 仍可建塔、升级和集火'
            : b.level.id === '1-1' && b.towers.length
              ? fallback
              : b.level.hint,
    )
    hintTime = 0
  }
  const bar = get('#boss')
  if (boss) {
    if (!bar.firstChild) bar.innerHTML = bosses[theme].name + '<i><b></b></i>'
    get('#boss b').style.width = (100 * boss.hp) / boss.maxHp + '%'
  } else if (bar.firstChild) bar.innerHTML = ''
}
function frame(now: number) {
  const dt = Math.min(0.12, Math.max(0, (now - last) / 1000))
  last = now
  if (screen === 'home' && !modal.firstChild) {
    front.c.clearRect(0, 0, stageWidth, stageHeight)
    hero(front, portrait, now / 1000, wearing(save))
  } else if (game && game.status === 'playing') {
    const b = game
    b.step(dt * speed)
    drawBattle(dt)
    if (b.status !== 'playing') {
      choose(null)
      if (b.result) {
        complete(save, b.level.id, b.result)
        write(port, save)
      }
      modal.innerHTML = result(b)
      const p = new Pen(get<HTMLCanvasElement>('.result canvas').getContext('2d')!)
      p.group(160, 179, 2.32, () => carrot(p, b.hp, 0, true, 0, wearing(save)))
    }
  }
  requestAnimationFrame(frame)
}
window.addEventListener('resize', layout)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && !game.paused) pause()
})
show('home')
requestAnimationFrame(frame)

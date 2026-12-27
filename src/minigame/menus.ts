import { boardWidth, boardHeight } from '../game/engine/path'
import { levels, themes } from '../game/data/levels'
import { Battle } from '../game/engine/battle'
import { canWear, goldCount, outfits, unlocked, wearing, type Save } from '../game/engine/save'
import { Field, terrain } from '../game/render/field'
import { entriesFor, portrait, type Tab } from '../game/render/guide'
import { font, ink } from '../game/render/ink'
import { hero, landscape, logo } from '../game/render/landscape'
import type { Outfit, Theme } from '../game/types'
import type { Layout } from './platform'
import { UI, coin, symbol } from './ui'

export type Menu = 'home' | 'selection'
export type Dialog = 'dress' | Tab
// 首领独立成页，便于对照四个主题的技能。
export function pages(tab: Tab) {
  const entries = entriesFor(tab)
  const ordinary = entries.filter((e) => !e.kind.startsWith('boss-'))
  const bosses = entries.filter((e) => e.kind.startsWith('boss-'))
  const groups = []
  for (let i = 0; i < ordinary.length; i += 6) groups.push(ordinary.slice(i, i + 6))
  if (bosses.length) groups.push(bosses)
  return groups
}

export function linesFor(note: string) {
  if (note.length <= 15) return [note]
  const comma = note.indexOf('，')
  const split = comma >= 4 && note.length - comma <= 15 ? comma + 1 : Math.ceil(note.length / 2)
  return [note.slice(0, split), note.slice(split)]
}

function dress(ui: UI, save: Save, x: number, y: number) {
  ui.text(
    'dress',
    x,
    y,
    417,
    82,
    '萝卜装扮 · 金萝卜 ' + goldCount(save) + '/16',
    28,
    'cream',
    false,
    'crown',
  )
}

// 缩略图与大地图使用相同的关卡、角色和地形绘制函数，切换主题或装扮时重绘。
export function menu(ui: UI, view: Layout, screen: Menu, save: Save, theme: Theme) {
  const p = ui.p,
    home = screen === 'home'
  const pad = Math.max(view.x, view.w - view.x - view.width * view.scale) / view.scale
  const padY = Math.max(view.y, view.h - view.y - view.height * view.scale) / view.scale
  landscape(p, 1340, 760, pad, padY, home ? 'garden' : theme)
  for (const k of ['music', 'sfx'] as const) {
    const x = k === 'music' ? 1166 : 1272
    ui.icon(k, x, 61, 85, k)
    if (!save[k]) p.group(x, 56, 1, () => p.line('M-25 24 L25 -24', '#de4934', 8))
  }
  if (home) {
    dress(ui, save, 234, 61)
    logo(p, 366, 249, 1.02)
    ui.text('levels', 366, 493, 445, 117, '开始冒险', 56, 'orange', false, 'play')
    ui.text('guide', 366, 640, 374, 98, '冒险图鉴', 43, 'cream', false, 'book')
    return
  }
  ui.icon('back', 66, 61, 85, 'back')
  p.label('选择关卡', 670, 61, 61, '#ffed90', ink, 12)
  ;(Object.keys(themes) as Theme[]).forEach((key, i) => {
    ui.text(key, 211 + 306 * i, 184, 275, 85, themes[key], 37, key === theme ? 'green' : 'cream')
  })
  let slot = 0
  levels.forEach((level, i) => {
    if (level.theme !== theme) return
    const x = 178 + 328 * slot++,
      m = save.medals[level.id],
      locked = !unlocked(save, level.id, levels[i - 1]?.id)
    const boss = level.waves.some((w) => w.group.includes('boss'))
    ui.button('level-' + i, x, 434, 307, 366, 'cream', locked, false)
    const scale = 280 / boardWidth,
      mapH = boardHeight * scale,
      mapTop = 348 - mapH / 2
    p.rect(x - 140, mapTop, 280, mapH, 5, ink, ink, 6)
    p.group(x - 140, mapTop, scale, () => {
      const b = new Battle(level)
      terrain(p, b)
      b.wave = 1
      new Field(wearing(save)).draw(p, b, null, 0)
    })
    if (locked) {
      p.rect(x - 140, mapTop, 280, mapH, 2, '#271d388a')
      symbol(p, 'lock', x, 346, 70, '#fff3c2')
    }
    p.label(level.id + ' ' + level.name, x, 467, 31, ink)
    symbol(p, boss ? 'crown' : 'flag', x - (boss ? 91 : 51), 516, 32, '#b15a25')
    p.label(level.waves.length + ' 波' + (boss ? ' · 首领战' : ''), x + 20, 516, 27, '#93502b')
    if (m) {
      p.rect(x - 139, 548, 142, 47, 19, m.gold ? '#ffcf50' : '#d9e2ed')
      p.label(m.gold ? '金萝卜' : '银萝卜', x - 68, 572, 27, ink)
      p.rect(x + 10, 548, 128, 47, 19, m.clear ? '#b7e879' : '#dfcda7')
      symbol(p, 'check', x + 39, 572, 29, m.clear ? '#387535' : '#b4a387')
      p.label('全清', x + 90, 572, 26, m.clear ? ink : '#97876f')
    } else p.label(locked ? '通过前一关解锁' : '进入关卡', x, 570, 28, locked ? '#936951' : '#347431')
  })
  dress(ui, save, 363, 691)
  ui.button('trial', 894, 691, 565, 82, save.trial ? 'green' : 'cream')
  p.rect(634, 666, 83, 42, 21, save.trial ? '#509a39' : '#b49a77', ink, 3)
  p.oval(save.trial ? 695 : 656, 687, 17, 17, '#fffbd9', ink, 2)
  p.label('解锁全部关卡（试玩模式）', 944, 689, 33, ink)
}

export function animate(ui: UI, screen: Menu, save: Save, theme: Theme, t: number) {
  const p = ui.p
  const garden = screen === 'home' || theme === 'garden'
  for (let i = 0; i < 22; i++) {
    const x = ((i * 477 + t * 19) % 1900) - 280,
      y = ((i * 113 + t * (12 + (i % 5))) % 840) - 40
    const py = theme === 'bay' && !garden ? 760 - y : y
    if (
      ui.hits.some(
        (hit) => Math.abs(hit.x - x) < hit.w / 2 + 10 && Math.abs(hit.y - py) < hit.h / 2 + 10,
      )
    )
      continue
    const size = 5 + 3 * Math.sin(t * 2 + i)
    if (garden) p.oval(x, y, size, 4, '#fffdeabb', undefined, 0, t + i)
    else if (theme === 'bay') p.oval(x, 760 - y, size, size, '#b1ffff44', '#fffef5ac', 2)
    else p.star(x, y, size, '#fff9b5ce', undefined, 1, theme === 'cosmos' ? 4 : 6, 0.4)
  }
  if (screen === 'home') p.group(94, -8, 1.04, () => hero(p, false, t, wearing(save)))
}

export function dialogBox(tab: Dialog) {
  return { x: 670, y: 378, w: 1296, h: tab === 'dress' ? 580 : 728 }
}
export function dialog(ui: UI, save: Save, tab: Dialog, page: number) {
  const p = ui.p
  const box = dialogBox(tab)
  ui.panel(box.x, box.y, box.w, box.h, 44)
  if (tab === 'dress') {
    ui.icon('close', 1244, 156, 81, 'close', 'orange')
    p.label('萝卜装扮', 670, 165, 58, ink)
    const n = goldCount(save)
    p.label(
      '已得 ' + n + ' / 16 枚金萝卜 · ' + (save.trial ? '试玩中，可自由试穿' : '满血通关收集金萝卜'),
      670,
      241,
      31,
      '#92512b',
    )
    ;(Object.keys(outfits) as Outfit[]).forEach((kind, i) => {
      const [name, goal] = outfits[kind],
        selected = wearing(save) === kind,
        open = canWear(save, kind),
        x = 182 + 244 * i
      ui.button('wear-' + kind, x, 453, 223, 330, selected ? 'green' : 'cream', !open)
      p.group(x, 388, 1.97, () => portrait(p, 'wear-' + kind))
      p.label(name, x, 511, 32, ink)
      p.label(
        selected ? '穿戴中' : open ? (n >= goal ? '穿上' : '试穿') : goal + ' 金萝卜',
        x,
        564,
        29,
        open ? '#397739' : '#774c31',
      )
    })
    return
  }
  ui.icon('close', 1247, 81, 80, 'close', 'orange')
  const groups = pages(tab),
    count = groups.length,
    entries = groups[page]
  ;(['towers', 'enemies', 'terrain'] as const).forEach((k, i) => {
    ui.text(
      k,
      282 + i * 332,
      82,
      304,
      82,
      ['炮塔', '怪物', '地形与机关'][i],
      35,
      k === tab ? 'green' : 'cream',
    )
  })
  entries.forEach((entry, i) => {
    const x = 54 + (i % 2) * 625,
      y = entries.length <= 4 ? 202 + Math.floor(i / 2) * 188 : 146 + Math.floor(i / 2) * 158
    p.rect(x, y, 607, 143, 25, '#fff9e2', '#e6af6f', 3)
    p.group(x + 78, y + 72, 1.34, () => portrait(p, entry.kind))
    p.label(entry.name, x + 149 + entry.name.length * 17, y + 36, 34, ink)
    if ('cost' in entry) {
      coin(p, x + 486, y + 34, 17)
      p.label(String(entry.cost[0]), x + 547, y + 35, 30, '#995520')
    }
    const lines = linesFor(entry.note)
    p.c.font = 'bold 28px ' + font
    p.c.textAlign = 'left'
    p.c.fillStyle = '#78462f'
    lines.forEach((text, j) => p.c.fillText(text, x + 149, y + (lines.length === 1 ? 92 : 79) + j * 36))
  })
  ui.text('prev', 402, 666, 221, 79, '上一页', 32, 'cream', page === 0)
  p.label(page + 1 + ' / ' + count, 670, 664, 36, ink)
  ui.text('next', 938, 666, 221, 79, '下一页', 32, 'green', page + 1 === count)
}

import { levels, themes } from '../game/data/levels'
import { towerKinds, towers, enemies, bosses } from '../game/data/units'
import { Battle } from '../game/engine/battle'
import { canWear, goldCount, outfits, unlocked, wearing, type Save } from '../game/engine/save'
import { landmark } from '../game/render/landmarks'
import { bubble, carrot, monster, tower } from '../game/render/characters'
import { Field, terrain } from '../game/render/field'
import { Pen } from '../game/render/ink'
import type { Outfit, Species, Theme } from '../game/types'
import { icon } from './icon'

export const coin = '<i class="coin" aria-hidden="true">★</i>'
export const button = (action: string, label: string, body: string, style = '') =>
  `<button class="${style}" data-do="${action}" aria-label="${label}" title="${label}">${body}</button>`
export const back = (label: string) => button('back', label, icon('back'), 'round')
export function soundControls(save: Save) {
  return (['music', 'sfx'] as const)
    .map((k) =>
      button(
        k,
        (save[k] ? '关闭' : '打开') + (k === 'music' ? '音乐' : '音效'),
        icon(k),
        'round sound ' + (save[k] ? '' : 'muted'),
      ),
    )
    .join('')
}
const dress = (save: Save) =>
  button('dress', '萝卜装扮', icon('crown') + '萝卜装扮 · 金萝卜 ' + goldCount(save) + '/16', 'dress')
export function wardrobe(save: Save) {
  return `<div class="veil"><section class="book wardrobe"><h1>萝卜装扮</h1>
 ${button('close', '关闭装扮', icon('close'), 'round close')}
 <p>已得 ${goldCount(save)} 枚金萝卜 · ${save.trial ? '试玩中，可自由试穿' : '满血通关收集金萝卜'}</p>
 <div class="looks">${(Object.keys(outfits) as Outfit[])
   .map((k) => {
     const [name, n] = outfits[k],
       selected = wearing(save) === k,
       open = canWear(save, k)
     return `<button class="look ${selected ? 'green' : ''}" aria-pressed="${selected}" data-do="wear-${k}" ${open ? '' : 'disabled'}><canvas width="180" height="180" data-unit="wear-${k}"></canvas>${name}<small>${selected ? '穿戴中' : open ? (n > goldCount(save) ? '试穿' : '穿上') : n + ' 金萝卜'}</small></button>`
   })
   .join('')}</div></section></div>`
}
export function home(save: Save) {
  return `<div class="top home-header">${dress(save)}<div class="row audio">${soundControls(save)}</div></div>
 <div class="launch">${button('levels', '开始冒险', icon('play') + '开始冒险', 'hot primary')}
 ${button('guide', '冒险图鉴', icon('book') + '冒险图鉴', 'guide-button')}</div>`
}
export function selection(save: Save, theme: Theme) {
  return `<div class="top">${back('返回首页')}<h1>选择关卡</h1><div class="row audio">${soundControls(save)}</div></div>
 <div class="row themes">${(Object.keys(themes) as Theme[]).map((k) => button(k, themes[k], themes[k], (theme === k ? 'chosen ' : '') + k)).join('')}</div>
 <div class="cards">${levels
   .map(({ id, name, hint, theme: k, waves }, i) => {
     if (k !== theme) return ''
     const m = save.medals[id],
       locked = !unlocked(save, id, levels[i - 1]?.id),
       boss = waves.some((w) => w.group.includes('boss'))
     return `<button class="card" data-do="level-${i}" aria-label="${id} ${name}" title="${hint}" ${locked ? 'disabled' : ''}>
 <span class="map"><canvas width="720" height="420" data-map="${i}"></canvas>${locked ? '<span class="lock">' + icon('lock') + '</span>' : ''}</span>
 <span class="summary"><strong><em>${id}</em> ${name}</strong>
 <small>${boss ? icon('crown') : icon('flag')}${waves.length} 波${boss ? ' · 首领战' : ''}</small>
 <span class="medals">${m ? `<b>${icon('crown')}${m.gold ? '金' : '银'}萝卜</b><b class="${m.clear ? '' : 'dim'}">${icon('check')}全清</b>` : locked ? '通过前一关解锁' : `<b class="go">${icon('play')}进入关卡</b>`}</span></span></button>`
   })
   .join('')}</div>
 <div class="row collection">${dress(save)}${button('trial', '解锁全部关卡（试玩模式）', '<i></i>解锁全部关卡（试玩模式）', 'trial ' + (save.trial ? 'active' : ''))}</div>`
}
export function maps(outfit: Outfit) {
  document.querySelectorAll<HTMLCanvasElement>('[data-map]').forEach((c) => {
    const b = new Battle(levels[Number(c.dataset.map)]),
      p = new Pen(c.getContext('2d')!)
    p.c.scale(0.6, 0.6)
    terrain(p, b)
    b.wave = 1
    new Field(outfit).draw(p, b, null, 0)
  })
}
const landmarks = [
  { kind: 'hill', name: '高地增益格', note: '建塔后射程 +15%，伤害 +10%。' },
  { kind: 'ice', name: '滑冰加速格', note: '怪物滑过冰道，移速提高 30%。' },
  { kind: 'shoal', name: '海湾浅滩', note: '经过水波时，怪物移速降低 25%。' },
  { kind: 'portal', name: '星空传送门', note: '怪物沿箭头从入口瞬移到出口。' },
  { kind: 'mystery', name: '神秘盲盒宝箱', note: '打破可获得隐藏塔、金币雨或全场冰冻。' },
] as const
export function guide(tab: 'towers' | 'enemies' | 'terrain') {
  const entries =
    tab === 'terrain'
      ? landmarks
      : tab === 'towers'
        ? towerKinds.map((kind) => ({ kind, ...towers[kind] }))
        : [
            ...(Object.keys(enemies) as Species[])
              .filter((k) => k !== 'boss')
              .map((kind) => ({ kind, ...enemies[kind] })),
            ...(Object.keys(bosses) as Theme[]).map((k) => ({ kind: 'boss-' + k, ...bosses[k] })),
          ]
  return `<div class="veil"><section class="book">
 <div class="row tabs">${(['towers', 'enemies', 'terrain'] as const)
   .map((k, i) => {
     const name = ['炮塔', '怪物', '地形与机关'][i]
     return button(k, name + '图鉴', name, 'tab ' + (tab === k ? 'green' : ''))
   })
   .join('')}</div>
 ${button('close', '关闭图鉴', icon('close'), 'round close')}
 <div class="entries ${tab}">${entries.map((v) => `<div class="entry"><canvas data-unit="${v.kind}" width="180" height="180"></canvas><div><strong>${v.name}</strong>${'cost' in v ? coin + v.cost[0] : ''}<p>${v.note}</p></div></div>`).join('')}</div></section></div>`
}
export function units() {
  document.querySelectorAll<HTMLCanvasElement>('[data-unit]').forEach((c) => {
    const kind = c.dataset.unit!,
      p = new Pen(c.getContext('2d')!)
    p.group(90, 90, 1.87, () => {
      if (kind.startsWith('wear-'))
        p.group(0, 8, 0.88, () => carrot(p, 10, 0, false, 0, kind.slice(5) as Outfit))
      else if (kind.startsWith('boss-'))
        p.group(0, 11, 1.14, () => monster(p, 'boss', 0, kind.slice(5) as Theme))
      else if (landmarks.some((v) => v.kind === kind))
        landmark(p, kind as (typeof landmarks)[number]['kind'])
      else if (kind in towers) tower(p, kind as keyof typeof towers, 1)
      else
        p.group(0, 5, 1.03, () => {
          monster(p, kind as Species, 0)
          if (kind === 'shield') bubble(p)
        })
    })
  })
}
export function hud(b: Battle) {
  return `<div class="hud">${back('返回选关')}
 <div class="level-name"><small>${themes[b.level.theme]} · ${b.level.id}</small>${b.level.name}</div>
 <div class="resources"><span>${icon('heart')}<b id="hp">10</b></span><span>${coin}<b id="money"></b></span></div>
 <div class="waves"><span id="wave"></span><div class="track"><i id="progress"></i></div></div>
 ${button('start', '提前开波', '', 'green')}
 <div class="row skills">${button('freeze', '全场冰冻', icon('ice') + '<span>冰冻</span>')}${button('guard', '萝卜护盾', icon('guard') + '<span>护盾</span>')}</div>
 ${button('speed', '切换倍速', '1×')}
 ${button('pause', '暂停', icon('pause'))}
 ${button('restart', '重新开始', icon('restart'))}</div>
 <canvas id="map" aria-label="战斗地图"></canvas><canvas id="battle" aria-label="战斗操作区"></canvas>
 <div id="menu"></div><div class="row notices"><div id="boss"></div><div id="banner"></div><div id="hint"></div></div>
 <div id="rotate">建议旋转手机横屏游玩</div>`
}
export function result(b: Battle) {
  const m = b.result,
    i = levels.indexOf(b.level)
  return `<div class="veil"><section class="result">
 <canvas width="320" height="300"></canvas>
 <h1>${m ? '守卫成功！' : '萝卜被吃掉了'}</h1>
 <p>${b.level.id}　${b.level.name}　·　第 ${b.wave} / ${b.level.waves.length} 波</p>
 <div class="medals">${m ? `<b>${icon('crown')}${m.gold ? '金' : '银'}萝卜</b><b class="${m.clear ? '' : 'dim'}">${icon('check')}${m.clear ? '道具全清' : '剩 ' + b.props.length + ' 个道具'}</b>` : '试试在弯道内侧建塔，别忘了升级！'}</div>
 <div class="row">${button('back', '返回选关', '选关')}${button('restart', '重开本关', '重新挑战', m && i < levels.length - 1 ? '' : 'hot')}
 ${m && i < levels.length - 1 ? button('level-' + (i + 1), '下一关', '下一关', 'hot') : ''}</div>
 </section></div>`
}

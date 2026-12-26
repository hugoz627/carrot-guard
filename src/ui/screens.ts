import { levels, themes } from '../game/data/levels'
import { towerKinds, towers, enemies } from '../game/data/units'
import { Battle } from '../game/engine/battle'
import type { Save } from '../game/engine/save'
import { carrot, monster, tower } from '../game/render/characters'
import { Field, terrain } from '../game/render/field'
import { Pen } from '../game/render/ink'
import type { Species, Theme } from '../game/types'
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
export function home(save: Save) {
  return `<div class="top home-header"><div></div><div class="row audio">${soundControls(save)}</div></div>
 <div class="launch">${button('levels', '开始冒险', icon('play') + '开始冒险', 'hot primary')}
 ${button('guide', '冒险图鉴', icon('book') + '冒险图鉴', 'guide-button')}</div>`
}
export function selection(save: Save, theme: Theme) {
  return `<div class="top">${back('返回首页')}<h1>选择关卡</h1><div class="row audio">${soundControls(save)}</div></div>
 <div class="row themes">${(['garden', 'frost'] as const).map((k) => button(k, themes[k], themes[k], (theme === k ? 'chosen ' : '') + k)).join('')}</div>
 <div class="cards">${levels
   .map(({ id, name, hint, theme: k, waves }, i) => {
     if (k !== theme) return ''
     const m = save.medals[id],
       locked = !(save.trial || !i || m || save.medals[levels[i - 1].id])
     return `<button class="card" data-do="level-${i}" aria-label="${id} ${name}" title="${hint}" ${locked ? 'disabled' : ''}>
 <span class="map"><canvas width="720" height="420" data-map="${i}"></canvas>${locked ? '<span class="lock">' + icon('lock') + '</span>' : ''}</span>
 <span class="summary"><strong><em>${id}</em> ${name}</strong>
 <small>${i % 3 === 2 ? icon('crown') : icon('flag')}${waves.length} 波${i % 3 === 2 ? ' · 首领战' : ''}</small>
 <span class="medals">${m ? `<b>${icon('crown')}${m.gold ? '金' : '银'}萝卜</b><b class="${m.clear ? '' : 'dim'}">${icon('check')}全清</b>` : locked ? '通过前一关解锁' : `<b class="go">${icon('play')}进入关卡</b>`}</span></span></button>`
   })
   .join('')}</div>
 ${button('trial', '解锁全部关卡（试玩模式）', '<i></i>解锁全部关卡（试玩模式）', 'trial ' + (save.trial ? 'active' : ''))}`
}
export function maps() {
  document.querySelectorAll<HTMLCanvasElement>('[data-map]').forEach((c) => {
    const b = new Battle(levels[Number(c.dataset.map)]),
      p = new Pen(c.getContext('2d')!)
    p.c.scale(0.6, 0.6)
    terrain(p, b)
    b.wave = 1
    new Field().draw(p, b, null, 0)
  })
}
export function guide(tab: 'towers' | 'enemies') {
  const entries =
    tab === 'towers'
      ? towerKinds.map((kind) => ({ kind, ...towers[kind] }))
      : (Object.keys(enemies) as Species[])
          .filter((s) => s !== 'tiny')
          .map((kind) => ({ kind, ...enemies[kind] }))
  return `<div class="veil"><section class="book">
 <div class="row tabs">${button('towers', '炮塔图鉴', '炮塔', 'tab ' + (tab === 'towers' ? 'green' : ''))}
 ${button('enemies', '怪物图鉴', '怪物', 'tab ' + (tab === 'enemies' ? 'green' : ''))}</div>
 ${button('close', '关闭图鉴', icon('close'), 'round close')}
 <div class="entries">${entries.map((v) => `<div class="entry"><canvas data-unit="${v.kind}" width="180" height="180"></canvas><div><strong>${v.name}</strong>${'cost' in v ? coin + v.cost[0] : ''}<p>${v.note}</p></div></div>`).join('')}</div></section></div>`
}
export function units() {
  document.querySelectorAll<HTMLCanvasElement>('[data-unit]').forEach((c) => {
    const kind = c.dataset.unit!,
      p = new Pen(c.getContext('2d')!)
    p.group(90, 90, 1.87, () => {
      if (kind === 'carrot') carrot(p, 10, 0)
      else if (kind in towers) tower(p, kind as keyof typeof towers, 1)
      else p.group(0, 12, 1.16, () => monster(p, kind as Species, 0))
    })
  })
}
export function hud(b: Battle) {
  return `<div class="hud">${back('返回选关')}
 <div class="level-name"><small>${themes[b.level.theme]} · ${b.level.id}</small>${b.level.name}</div>
 <div class="resources"><span>${icon('heart')}<b id="hp">10</b></span><span>${coin}<b id="money"></b></span></div>
 <div class="waves"><span id="wave"></span><div class="track"><i id="progress"></i></div></div>
 ${button('start', '提前开波', '', 'green')}
 ${button('speed', '切换倍速', '1×')}
 ${button('pause', '暂停', icon('pause'))}
 ${button('restart', '重新开始', icon('restart'))}</div>
 <canvas id="map" aria-label="战斗地图"></canvas><canvas id="battle" aria-label="战斗操作区"></canvas>
 <div id="menu"></div><div id="hint"></div><div id="banner"></div><div id="boss"></div>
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
 <div class="row">${button('back', '返回选关', '选关')}${button('restart', '重开本关', '重新挑战', m && i < 5 ? '' : 'hot')}
 ${m && i < 5 ? button('level-' + (i + 1), '下一关', '下一关', 'hot') : ''}</div>
 </section></div>`
}

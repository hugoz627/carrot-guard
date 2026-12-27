import { towerKinds, towers, enemies, bosses } from '../data/units'
import { landmark } from './landmarks'
import { bubble, carrot, monster, tower } from './characters'
import type { Pen } from './ink'
import type { Outfit, Species, Theme } from '../types'

const landmarks = [
  { kind: 'hill', name: '高地增益格', note: '建塔后射程 +15%，伤害 +10%。' },
  { kind: 'ice', name: '滑冰加速格', note: '怪物滑过冰道，移速提高 30%。' },
  { kind: 'shoal', name: '海湾浅滩', note: '经过水波时，怪物移速降低 25%。' },
  { kind: 'portal', name: '星空传送门', note: '怪物沿箭头从入口瞬移到出口。' },
  { kind: 'mystery', name: '神秘盲盒宝箱', note: '打破可获得隐藏塔、金币雨或全场冰冻。' },
] as const
export type Tab = 'towers' | 'enemies' | 'terrain'
export function entriesFor(tab: Tab) {
  return tab === 'terrain'
    ? landmarks
    : tab === 'towers'
      ? towerKinds.map((kind) => ({ kind, ...towers[kind] }))
      : [
          ...(Object.keys(enemies) as Species[])
            .filter((k) => k !== 'boss')
            .map((kind) => ({ kind, ...enemies[kind] })),
          ...(Object.keys(bosses) as Theme[]).map((k) => ({ kind: 'boss-' + k, ...bosses[k] })),
        ]
}
export function portrait(p: Pen, kind: string) {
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
}

import type { Medal, Outfit } from '../types'
export type Save = {
  medals: Record<string, Medal>
  music: boolean
  sfx: boolean
  trial: boolean
  legacyFrost: boolean
  outfit: Outfit
}
export type StoragePort = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
const key = 'carrot-guard.v1'
export function read(port: StoragePort): Save {
  const save: Save = {
    medals: {},
    music: true,
    sfx: true,
    trial: false,
    outfit: 'scarf',
    legacyFrost: false,
  }
  try {
    const data = JSON.parse(port.getItem(key) ?? '{}')
    if (typeof data.outfit === 'string' && Object.prototype.hasOwnProperty.call(outfits, data.outfit))
      save.outfit = data.outfit
    for (const k of ['music', 'sfx', 'trial'] as const)
      if (typeof data[k] === 'boolean') save[k] = data[k]
    for (const [id, m] of Object.entries(data.medals ?? {}) as [string, Medal][])
      if (/^\d-\d$/.test(id) && typeof m?.gold === 'boolean' && typeof m.clear === 'boolean')
        save.medals[id] = m
    save.legacyFrost = data.legacyFrost === true || (!('outfit' in data) && !!save.medals['1-3'])
  } catch {
    /* 存储不可用或损坏时，仍允许本次游玩。 */
  }
  return save
}
export function write(port: StoragePort, save: Save) {
  try {
    port.setItem(key, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
export function complete(save: Save, id: string, result: Medal) {
  const prev = save.medals[id]
  save.medals[id] = { gold: prev?.gold || result.gold, clear: prev?.clear || result.clear }
}

export const outfits = {
  scarf: ['原版红围巾', 0],
  straw: ['田园草帽', 3],
  wool: ['毛球雪帽', 6],
  captain: ['海湾船长帽', 10],
  crown: ['星空皇冠', 15],
} as const
export const goldCount = (s: Save) => Object.values(s.medals).filter((m) => m.gold).length
export const canWear = (s: Save, o: Outfit) => s.trial || goldCount(s) >= outfits[o][1]
export const wearing = (s: Save) => (canWear(s, s.outfit) ? s.outfit : 'scarf')
// 首版通关田园首领战即可进入雪原。新增的 1-4 不回收这个入口。
export function unlocked(s: Save, id: string, previous?: string) {
  return (
    s.trial || !previous || !!s.medals[id] || !!s.medals[previous] || (id === '2-1' && s.legacyFrost)
  )
}

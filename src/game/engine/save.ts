import type { Medal } from '../types'
export type Save = { medals: Record<string, Medal>; music: boolean; sfx: boolean; trial: boolean }
type StoragePort = { getItem(key: string): string | null; setItem(key: string, value: string): void }
const key = 'carrot-guard.v1'
export function read(port: StoragePort): Save {
  const save: Save = { medals: {}, music: true, sfx: true, trial: false }
  try {
    const data = JSON.parse(port.getItem(key) ?? '{}')
    for (const k of ['music', 'sfx', 'trial'] as const)
      if (typeof data[k] === 'boolean') save[k] = data[k]
    for (const [id, m] of Object.entries(data.medals ?? {}) as [string, Medal][])
      if (/^\d-\d$/.test(id) && typeof m?.gold === 'boolean' && typeof m.clear === 'boolean')
        save.medals[id] = m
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

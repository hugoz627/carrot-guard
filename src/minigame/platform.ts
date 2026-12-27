import { boardWidth, boardHeight, boardTop, battleHeight } from '../game/engine/path'
import type { StoragePort } from '../game/engine/save'
import type { Point } from '../game/types'

export type Bounds = { left: number; right: number; top: number; bottom: number }
export type Info = { windowWidth: number; windowHeight: number; pixelRatio: number; safeArea?: Bounds }
export type Touch = { identifier: number; clientX: number; clientY: number }
type TouchHandler = (e: { touches: Touch[]; changedTouches: Touch[] }) => void
export type Surface = { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D }
export interface WeChat {
  createCanvas(): Surface
  getWindowInfo?(): Info
  getSystemInfoSync(): Info
  getMenuButtonBoundingClientRect?(): Bounds
  getStorageSync(key: string): unknown
  setStorageSync(key: string, value: string): void
  createWebAudioContext?(): AudioContext
  onTouchStart(handler: TouchHandler): void
  onTouchMove(handler: TouchHandler): void
  onTouchEnd(handler: TouchHandler): void
  onTouchCancel?(handler: () => void): void
  onWindowResize(handler: () => void): void
  onHide(handler: () => void): void
  onShow(handler: () => void): void
  onAudioInterruptionBegin?(handler: () => void): void
  onAudioInterruptionEnd?(handler: () => void): void
}

// 读写异常统一交给共享存档层处理，以保留写入失败的返回值。
export function storage(wx: Pick<WeChat, 'getStorageSync' | 'setStorageSync'>): StoragePort {
  return {
    getItem(key) {
      const value = wx.getStorageSync(key)
      return typeof value === 'string' && value ? value : null
    },
    setItem(key, value) {
      wx.setStorageSync(key, value)
    },
  }
}

export function windowMetrics(wx: WeChat) {
  let info: Info | undefined, menu: Bounds | undefined
  try {
    info = wx.getWindowInfo?.()
  } catch {
    /* 旧基础库可能没有窗口接口。 */
  }
  try {
    menu = wx.getMenuButtonBoundingClientRect?.()
  } catch {
    /* 预留右上角。 */
  }
  return { info: info ?? wx.getSystemInfoSync(), menu }
}

export function layout({ info, menu }: ReturnType<typeof windowMetrics>, battle: boolean) {
  const { windowWidth: w, windowHeight: h, safeArea } = info
  const width = battle ? boardWidth : 1340,
    height = battle ? battleHeight : 760
  const left = Math.max(0, safeArea?.left ?? 0) + 4,
    right = Math.min(w, safeArea?.right ?? w) - 4
  const top = Math.max(0, safeArea?.top ?? 0) + 4,
    bottom = Math.min(h, safeArea?.bottom ?? h) - 4
  const cap =
    menu && menu.right > menu.left && menu.bottom > menu.top
      ? menu
      : { left: w - 112, right: w, top: 0, bottom: 48 }
  const ratio = Math.min(3, info.pixelRatio || 1)
  if (battle) {
    const safeTop = top - 4,
      safeBottom = bottom + 4
    let scale = Math.min((right - left) / width, (safeBottom - safeTop) / height)
    const centerX = () => left + (right - left - width * scale) / 2
    const overlap = cap.left < centerX() + width * scale && cap.right > centerX()
    // 胶囊只缩短顶栏。若胶囊偏高，先用底端非交互区容纳提示条，再按需缩小。
    if (overlap)
      scale = Math.min(
        scale,
        (h - cap.bottom - 4) / (height - boardTop),
        (safeBottom - cap.bottom - 4) / boardHeight,
      )
    const x = centerX()
    const y = Math.max(
      safeTop + (safeBottom - safeTop - height * scale) / 2,
      overlap ? cap.bottom + 4 - boardTop * scale : 0,
    )
    const hudRight = overlap && y < cap.bottom ? Math.min(width, (cap.left - 8 - x) / scale) : width
    return { w, h, width, height, scale, x, y, ratio, hudRight }
  }
  // 比较胶囊左侧和下方能容纳的最大舞台，优先保持画面居中。
  const fit = (r: number, t: number) => Math.min((r - left) / width, (bottom - t) / height)
  let r = right,
    t = top
  if (cap.bottom + 5 > top && cap.left - 5 < right) {
    if (fit(cap.left - 5, top) > fit(right, cap.bottom + 5)) r = cap.left - 5
    else t = cap.bottom + 5
  }
  const scale = fit(r, t)
  const x = Math.max(left, Math.min(r - width * scale, (w - width * scale) / 2))
  const y = Math.max(t, Math.min(bottom - height * scale, (h - height * scale) / 2))
  return { w, h, width, height, scale, x, y, ratio, hudRight: width }
}
export type Layout = ReturnType<typeof layout>
export function local(view: Layout, touch: Touch): Point {
  return { x: (touch.clientX - view.x) / view.scale, y: (touch.clientY - view.y) / view.scale }
}

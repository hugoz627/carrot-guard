import type { Cell, Point, Portal, PropSpec } from '../types'
export const gridWidth = 16,
  gridHeight = 7
export const boardWidth = gridWidth * 100,
  boardHeight = gridHeight * 100,
  boardTop = 86,
  battleHeight = boardTop + boardHeight + 38
export const key = (x: number, y: number) => y * gridWidth + x
export const center = (p: Point | PropSpec): Point =>
  'w' in p ? { x: p.x + (p.w - 1) / 2, y: p.y + (p.h - 1) / 2 } : p
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const contains = (p: PropSpec, x: number, y: number) =>
  x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h
export function expand(route: Cell[], portals: Portal[] = []) {
  const cells: Point[] = []
  let [x, y] = route[0]
  cells.push({ x, y })
  for (const [tx, ty] of route.slice(1)) {
    if (portals.some(([[a, b], [c, d]]) => x === a && y === b && tx === c && ty === d)) {
      x = tx
      y = ty
      cells.push({ x, y })
      continue
    }
    if (x !== tx && y !== ty) throw Error('Diagonal route')
    while (x !== tx || y !== ty) {
      x += Math.sign(tx - x)
      y += Math.sign(ty - y)
      cells.push({ x, y })
    }
  }
  return cells
}
export function position(path: Point[], distance: number) {
  const i = Math.min(Math.floor(distance), path.length - 1)
  const a = path[i],
    b = path[i + 1] ?? a
  if (dist(a, b) > 1) return { ...a }
  return { x: a.x + (b.x - a.x) * (distance - i), y: a.y + (b.y - a.y) * (distance - i) }
}

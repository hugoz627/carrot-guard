import { ink, Pen } from '../game/render/ink'
import { paths, solidIcon, type Icon } from '../game/render/icons'
import type { Point } from '../game/types'

const colors = {
  cream: ['#fff9db', '#ffe3a3', '#df9b4e'],
  green: ['#dcff86', '#97df4c', '#559733'],
  orange: ['#ffed92', '#ffb73e', '#ed642a'],
  blue: ['#c2f6ff', '#69cff9', '#3993c5'],
  muted: ['#ede7d6', '#cac3b0', '#9e9185'],
}
type Tint = keyof typeof colors
// 按钮绘制和命中均以中心与宽高为准。弹窗绘制前清空下层热区。
export type Hit = Point & { w: number; h: number; id: string; disabled: boolean }
export function contains(hit: Pick<Hit, 'x' | 'y' | 'w' | 'h'>, point: Point) {
  return Math.abs(point.x - hit.x) <= hit.w / 2 && Math.abs(point.y - hit.y) <= hit.h / 2
}
export function symbol(p: Pen, icon: Icon, x: number, y: number, size: number, color = ink) {
  p.group(x - size / 2, y - size / 2, size / 32, () =>
    p.path(paths[icon], solidIcon(icon) ? color : undefined, color, 3.2),
  )
}
export function coin(p: Pen, x: number, y: number, r: number) {
  p.oval(x, y, r, r, p.gradient(y - r, 2 * r, '#fff797', '#ffc22e'), '#95521b', 2.5)
  p.star(x, y, r * 0.76, '#ef9324', '#bb661f', 1)
}
export class UI {
  hits: Hit[] = []
  constructor(public p: Pen) {}
  panel(x: number, y: number, w: number, h: number, r = 28, tint: Tint = 'cream') {
    const p = this.p,
      left = x - w / 2,
      top = y - h / 2,
      palette = colors[tint]
    p.rect(left, top + 6, w, h, r, '#44221748')
    p.rect(left, top, w, h, r, palette[2], ink, 5)
    p.rect(
      left + 3,
      top + 3,
      w - 6,
      h - 13,
      r - 4,
      p.gradient(top, h, palette[0], palette[1]),
      '#ffffffa3',
      3,
    )
  }
  button(
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    tint: Tint = 'cream',
    disabled = false,
    dim = disabled,
  ) {
    this.hits.push({ id, x, y, w, h, disabled })
    this.panel(x, y, w, h, Math.min(29, h / 2, w / 2), dim ? 'muted' : tint)
  }
  text(
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    size: number,
    tint: Tint = 'cream',
    disabled = false,
    icon?: Icon,
  ) {
    this.button(id, x, y, w, h, tint, disabled)
    const color = disabled ? '#786b62' : ink
    if (icon)
      symbol(
        this.p,
        icon,
        x - Math.min((text.length * size) / 2 + 9, w / 2 - size * 1.35),
        y - 3,
        size * 1.06,
        color,
      )
    this.p.label(text, x + (icon ? size * 0.68 : 0), y - 2, size, color)
  }
  icon(id: string, x: number, y: number, size: number, icon: Icon, tint: Tint = 'cream') {
    this.button(id, x, y, size, size, tint)
    symbol(this.p, icon, x, y - 4, size * 0.56)
  }
}

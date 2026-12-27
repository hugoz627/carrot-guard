export type Paint = string | CanvasGradient
export const ink = '#553833'
export const font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif'
export const tau = Math.PI * 2
// 缓存重复绘制的插画指令。弹道中有连续变化的浮点数，不能无限积累。
type Stroke = (c: CanvasRenderingContext2D) => void
const paths = new Map<string, Stroke[]>()

// 将 SVG 的端点、半径与方向转换为单位圆上的起止角，再用画布变换恢复椭圆。
function arc(
  x: number,
  y: number,
  rx: number,
  ry: number,
  degrees: number,
  large: number,
  sweep: number,
  u: number,
  v: number,
): Stroke {
  if (!rx || !ry || (x === u && y === v)) return (c) => c.lineTo(u, v)
  const angle = (degrees * Math.PI) / 180,
    cos = Math.cos(angle),
    sin = Math.sin(angle)
  const dx = ((x - u) * cos + (y - v) * sin) / 2,
    dy = ((y - v) * cos - (x - u) * sin) / 2
  const scale = Math.max(1, Math.hypot(dx / rx, dy / ry))
  rx = Math.abs(rx) * scale
  ry = Math.abs(ry) * scale
  const a = dx / rx,
    b = dy / ry
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / (a * a + b * b) - 1))
  const cx = factor * b,
    cy = -factor * a
  const start = Math.atan2(b - cy, a - cx),
    end = Math.atan2(-b - cy, -a - cx)
  return (c) => {
    c.save()
    c.translate((x + u) / 2, (y + v) / 2)
    c.rotate(angle)
    c.scale(rx, ry)
    c.arc(cx, cy, 1, start, end, !sweep)
    c.restore()
  }
}

function parse(d: string) {
  const tokens = d.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[^\s,]/g) ?? []
  const steps: Stroke[] = []
  let i = 0,
    command = '',
    previous = '',
    x = 0,
    y = 0,
    startX = 0,
    startY = 0,
    controlX = 0,
    controlY = 0
  function number() {
    const value = Number(tokens[i++])
    if (!Number.isFinite(value)) throw Error('Invalid path: ' + d)
    return value
  }
  while (i < tokens.length) {
    if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++]
    const op = command.toUpperCase(),
      relative = command !== op
    const nextX = () => number() + (relative ? x : 0)
    const nextY = () => number() + (relative ? y : 0)
    if (op === 'Z') {
      steps.push((c) => c.closePath())
      x = startX
      y = startY
      command = ''
    } else if (op === 'C' || op === 'S') {
      const reflect = previous === 'S' || previous === 'C'
      const a = op === 'C' ? nextX() : reflect ? 2 * x - controlX : x
      const b = op === 'C' ? nextY() : reflect ? 2 * y - controlY : y
      const e = nextX(),
        f = nextY(),
        u = nextX(),
        v = nextY()
      steps.push((c) => c.bezierCurveTo(a, b, e, f, u, v))
      controlX = e
      controlY = f
      x = u
      y = v
    } else if (op === 'Q' || op === 'T') {
      const reflect = previous === 'T' || previous === 'Q'
      const a = op === 'Q' ? nextX() : reflect ? 2 * x - controlX : x
      const b = op === 'Q' ? nextY() : reflect ? 2 * y - controlY : y
      const u = nextX(),
        v = nextY()
      steps.push((c) => c.quadraticCurveTo(a, b, u, v))
      controlX = a
      controlY = b
      x = u
      y = v
    } else if (op === 'A') {
      const rx = number(),
        ry = number(),
        rotation = number(),
        large = number(),
        sweep = number()
      const u = nextX(),
        v = nextY()
      steps.push(arc(x, y, rx, ry, rotation, large, sweep, u, v))
      x = u
      y = v
    } else if (op === 'M' || op === 'L' || op === 'H' || op === 'V') {
      const u = op === 'V' ? x : nextX(),
        v = op === 'H' ? y : nextY()
      if (op === 'M') {
        steps.push((c) => c.moveTo(u, v))
        startX = u
        startY = v
        command = relative ? 'l' : 'L'
      } else steps.push((c) => c.lineTo(u, v))
      x = u
      y = v
    } else throw Error('Unsupported path: ' + d)
    previous = op
  }
  if (paths.size < 512) paths.set(d, steps)
  return steps
}

export class Pen {
  constructor(public c: CanvasRenderingContext2D) {
    c.lineJoin = 'round'
    c.lineCap = 'round'
  }
  group(x: number, y: number, s: number, draw: () => void, angle = 0) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.rotate(angle)
    draw()
    c.restore()
  }
  gradient(y: number, h: number, ...colors: string[]) {
    const g = this.c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  private shade(fill?: Paint, line?: Paint, w = 3) {
    const c = this.c
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.lineWidth = w
      c.strokeStyle = line
      c.stroke()
    }
  }
  oval(x: number, y: number, a: number, b: number, fill: Paint, line?: Paint, w = 3, angle = 0) {
    const c = this.c
    c.beginPath()
    if (typeof c.ellipse === 'function') c.ellipse(x, y, a, b, angle, 0, tau)
    else {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(a, b)
      c.arc(0, 0, 1, 0, tau)
      c.restore()
    }
    this.shade(fill, line, w)
  }
  rect(x: number, y: number, a: number, b: number, r: number, fill: Paint, line?: Paint, w = 3) {
    const c = this.c
    c.beginPath()
    // 微信开发者工具的部分画布只接受半径序列，单元素数组表示四角等圆。
    if (typeof c.roundRect === 'function') c.roundRect(x, y, a, b, [r])
    else {
      const u = x + a,
        v = y + b
      r = Math.max(0, Math.min(r, a / 2, b / 2))
      c.moveTo(x + r, y)
      c.arcTo(u, y, u, v, r)
      c.arcTo(u, v, x, v, r)
      c.arcTo(x, v, x, y, r)
      c.arcTo(x, y, u, y, r)
      c.closePath()
    }
    this.shade(fill, line, w)
  }
  path(d: string, fill?: Paint, line?: Paint, w = 3) {
    this.c.beginPath()
    for (const step of paths.get(d) ?? parse(d)) step(this.c)
    this.shade(fill, line, w)
  }
  line(d: string, color: Paint = ink, w = 3) {
    this.path(d, undefined, color, w)
  }
  star(x: number, y: number, r: number, fill: Paint, line?: Paint, w = 2, n = 5, inner = 0.6) {
    const p = this.c
    p.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const angle = (i * Math.PI) / n - Math.PI / 2,
        len = i % 2 === 0 ? r : r * inner
      const u = x + Math.cos(angle) * len,
        v = y + Math.sin(angle) * len
      if (i) p.lineTo(u, v)
      else p.moveTo(u, v)
    }
    p.closePath()
    this.shade(fill, line, w)
  }
  label(text: string, x: number, y: number, size: number, fill: Paint, line?: Paint, w = 4) {
    const c = this.c
    c.font = '900 ' + size + 'px ' + font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (line) {
      c.lineWidth = w
      c.strokeStyle = line
      c.strokeText(text, x, y)
    }
    c.fillStyle = fill
    c.fillText(text, x, y)
  }
  shadow(y = 32, rx = 34) {
    this.oval(1, y, rx, rx * 0.29, '#32432b38')
  }
}
export function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

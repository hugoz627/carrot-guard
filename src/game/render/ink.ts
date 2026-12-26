export type Paint = string | CanvasGradient
export const ink = '#553833'
export const font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif'
export const tau = Math.PI * 2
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
  shade(shape: Path2D, fill?: Paint, line?: Paint, w = 3) {
    const c = this.c
    if (fill) {
      c.fillStyle = fill
      c.fill(shape)
    }
    if (line) {
      c.lineWidth = w
      c.strokeStyle = line
      c.stroke(shape)
    }
  }
  oval(x: number, y: number, a: number, b: number, fill: Paint, line?: Paint, w = 3, angle = 0) {
    const p = new Path2D()
    p.ellipse(x, y, a, b, angle, 0, tau)
    this.shade(p, fill, line, w)
  }
  rect(x: number, y: number, a: number, b: number, r: number, fill: Paint, line?: Paint, w = 3) {
    const p = new Path2D()
    p.roundRect(x, y, a, b, r)
    this.shade(p, fill, line, w)
  }
  path(d: string, fill?: Paint, line?: Paint, w = 3) {
    this.shade(new Path2D(d), fill, line, w)
  }
  line(d: string, color: Paint = ink, w = 3) {
    this.path(d, undefined, color, w)
  }
  star(x: number, y: number, r: number, fill: Paint, line?: Paint, w = 2, n = 5, inner = 0.6) {
    const p = new Path2D()
    for (let i = 0; i < n * 2; i++) {
      const angle = (i * Math.PI) / n - Math.PI / 2,
        len = i % 2 === 0 ? r : r * inner
      p.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    }
    p.closePath()
    this.shade(p, fill, line, w)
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

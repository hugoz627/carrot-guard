import type { Cue } from '../types'
import type { Save } from '../engine/save'

const effects: Record<Cue, number[]> = {
  pop: [555, 775],
  burst: [1850, 920, 381],
  heal: [659, 988],
  rain: [740, 988, 1320, 1480, 1976],
  drain: [1440],
  warning: [165, 220, 165],
  cast: [147, 98, 73],
  warp: [660, 1320, 880],
  build: [300, 490, 650],
  upgrade: [440, 660, 880, 1108],
  sell: [720, 580, 330],
  shoot: [570],
  ice: [1244, 1660, 1480],
  boom: [122, 77, 49],
  kill: [840, 530],
  bite: [294, 220, 146],
  break: [220, 148, 980],
  discover: [660, 880, 990, 1320, 1760],
  win: [523, 659, 784, 1046, 988, 1175, 1568],
  lose: [392, 349, 294, 220, 196],
  boss: [110, 110, 146, 98],
}
export class Sound {
  private ctx?: AudioContext
  private music?: GainNode
  private beat = 0
  private next = 0
  private lastShot = -1
  constructor(private save: Save) {}
  unlock() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.music = this.ctx.createGain()
      this.music.connect(this.ctx.destination)
      window.setInterval(() => this.schedule(), 60)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }
  private play(
    f: number,
    when: number,
    length: number,
    volume: number,
    type: OscillatorType,
    bend: number,
    music = false,
  ) {
    const ctx = this.ctx!,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(f, when)
    osc.frequency.exponentialRampToValueAtTime(f * bend, when + length)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length)
    osc.connect(gain)
    gain.connect(music ? this.music! : ctx.destination)
    osc.start(when)
    osc.stop(when + length + 0.01)
  }
  cue(cue: Cue) {
    if (!this.ctx || !this.save.sfx) return
    const now = this.ctx.currentTime,
      shot = ['shoot', 'ice', 'boom'].includes(cue)
    if (shot && now - this.lastShot < 0.085) return
    if (shot) this.lastShot = now
    const long = ['win', 'lose', 'boss', 'discover'].includes(cue)
    effects[cue].forEach((f, i) =>
      this.play(
        f,
        now + i * (long ? 0.12 : 0.048),
        long ? 0.42 : shot ? 0.13 : 0.2,
        shot ? 0.037 : 0.064,
        cue === 'boom' || cue === 'boss' ? 'triangle' : 'sine',
        cue === 'shoot' ? 0.19 : cue === 'boom' ? 0.4 : 1,
      ),
    )
  }
  private schedule() {
    const c = this.ctx!
    this.music!.gain.value = this.save.music ? 1 : 0
    if (!this.save.music || c.state !== 'running') return
    if (this.next < c.currentTime) this.next = c.currentTime + 0.01
    // 原创八小节旋律，三角波拨弦和轻柔低音错开落点。
    const tune = [
      4, 7, 9, -1, 7, 4, 2, -1, 0, 4, 5, 9, -1, 5, 4, 2, 0, -1, 2, 7, 4, 2, 0, -1, 2, 5, 7, 11, 9, -1, 7,
      2, 4, 7, 12, 9, -1, 7, 4, -1, 5, -1, 9, 12, 14, 12, 9, 5, 4, 2, 4, 7, 9, -1, 4, 2, 7, 5, 2, -1, 0,
      -1, -1, -1,
    ]
    while (this.next < c.currentTime + 0.16) {
      const i = this.beat++ % tune.length,
        n = tune[i],
        root = [0, 5, -3, -5, 0, 5, -3, -5][Math.floor(i / 8)]
      if (n >= 0) this.play(392 * 2 ** (n / 12), this.next, 0.35, 0.027, 'triangle', 1, true)
      if (i % 4 === 0)
        this.play(98 * 2 ** ((root + (i % 8 ? 7 : 0)) / 12), this.next, 0.51, 0.046, 'sine', 1, true)
      if (i % 4 === 2)
        this.play(196 * 2 ** ((root + 7) / 12), this.next, 0.22, 0.027, 'triangle', 1, true)
      this.next += 0.215
    }
  }
}

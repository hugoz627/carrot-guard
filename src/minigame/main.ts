import { Game } from './game'
import type { WeChat } from './platform'

declare const wx: WeChat
const game = new Game(wx)
function run(now: number) {
  game.frame(Number.isFinite(now) ? now : Date.now())
  requestAnimationFrame(run)
}
requestAnimationFrame(run)

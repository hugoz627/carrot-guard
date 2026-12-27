import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const options = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : existsSync(chromium.executablePath())
    ? {}
    : { channel: 'chrome' }
const browser = await chromium.launch(options)
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 418 },
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.route('**/*', (route) => {
    errors.push(route.request().url())
    return route.abort()
  })
  // 只有测试宿主负责展示画布、标牌与胶囊。运行的游戏脚本就是交付的离线产物。
  await page.setContent(`<style>
    body{margin:0;background:#342831;color:#fff8cd;text-align:center;font:bold 14px/28px sans-serif}
    canvas{display:block;width:844px;height:390px}
    aside{position:absolute;top:36px;left:708px;width:88px;height:32px;border-radius:20px;background:#201927ad;color:white;font:bold 16px/32px sans-serif;box-shadow:inset 0 0 0 1px #fff8}
    </style>模拟 wx 环境　 ·　 844 × 390　 ·　 右上角为胶囊避让示意<aside>•••　│　◎</aside>`)
  await page.evaluate(() => {
    const listeners = {},
      store = new Map(),
      labels = new Map()
    let screen,
      frame,
      now = 0
    window.Path2D = undefined
    window.requestAnimationFrame = (fn) => {
      frame = fn
    }
    const info = {
      windowWidth: 844,
      windowHeight: 390,
      pixelRatio: 2,
      safeArea: { left: 47, top: 0, right: 797, bottom: 369 },
    }
    window.wx = {
      createCanvas() {
        const c = document.createElement('canvas'),
          ctx = c.getContext('2d')
        ctx.roundRect = ctx.ellipse = undefined
        if (!screen) {
          screen = c
          document.body.append(c)
        }
        const get = c.getContext.bind(c)
        c.getContext = (type) => {
          c.labels.clear()
          return get(type)
        }
        const copy = ctx.drawImage.bind(ctx)
        c.labels = new Map()
        ctx.drawImage = (canvas, ...args) => {
          for (const [key, pt] of canvas.labels) labels.set(key, pt)
          copy(canvas, ...args)
        }
        const draw = ctx.fillText.bind(ctx)
        ctx.fillText = (text, x, y, ...rest) => {
          const pt = ctx.getTransform().transformPoint({ x, y })
          ;(c === screen ? labels : c.labels).set(text, [pt.x / 2, pt.y / 2])
          if (x === 66 && y === 1) window.coins = Number(text)
          draw(text, x, y, ...rest)
        }
        return c
      },
      getWindowInfo: () => info,
      getMenuButtonBoundingClientRect: () => ({ left: 708, top: 8, right: 796, bottom: 40 }),
      getStorageSync: (key) => store.get(key),
      setStorageSync: (key, value) => store.set(key, value),
    }
    for (const key of [
      'TouchStart',
      'TouchMove',
      'TouchEnd',
      'TouchCancel',
      'WindowResize',
      'Hide',
      'Show',
      'AudioInterruptionBegin',
      'AudioInterruptionEnd',
    ])
      wx['on' + key] = (fn) => (listeners[key] = fn)
    function tap(x, y) {
      const touch = { identifier: 1, clientX: x, clientY: y }
      labels.clear()
      listeners.TouchStart({ touches: [touch] })
      listeners.TouchMove({ touches: [touch] })
      listeners.TouchEnd({ touches: [], changedTouches: [touch] })
    }
    // 从实际绘制的文本取按钮中心；无文字的按钮和格子按这台模拟设备的逻辑像素定位。
    function press(text) {
      if (!labels.has(text))
        throw Error('Missing ' + text + ' in ' + Array.from(labels.keys()).join(' '))
      tap(...labels.get(text))
    }
    function step(n = 1) {
      for (let i = 0; i < n; i++) {
        labels.clear()
        frame((now += 120))
      }
    }
    function wait(check) {
      for (let i = 0; i < 2600 && !check(); i++) step()
      if (!check()) throw Error('Timeout at ' + [...labels.keys()].join(' '))
    }
    function board(x, y) {
      const scale = 369 / 824
      tap(422 + (x - 800) * scale, 44 + (y - 86) * scale)
    }
    function cell(x, y) {
      board(50 + x * 100, 136 + y * 100)
    }
    function deploy(plan) {
      for (const [x, y, name, ...costs] of plan) {
        for (const [i, cost] of costs.entries()) {
          wait(() => coins >= cost)
          const before = coins
          cell(x, y)
          press(i ? '升级' : name)
          if (coins !== before - cost) throw Error('Cost mismatch at ' + [x, y, name, i])
        }
      }
    }
    // 丢弃当前画布与回调，只保留模拟的本地存储，然后重跑入口。
    function resetHost() {
      screen.remove()
      screen = frame = undefined
      labels.clear()
      for (const key of Object.keys(listeners)) delete listeners[key]
    }
    Object.assign(window, { step, tap, press, board, cell, deploy, wait, labels, store, resetHost })
  })
  await page.addScriptTag({ path: 'minigame/game.js' })
  const shot = async (name) => {
    await page.screenshot({ path: 'docs/screens/wx-' + name + '.png' })
    console.log('Simulated wx screenshot', name)
  }
  await shot('home')
  await page.evaluate(() => press('萝卜装扮 · 金萝卜 0/16'))
  await shot('wardrobe')
  await page.evaluate(() => {
    tap(657, 79)
    press('冒险图鉴')
  })
  await shot('guide')
  await page.evaluate(() => {
    press('怪物')
    press('下一页')
    press('下一页')
  })
  await shot('monsters')
  await page.evaluate(() => press('地形与机关'))
  await shot('terrain')
  await page.evaluate(() => {
    tap(657, 43)
    press('开始冒险')
  })
  await shot('levels')
  await page.evaluate(() => {
    press('解锁全部关卡（试玩模式）')
    press('萝卜装扮 · 金萝卜 0/16')
    press('星空皇冠')
    press('1-1 新手菜园')
    board(1300, 41)
    cell(4, 2)
  })
  await shot('wheel')
  await page.evaluate(() => {
    press('太阳花')
    step(9)
    cell(4, 2)
  })
  await shot('upgrade')
  await page.evaluate(() => {
    press('升级')
    cell(15, 6)
  })
  await shot('edge')
  await page.evaluate(() => {
    board(1380, 41)
    press('1×')
    step()
    deploy([
      [4, 2, '太阳花', 150, 175, 235],
      [2, 3, '火箭', 200, 240],
      [11, 3, '火箭', 200, 240],
    ])
    wait(() => labels.has('守卫成功！'))
    if (!labels.has('道具全清') || !labels.has('金萝卜')) throw Error('Missing medal')
  })
  await shot('victory')
  await page.evaluate(() => {
    press('重新挑战')
    press('1×')
    wait(() => labels.has('萝卜被吃掉了'))
  })
  await shot('defeat')
  await page.evaluate(() => {
    press('选关')
    press('星空秘境')
    press('4-4 星夜终局战')
    press('1×')
    step()
    deploy([
      [3, 2, '船锚', 175, 210, 265],
      [11, 2, '闪电', 165, 185, 235],
      [12, 4, '火箭', 200, 240, 310],
      [10, 3, '毒雾', 130, 160, 215],
      [11, 4, '冰星', 125, 155, 190],
      [10, 4, '火箭', 200, 240, 310],
      [6, 5, '火箭', 200, 240, 310],
      [12, 2, '火箭', 200, 240],
    ])
    wait(() => labels.has('星盾将启 · 幽灵来袭'))
  })
  await shot('boss')
  const save = await page.evaluate(() => {
    wait(() => labels.has('守卫成功！'))
    if (labels.has('下一关')) throw Error('Unexpected level')
    return JSON.parse(store.get('carrot-guard.v1'))
  })
  for (const id of ['1-1', '4-4']) assert.deepEqual(save.medals[id], { gold: true, clear: true })
  assert.equal(save.outfit, 'crown')
  await page.evaluate(() => resetHost())
  await page.addScriptTag({ path: 'minigame/game.js' })
  await page.evaluate(() => {
    if (!labels.has('萝卜装扮 · 金萝卜 2/16')) throw Error('Missing progress after reload')
    press('开始冒险')
    if (!labels.has('金萝卜') || !labels.has('全清') || labels.has('通过前一关解锁'))
      throw Error('Missing save after reload')
  })
  await shot('reload')
  assert.deepEqual(errors, [])
  console.log('Simulated wx passed: 0 requests, 0 errors')
} finally {
  await browser.close()
}

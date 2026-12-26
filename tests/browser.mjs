import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const dir = 'docs/screens'
await mkdir(dir, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = server.resolvedUrls.local[0]
const options = process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : existsSync(chromium.executablePath())
    ? {}
    : { channel: 'chrome' }
const failures = [],
  external = [],
  shots = []
let browser
try {
  browser = await chromium.launch(options)
  console.log('Browser', browser.version())
  for (const [width, height] of [
    [1280, 800],
    [844, 390],
    [390, 844],
  ]) {
    const touch = width !== 1280
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 2 : 1,
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => failures.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(msg.text())
    })
    await page.route('**/*', (route) => {
      const req = route.request().url()
      if (new URL(req).origin !== new URL(url).origin) {
        external.push(req)
        return route.abort()
      }
      return route.continue()
    })
    // 桌面用浏览器虚拟时钟压缩等待，触屏场景按真实时间运行。
    if (!touch) {
      await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
      await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
    }
    const step = async (n = 1) => {
      if (touch) await page.waitForTimeout(n * 100)
      else for (let i = 0; i < n; i++) await page.clock.fastForward(100)
    }
    const button = (id) => page.locator('[data-do="' + id + '"]:visible').last()
    const click = async (id) => {
      if (touch) await button(id).tap()
      else await button(id).click()
    }
    const text = (selector) => page.locator(selector).textContent()
    const money = async () => Number(await text('#money'))
    const cell = async (x, y) => {
      const box = await page.locator('#battle').boundingBox()
      const a = box.x + (box.width * (x + 0.5)) / 12,
        b = box.y + (box.height * (y + 0.5)) / 7
      if (touch) await page.touchscreen.tap(a, b)
      else await page.mouse.click(a, b)
    }
    const shot = async (name) => {
      const issues = await page.evaluate(() => {
        const bad = []
        if (document.documentElement.scrollWidth > innerWidth) bad.push('overflow')
        for (const el of document.querySelectorAll('button,#battle,#rotate,#hint,.book,.result')) {
          const box = el.getBoundingClientRect()
          if (!box.width) continue
          if (
            box.x < -0.55 ||
            box.right > innerWidth + 0.55 ||
            box.top < -0.55 ||
            box.bottom > innerHeight + 0.55 ||
            el.scrollWidth > el.clientWidth + 2
          )
            bad.push(el.outerHTML.slice(0, 125))
        }
        return bad
      })
      assert.deepEqual(issues, [], name)
      await page.screenshot({ path: dir + '/' + name + '.png', animations: 'disabled' })
      shots.push(name)
      console.log('Screenshot', name)
    }
    const build = async (x, y, k) => {
      await cell(x, y)
      await click('build-' + k)
      await step()
    }
    const upgrade = async (x, y) => {
      await cell(x, y)
      await click('upgrade')
      await step()
    }
    await page.goto(url)
    await step()
    if (!touch) {
      await shot('home')
      await click('music')
      await click('sfx')
      assert.equal(await page.locator('.muted').count(), 2)
      await click('music')
      await click('sfx')
      await click('guide')
      assert.equal(await page.locator('.entry').count(), 7)
      await shot('guide')
      await click('enemies')
      assert.equal(await page.locator('.entry').count(), 6)
      await click('close')
    }
    await click('levels')
    assert.equal(await button('level-1').isDisabled(), true)
    if (!touch) await shot('levels')
    await click('level-0')
    await step()
    if (touch) {
      await click('pause')
      await cell(4, 2)
      if (width === 844) await shot('mobile-landscape')
      else {
        assert.ok(await page.locator('#rotate').isVisible())
        await shot('mobile-portrait')
      }
      await click('build-sunflower')
      await step()
      assert.equal(await money(), 270)
      await cell(4, 2)
      assert.ok(await button('upgrade').isVisible())
      await page.close()
      console.log('Touch passed', width, height)
      continue
    }
    await click('pause')
    await step()
    for (const [x, y] of [
      [2, 0],
      [3, 2],
      [8, 4],
      [11, 6],
    ]) {
      await cell(x, y)
      const boxes = await page
        .locator('#menu button')
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()))
      assert.equal(boxes.length, 7)
      for (const [i, r] of boxes.entries()) {
        assert.ok(r.left >= 0 && r.top >= 100 && r.bottom <= height && r.right <= width)
        for (const a of boxes.slice(i + 1))
          assert.ok(a.bottom <= r.top || a.top >= r.bottom || a.left >= r.right || a.right <= r.left)
      }
      await cell(x, y)
    }
    await build(4, 2, 'sunflower')
    assert.equal(await money(), 270)
    await build(3, 2, 'bottle')
    await upgrade(3, 2)
    assert.equal(await money(), 90)
    await cell(3, 2)
    await click('sell')
    await step()
    assert.equal(await money(), 234)
    await cell(7, 4)
    await cell(5, 2)
    assert.match(await text('#hint'), /已锁定/)
    await step(15)
    assert.equal(await money(), 234)
    await click('pause')
    await click('speed')
    assert.equal(await button('speed').textContent(), '2×')
    await step(18)
    assert.equal(await money(), 270)
    await cell(5, 2)
    assert.ok(await button('sell').isVisible())
    assert.match(await button('sell').textContent(), /64/)
    await cell(5, 2)
    await upgrade(4, 2)
    await click('start')
    await step(19)
    await shot('garden')
    // 依赖正常击杀和拆道具的金币补充火力。
    const invest = async (cost, fn) => {
      for (let checks = 0; checks < 85 && (await money()) < cost; checks++) await step(6)
      assert.ok((await money()) >= cost, 'insufficient coins ' + cost)
      await fn()
    }
    await invest(235, () => upgrade(4, 2))
    await invest(200, () => build(2, 3, 'rocket'))
    await invest(240, () => upgrade(2, 3))
    await invest(200, () => build(8, 3, 'rocket'))
    await invest(240, () => upgrade(8, 3))
    for (let i = 0; i < 100 && !(await page.locator('.result').count()); i++) await step(9)
    assert.match(await text('.result'), /守卫成功/)
    assert.match(await text('.result'), /金萝卜/)
    assert.match(await text('.result'), /道具全清/)
    await shot('victory')
    await click('restart')
    await step()
    assert.equal(await money(), 420)
    await click('start')
    await click('speed')
    for (let i = 0; i < 75 && !(await page.locator('.result').count()); i++) await step(8)
    assert.match(await text('.result'), /萝卜被吃掉了/)
    await shot('defeat')
    await click('restart')
    await step()
    assert.equal(await text('#hp'), '10')
    await click('back')
    assert.equal(await button('level-1').isDisabled(), false)
    await click('trial')
    await click('frost')
    await click('level-4')
    await click('pause')
    await build(6, 2, 'sunflower')
    await upgrade(6, 2)
    await click('pause')
    await step()
    await click('start')
    await step(38)
    // 怪物与地形分层，检测两条入口道路上都出现了怪物像素。
    assert.deepEqual(
      await page.locator('#battle').evaluate((c) =>
        [1, 5].map((row) => {
          const ctx = c.getContext('2d')
          const data = ctx.getImageData(
            c.width / 12,
            (row * c.height) / 7,
            c.width / 5,
            c.height / 7,
          ).data
          let n = 0
          for (let i = 3; i < data.length; i += 4) if (data[i] === 255) n++
          return n > 500
        }),
      ),
      [true, true],
    )
    await shot('frost')
    await click('back')
    await click('garden')
    await click('level-2')
    await click('speed')
    await build(3, 2, 'sunflower')
    await upgrade(3, 2)
    await invest(235, () => upgrade(3, 2))
    await invest(200, () => build(6, 2, 'rocket'))
    await invest(240, () => upgrade(6, 2))
    await invest(310, () => upgrade(6, 2))
    await invest(140, () => build(5, 2, 'star'))
    await invest(180, () => upgrade(5, 2))
    await invest(220, () => upgrade(5, 2))
    await invest(125, () => build(8, 5, 'snowflake'))
    await invest(155, () => upgrade(8, 5))
    await invest(190, () => upgrade(8, 5))
    await invest(200, () => build(9, 4, 'rocket'))
    for (let n = 0; n < 200 && !(await text('#banner')); n++) await step(5)
    assert.match(await text('#banner'), /巨兽来袭/)
    assert.ok(await page.locator('#boss b').isVisible())
    await step(10)
    await shot('boss')
    for (let n = 0; n < 60 && !(await page.locator('.result').count()); n++) await step(8)
    assert.match(await text('.result'), /守卫成功/)
    await page.reload()
    await step()
    await click('levels')
    assert.equal(await button('trial').getAttribute('aria-pressed'), 'true')
    await click('trial')
    assert.equal(await button('level-1').isDisabled(), false)
    assert.match(await button('level-0').textContent(), /金萝卜/)
    await page.close()
    console.log('Desktop passed')
  }
  assert.deepEqual(external, [])
  assert.deepEqual(failures, [])
  console.log(
    'Passed: 3 viewports,',
    shots.length,
    'screenshots, 0 external requests, 0 console errors, 0 page errors',
  )
} finally {
  if (failures.length || external.length) console.error({ failures, external })
  await browser?.close()
  await server.close()
}

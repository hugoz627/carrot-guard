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
    [1280, 720],
    [844, 390],
    [390, 844],
  ]) {
    const gridWidth = 16,
      gridHeight = 7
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
      const a = box.x + (box.width * (x + 0.5)) / gridWidth,
        b = box.y + (box.height * (y + 0.5)) / gridHeight
      if (touch) await page.touchscreen.tap(a, b)
      else await page.mouse.click(a, b)
    }
    const shot = async (name) => {
      const issues = await page.evaluate(() => {
        const bad = []
        if (document.documentElement.scrollWidth > innerWidth) bad.push('overflow')
        const board = document.querySelector('#battle')?.getBoundingClientRect()
        if (board) {
          const stage = document.querySelector('#stage'),
            hud = document.querySelector('.hud'),
            bar = document.querySelector('.notices')
          if (
            stage.offsetWidth !== 1600 ||
            hud.offsetHeight !== 86 ||
            bar.offsetHeight !== 38 ||
            Math.abs(board.width / board.height - 16 / 7) > 0.001 ||
            Math.abs(hud.getBoundingClientRect().bottom - board.top) > 0.6 ||
            Math.abs(bar.getBoundingClientRect().top - board.bottom) > 0.6
          )
            bad.push('battle geometry')
          if (innerWidth === 844 && board.width < 750) bad.push('undersized board')
          for (const el of document.querySelectorAll('#menu button')) {
            const r = el.getBoundingClientRect()
            if (
              r.left < board.left ||
              r.right > board.right ||
              r.top < board.top ||
              r.bottom > board.bottom
            )
              bad.push('outside board')
          }
          for (const el of document.querySelectorAll('.hud button,.notices')) {
            const r = el.getBoundingClientRect()
            if (r.top < board.bottom - 0.5 && r.bottom > board.top + 0.5)
              bad.push(el.outerHTML.slice(0, 125))
          }
        }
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
    // 旧存档特意缺少装扮和 1-4，用于检查旧版进度迁移。
    await page.evaluate(() =>
      localStorage.setItem(
        'carrot-guard.v1',
        JSON.stringify({
          music: false,
          sfx: false,
          trial: false,
          medals: {
            '1-3': { gold: true, clear: false },
            '2-1': { gold: true, clear: true },
            '2-2': { gold: true, clear: true },
          },
        }),
      ),
    )
    await page.reload()
    await step()
    assert.equal(await page.locator('.muted').count(), 2)
    assert.match(await text('.dress'), /3\/16/)
    await click('dress')
    assert.ok(await button('wear-crown').isDisabled())
    if (!touch) await shot('wardrobe')
    await click('wear-straw')
    await step()
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem('carrot-guard.v1')).outfit),
      'straw',
    )
    await click('music')
    await click('sfx')
    if (!touch) {
      await shot('home')
      await click('music')
      await click('sfx')
      assert.equal(await page.locator('.muted').count(), 2)
      await click('music')
      await click('sfx')
    }
    await click('guide')
    assert.equal(await page.locator('.entry').count(), 11)
    if (!touch) await shot('guide')
    await click('enemies')
    assert.equal(await page.locator('.entry').count(), 15)
    if (!touch) await shot('monsters')
    if (width === 390) {
      await shot('mobile-guide')
      await page.locator('.entry').last().scrollIntoViewIfNeeded()
      await shot('mobile-guide-boss')
    }
    await click('terrain')
    assert.equal(await page.locator('.entry').count(), 5)
    if (!touch) await shot('terrain')
    await click('close')
    await click('levels')
    assert.equal(await button('level-1').isDisabled(), true)
    if (!touch) await shot('levels')
    await click('frost')
    assert.match(await button('level-4').textContent(), /金萝卜/)
    await click('trial')
    await click('dress')
    await click('wear-captain')
    for (const [i, k] of ['garden', 'frost', 'bay', 'cosmos'].entries()) {
      await click(k)
      assert.equal(await page.locator('[data-map]').count(), 4)
      assert.ok(
        await page.locator('[data-map]').evaluateAll((maps) =>
          maps.every((c) => {
            const box = c.getBoundingClientRect()
            return (
              c.width / c.height === 16 / 7 &&
              Math.abs(box.width / box.height - 16 / 7) < 0.005 &&
              c.getContext('2d').getImageData(c.width - 1, c.height - 1, 1, 1).data[3] === 255
            )
          }),
        ),
      )
      assert.ok(await button('level-' + (i * 4 + 3)).isEnabled())
      if (!touch) await shot('levels-' + k)
      if (width === 390 && k === 'cosmos') await shot('mobile-levels')
    }
    await click('bay')
    await click('level-8')
    await click('pause')
    await cell(4, 3)
    assert.deepEqual(
      await page.locator('#menu button').evaluateAll((nodes) => nodes.map((el) => el.dataset.do)),
      ['build-bottle', 'build-sunflower', 'build-anchor', 'build-slime', 'build-magnet', 'build-rocket'],
    )
    if (touch) await shot(width === 844 ? 'mobile-landscape' : 'mobile-portrait')
    else {
      await page.setViewportSize({ width: 1024, height: 768 })
      await page.waitForFunction(() => document.querySelector('#scene').width === 1024, undefined, {
        polling: 20,
      })
      await shot('tablet')
      await page.setViewportSize({ width, height })
      await page.waitForFunction(() => document.querySelector('#scene').width === 1280, undefined, {
        polling: 20,
      })
    }
    await click('build-anchor')
    await step()
    assert.equal(await money(), 335)
    await cell(2, 3)
    await click('pause')
    await step()
    await click('start')
    await step(7)
    await click('guard')
    await step()
    assert.ok(await button('guard').isDisabled())
    await click('freeze')
    await step()
    assert.ok(await button('freeze').isDisabled())
    if (!touch) await shot('bay')
    await step(24)
    await cell(2, 3)
    assert.match(await button('sell').textContent(), /132/)
    await click('back')
    await click('cosmos')
    await click('dress')
    await click('wear-crown')
    await click('level-13')
    await click('start')
    await step(8)
    if (!touch) {
      await shot('portal')
      await step(101)
      // 第一个泡泡怪速度 1.05，约十一秒已穿过星门到达另一侧。
      const arrived = await page.locator('#battle').evaluate((c) => {
        const data = c
          .getContext('2d')
          .getImageData((9 * c.width) / 16, (3 * c.height) / 7, c.width / 16, (2 * c.height) / 7).data
        return data.filter((v, i) => i % 4 === 3 && v === 255).length
      })
      assert.ok(arrived > 600)
    }
    await build(3, 2, 'poison')
    await click('back')
    await click('garden')
    await click('trial')
    await click('dress')
    await click('wear-straw')
    await click('level-0')
    await step()
    if (touch) {
      await click('pause')
      await cell(4, 2)
      if (width === 390) {
        assert.ok(await page.locator('#rotate').isVisible())
        await shot('mobile-garden')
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
      [11, 4],
      [gridWidth - 1, gridHeight - 1],
    ]) {
      await cell(x, y)
      const boxes = await page
        .locator('#menu button')
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()))
      assert.equal(boxes.length, 7)
      const board = await page.locator('#battle').boundingBox()
      for (const [i, r] of boxes.entries()) {
        assert.ok(
          r.left >= board.x &&
            r.top >= board.y &&
            r.bottom <= board.y + board.height &&
            r.right <= board.x + board.width,
        )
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
    await cell(8, 4)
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
      for (let checks = 0; checks < 160 && (await money()) < cost; checks++) await step(6)
      assert.ok((await money()) >= cost, 'insufficient coins ' + cost)
      await fn()
    }
    await invest(235, () => upgrade(4, 2))
    await invest(200, () => build(2, 3, 'rocket'))
    await invest(240, () => upgrade(2, 3))
    await invest(200, () => build(11, 3, 'rocket'))
    await invest(240, () => upgrade(11, 3))
    for (let i = 0; i < 150 && !(await page.locator('.result').count()); i++) await step(9)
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
    await click('level-5')
    await click('pause')
    await build(7, 2, 'sunflower')
    await upgrade(7, 2)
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
            c.width / 16,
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
    await click('level-3')
    await click('start')
    await step(31)
    await shot('maze')
    await build(3, 3, 'lightning')
    await shot('lightning')
    await click('back')
    await click('frost')
    await click('level-7')
    await click('start')
    await step(34)
    await shot('aurora')
    await click('restart')
    const deploy = async (orders) => {
      await click('speed')
      for (const [x, y, k, costs] of orders) {
        if (k) await invest(costs[0], () => build(x, y, k))
        for (const cost of costs.slice(1)) await invest(cost, () => upgrade(x, y))
      }
    }
    const waitForBoss = async (name) => {
      for (let n = 0; n < 620 && !(await text('#boss')); n++) await step(4)
      assert.match(await text('#boss'), name)
    }
    await deploy([
      [4, 3, 'lightning', [165, 185, 235]],
      [9, 4, 'rocket', [200, 240, 310]],
      [3, 2, null, [0, 180, 220]],
      [7, 3, 'poison', [130, 160, 215]],
      [4, 2, 'snowflake', [125, 155, 190]],
      [12, 3, 'rocket', [200, 240, 310]],
    ])
    await waitForBoss(/霜原巨兽/)
    await step(20)
    await shot('frost-boss')
    await click('back')
    await click('bay')
    await click('dress')
    await click('wear-captain')
    await click('level-11')
    await deploy([
      [4, 2, 'anchor', [175, 210, 265]],
      [7, 4, 'lightning', [165, 185, 235]],
      [11, 3, 'rocket', [200, 240, 310]],
      [4, 4, 'poison', [130, 160, 215]],
      [7, 3, 'snowflake', [125, 155, 190]],
      [12, 3, 'rocket', [200, 240, 310]],
      [3, 2, 'magnet', [115, 145, 195]],
    ])
    await waitForBoss(/章鱼船长/)
    await step(27)
    await shot('captain')
    await click('back')
    await click('garden')
    await click('level-2')
    await click('speed')
    await build(3, 2, 'sunflower')
    await upgrade(3, 2)
    await invest(235, () => upgrade(3, 2))
    await invest(200, () => build(8, 2, 'rocket'))
    await invest(240, () => upgrade(8, 2))
    await invest(310, () => upgrade(8, 2))
    await invest(140, () => build(6, 2, 'star'))
    await invest(180, () => upgrade(6, 2))
    await invest(220, () => upgrade(6, 2))
    await invest(125, () => build(11, 5, 'snowflake'))
    await invest(155, () => upgrade(11, 5))
    await invest(190, () => upgrade(11, 5))
    await invest(200, () => build(12, 4, 'rocket'))
    for (let n = 0; n < 200 && !(await text('#banner')); n++) await step(5)
    assert.match(await text('#banner'), /巨兽来袭/)
    assert.ok(await page.locator('#boss b').isVisible())
    await step(10)
    await shot('boss')
    for (let i = 0; i < 15 && !/重踏/.test(await text('#banner')); i++) await step()
    assert.match(await text('#banner'), /重踏/)
    for (let i = 0; i < 10 && /重踏/.test(await text('#banner')); i++) await step()
    await step(2)
    assert.match(await text('#banner'), /摇醒/)
    await shot('stun')
    await cell(3, 2)
    assert.equal(await button('sell').count(), 0)
    await cell(3, 2)
    assert.ok(await button('sell').isVisible())
    await cell(3, 2)
    for (let n = 0; n < 60 && !(await page.locator('.result').count()); n++) await step(8)
    assert.match(await text('.result'), /守卫成功/)
    await click('back')
    await click('cosmos')
    await click('dress')
    await click('wear-crown')
    await click('level-14')
    await click('start')
    await step(25)
    await shot('crossing')
    await click('back')
    await click('level-15')
    await shot('cosmos')
    await deploy([
      [3, 2, 'anchor', [175, 210, 265]],
      [11, 2, 'lightning', [165, 185, 235]],
      [12, 4, 'rocket', [200, 240, 310]],
      [10, 3, 'poison', [130, 160, 215]],
      [11, 4, 'snowflake', [125, 155, 190]],
      [10, 4, 'rocket', [200, 240, 310]],
      [6, 5, 'rocket', [200, 240, 310]],
      [12, 2, 'rocket', [200, 240]],
    ])
    await waitForBoss(/暗影魔像/)
    for (let n = 0; n < 72 && !/星盾/.test(await text('#banner')); n++) await step()
    assert.match(await text('#banner'), /星盾/)
    await shot('golem-warning')
    await step(10)
    await shot('golem')
    for (let i = 0; i < 150 && !(await page.locator('.result').count()); i++) await step(6)
    assert.match(await text('.result'), /守卫成功/)
    assert.match(await text('.result'), /金萝卜/)
    assert.match(await text('.result'), /道具全清/)
    await shot('final')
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
    'Passed: 4 viewports,',
    shots.length,
    'screenshots, 0 external requests, 0 console errors, 0 page errors',
  )
} finally {
  if (failures.length || external.length) console.error({ failures, external })
  await browser?.close()
  await server.close()
}

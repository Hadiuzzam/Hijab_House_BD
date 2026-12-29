import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 2,
    hasTouch: true,
  })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.lcp = 0
    new PerformanceObserver((list) => {
      window.lcp = list.getEntries().at(-1).startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 70,
    downloadThroughput: (4 * 1024 * 1024) / 8,
    uploadThroughput: (1 * 1024 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 })
  const reviewUrl = process.env.HH_TEST_URL || 'http://127.0.0.1:5173'
  await page.goto(`${reviewUrl}/`)
  await page.locator('.hero-image img').waitFor()
  await page.waitForFunction(
    () =>
      document.querySelector('.hero-image img').complete &&
      document.querySelector('.hero-image img').naturalWidth > 0,
  )
  await page.waitForTimeout(1200)
  const perf = await page.evaluate(() => ({
    lcpMs: Math.round(window.lcp),
    fcpMs: Math.round(
      performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
    ),
    requests: performance.getEntriesByType('resource').length,
    transferredKB: Math.round(
      performance
        .getEntriesByType('resource')
        .reduce((total, resource) => total + resource.transferSize, 0) / 1024,
    ),
  }))
  console.log(`${reviewUrl}, cold cache, 4 Mbps / 70 ms / 2× CPU:`, perf)
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await page.goto(`${reviewUrl}/shop`)
  await page.locator('.product-card').first().waitFor()
  while (
    await page.getByRole('button', { name: 'Load more products' }).count()
  ) {
    const before = await page.locator('.product-card').count()
    await page.getByRole('button', { name: 'Load more products' }).click()
    await page.waitForFunction(
      (count) => document.querySelectorAll('.product-card').length > count,
      before,
    )
  }
  const scroll = await page.evaluate(
    () =>
      new Promise((resolve) => {
        window.scrollTo(0, 0)
        let start,
          previous,
          frames = 0,
          longest = 0
        const tick = (time) => {
          start ??= time
          if (previous !== undefined)
            longest = Math.max(longest, time - previous)
          previous = time
          frames++
          const fraction = Math.min(1, (time - start) / 2000)
          window.scrollTo(
            0,
            fraction * (document.documentElement.scrollHeight - innerHeight),
          )
          if (fraction < 1) requestAnimationFrame(tick)
          else
            resolve({
              frames,
              longestFrameMs: Math.round(longest),
              products: document.querySelectorAll('.product-card').length,
            })
        }
        requestAnimationFrame(tick)
      }),
  )
  console.log('52-product scroll, 2s animation:', scroll)
  assert.equal(scroll.products, 52)
  const production = await browser.newPage()
  const network = []
  production.on('request', (request) => network.push(request.url()))
  await production.goto('http://127.0.0.1:4173/')
  await production
    .getByRole('heading', { name: 'Our collection is being prepared' })
    .waitFor()
  assert.equal(await production.locator('.product-card').count(), 0)
  await production.goto('http://127.0.0.1:4173/shop')
  await production.getByRole('heading', { name: 'No products found' }).waitFor()
  await production.goto('http://127.0.0.1:4173/product/sample-1')
  await production
    .getByRole('heading', { name: 'Product unavailable' })
    .waitFor()
  await production.goto('http://127.0.0.1:4173/checkout')
  await production
    .getByText(/Online checkout is currently unavailable/)
    .waitFor()
  assert(
    !network.some((url) => /\/(?:dev|thumb-|fabric-|hero-|catalog-)/.test(url)),
  )
  assert(network.every((url) => url.startsWith('http://127.0.0.1:4173')))
  console.log(
    'PASS: production home, shop, fixture detail rejection, unavailable checkout, no fixture asset or external network requests.',
  )
} finally {
  await browser.close()
}

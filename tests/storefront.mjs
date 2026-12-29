import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.HH_TEST_URL || 'http://127.0.0.1:5173'
const executablePath =
  process.env.HH_CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({ executablePath, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = [],
  failures = [],
  external = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => {
  if (message.type() === 'error')
    errors.push(`${message.text()} ${message.location().url}`)
})
page.on('requestfailed', (request) => {
  if (request.failure()?.errorText !== 'net::ERR_ABORTED')
    failures.push(request.url())
})
page.on('request', (request) => {
  if (!request.url().startsWith(base) && !request.url().startsWith('data:'))
    external.push(request.url())
})
const assertLayout = async () =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    `Horizontal overflow at ${page.viewportSize().width}`,
  )
const go = async (path) => {
  await page.goto(`${base}${path}`)
  await page.locator('main h1').first().waitFor()
}

try {
  await go('/')
  await page.locator('.product-card').first().waitFor()
  await page.locator('.hero-image img').waitFor()
  assert.equal(await page.locator('.category-card').count(), 4)
  assert.equal(
    await page.locator('.hero-image img').getAttribute('fetchpriority'),
    'high',
  )
  assert.equal(
    await page.locator('.product-media img').first().getAttribute('loading'),
    'eager',
  )
  assert((await page.locator('.product-media img[loading=lazy]').count()) > 0)
  await page.screenshot({ path: 'test-results/home-desktop.png' })
  await assertLayout()
  await go('/shop')
  await page.locator('.product-card').first().waitFor()
  assert.equal(await page.locator('.product-card').count(), 12)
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
  assert.equal(await page.locator('.product-card').count(), 52)
  await page.locator('.product-card').last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.product-card img')]
      .filter(
        (img) =>
          img.getBoundingClientRect().top < innerHeight &&
          img.getBoundingClientRect().bottom > 0,
      )
      .every((img) => img.complete && img.naturalWidth > 0),
  )
  await assertLayout()
  await page.getByRole('button', { name: 'Kuchi Hijab', exact: true }).click()
  await page.waitForFunction(
    () =>
      document.querySelector('.results-count')?.textContent === '13 products',
  )
  await page.getByRole('textbox', { name: 'Filter products' }).fill('maroon')
  await page.waitForFunction(
    () =>
      document.querySelector('.results-count')?.textContent === '4 products',
  )
  await page
    .getByRole('textbox', { name: 'Filter products' })
    .fill('not-a-product')
  await page.getByRole('heading', { name: 'No products found' }).waitFor()
  await go('/shop?q=হিজাব')
  await page.locator('.product-card').first().waitFor()
  await go('/product/sample-1')
  await page.getByRole('button', { name: 'View image 2' }).click()
  assert.match(
    await page.locator('.gallery-main img').getAttribute('alt'),
    /view 2/,
  )
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('link', { name: 'Shopping bag, 2 items' }).click()
  await page.getByText('৳780', { exact: true }).first().waitFor()
  await page.reload()
  await page.getByRole('link', { name: 'Shopping bag, 2 items' }).waitFor()
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByText('৳1,170', { exact: true }).first().waitFor()
  await page.getByRole('link', { name: 'Proceed to checkout' }).click()
  await page.getByRole('button', { name: 'Validate test checkout' }).click()
  await page.getByText('Enter a valid Bangladesh mobile number.').waitFor()
  await page.getByLabel('Full name').fill('Test Customer')
  await page.getByLabel('Mobile number').fill('01700000000')
  await page.getByLabel('Delivery address').fill('Local test address only')
  await page.getByLabel('Delivery area').selectOption('dhaka')
  await page.getByText('৳1,230', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Validate test checkout' }).click()
  await page.getByRole('heading', { name: 'Test checkout complete' }).waitFor()
  assert(
    !(await page.evaluate(() => JSON.stringify(localStorage))).includes(
      'Test Customer',
    ),
  )
  await go('/cart')
  await page.getByRole('button', { name: /Remove/ }).click()
  await page.getByRole('heading', { name: 'Your bag is empty' }).waitFor()
  await go('/contact')
  assert.equal(
    await page.getByRole('button', { name: 'Currently unavailable' }).count(),
    4,
  )
  await go('/product/missing')
  await page.getByRole('heading', { name: 'Product unavailable' }).waitFor()
  await go('/bad-route')
  await page.getByRole('heading', { name: 'Page not found' }).waitFor()
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of [
      '/',
      '/shop',
      '/product/sample-4',
      '/cart',
      '/checkout',
      '/contact',
    ]) {
      await go(route)
      if (route === '/') await page.locator('.product-card').first().waitFor()
      if (route === '/shop')
        await page.locator('.product-card').first().waitFor()
      await assertLayout()
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await go('/')
  await page.locator('.hero-image img').waitFor()
  await page.screenshot({ path: 'test-results/home-mobile.png' })
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page
    .locator('.mobile-nav')
    .getByRole('link', { name: 'Shop All' })
    .click()
  await page.getByRole('heading', { name: 'All Products' }).waitFor()
  await page.getByRole('button', { name: 'Toggle search' }).click()
  await page
    .locator('.mobile-search')
    .getByRole('textbox', { name: 'Search products' })
    .fill('taupe')
  await page
    .locator('.mobile-search')
    .getByRole('button', { name: 'Search', exact: true })
    .click()
  await page.waitForFunction(
    () => new URLSearchParams(location.search).get('q') === 'taupe',
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [])
  assert.deepEqual(external, [])
  console.log(
    'PASS: all customer routes, 52 products, search/filter, gallery, cart persistence/totals/removal, checkout validation and privacy, contact state, five viewport widths, mobile menu/search, no console or failed requests or external requests.',
  )
} finally {
  await browser.close()
}

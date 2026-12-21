import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { setup, url } from '@nuxt/test-utils/e2e'
import { chromium } from 'playwright'
import { describe, expect, it, onTestFinished } from 'vitest'

// Offline equivalent of Fathom's synchronous URL selection. Set FATHOM_SCRIPT
// to a local copy of https://cdn.usefathom.com/script.js to run the real SDK.
const offlineScript = `
  const attributes = document.currentScript.dataset
  window.fathom = {
    trackPageview(options) {
      const canonical = document.querySelector('link[rel="canonical"][href]')
      const href = attributes.canonical === 'false' ? location.href : canonical?.href
      const target = new URL(options?.url || href || location.href, location.href)
      const q = new URLSearchParams({ h: target.protocol + '//' + target.hostname, p: target.pathname })
      new Image().src = 'https://analytics.invalid/view?' + q
    }
  }
  if (attributes.auto !== 'false') window.fathom.trackPageview()
`

async function openPage(path = '/') {
  const script = process.env.FATHOM_SCRIPT ? await readFile(process.env.FATHOM_SCRIPT, 'utf8') : offlineScript
  const browser = await chromium.launch()
  onTestFinished(() => browser.close())
  const page = await browser.newPage({ serviceWorkers: 'block' })
  const views: string[] = []
  const origin = new URL(url('/')).origin
  await page.route('**/*', (route) => {
    const target = new URL(route.request().url())
    if (target.origin === origin) return route.continue()
    if (target.pathname === '/script.js') return route.fulfill({ body: script, contentType: 'application/javascript' })
    const q = target.searchParams
    // Departure beacons also include the previous path.
    if (q.has('h') && q.has('p') && !q.has('dp')) views.push(`${q.get('h')}${q.get('p')}`)
    return route.fulfill({ status: 204 })
  })
  await page.goto(url(path))
  await expect.poll(() => views.length).toBe(1)
  const click = async (href: string) => {
    await page.locator(`a[href="${href}"]`).click()
    await page.waitForURL(url(href))
  }
  return { page, views, click }
}

describe('client navigation', async () => {
  await setup({ rootDir: fileURLToPath(new URL('./fixtures/navigation', import.meta.url)) })

  it('sends the destination canonical URL once per path', async () => {
    const { page, views, click } = await openPage()
    const paths = ['/smakk/', '/', '/resume/', '/', '/alias/']
    for (const [i, path] of paths.entries()) {
      await click(path)
      await expect.poll(() => views.length).toBe(i + 2)
    }
    expect(views).toEqual(['/', '/smakk/', '/', '/resume/', '/', '/preferred/'].map(path => `https://example.org${path}`))
    await page.goBack()
    await expect.poll(() => views[6]).toBe('https://example.org/')
    await page.goForward()
    await expect.poll(() => views[7]).toBe('https://example.org/preferred/')
    for (const path of ['/plain/', '/bare/']) {
      await click(path)
      await expect.poll(() => views.at(-1)).toBe(`http://127.0.0.1${path}`)
    }
    expect(views).toHaveLength(10)
  }, 30000)

  it('ignores query and hash changes and respects canonical: false', async () => {
    const { views, click } = await openPage('/?mode=browser')
    await click('/?q=1')
    await click('/#section')
    await click('/alias/')
    await expect.poll(() => views).toEqual(['http://127.0.0.1/', 'http://127.0.0.1/alias/'])
  })

  it('tracks reactive app-level canonicals without page transitions', async () => {
    const { views, click } = await openPage('/global/')
    expect(views).toEqual(['https://example.org/global/global/'])
    await click('/plain/')
    await expect.poll(() => views[1]).toBe('https://example.org/global/plain/')
    await click('/bare/')
    await expect.poll(() => views[2]).toBe('https://example.org/global/bare/')
  })

  it('keeps rendered views when navigating again during a leave transition', async () => {
    const { page, views } = await openPage()
    for (const path of ['/smakk/', '/resume/']) {
      await page.locator(`a[href="${path}"]`).evaluate(el => (el as HTMLAnchorElement).click())
      await page.locator(`link[href="https://example.org${path}"]`).waitFor({ state: 'attached' })
    }
    await expect.poll(() => views).toEqual(['https://example.org/', 'https://example.org/smakk/', 'https://example.org/resume/'])
  })

  it('leaves navigation to the caller in manual mode', async () => {
    const { page, views, click } = await openPage('/?mode=manual')
    await click('/smakk/')
    await page.locator('link[href="https://example.org/smakk/"]').waitFor({ state: 'attached' })
    await page.waitForLoadState('networkidle')
    expect(views).toEqual(['https://example.org/'])
  })
})

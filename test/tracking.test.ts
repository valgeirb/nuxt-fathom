import { beforeEach, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import { load, trackPageview, trackEvent } from 'fathom-client'
import plugin from '../src/runtime/plugin.client'
import { useFathom } from '../src/runtime/composables/useFathom'
import type { ModuleOptions } from '../src/runtime/types'

let route: { path: string }
let fathom: ModuleOptions

vi.mock('fathom-client')
vi.mock('#app', () => ({ defineNuxtPlugin: (setup: unknown) => setup }))
vi.mock('#imports', async () => ({
  watch: (await import('vue')).watch,
  useRoute: () => route,
  useRuntimeConfig: () => ({ public: { fathom } }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  route = reactive({ path: '/' })
  fathom = { siteId: 'TEST', config: { auto: false } }
})

it('skips initialization and navigation tracking without a site ID', async () => {
  fathom.siteId = ''
  await plugin({} as Parameters<typeof plugin>[0])
  route.path = '/about'
  await nextTick()
  expect(load).not.toHaveBeenCalled()
  expect(trackPageview).not.toHaveBeenCalled()
})

it('passes load options through and tracks each path change once', async () => {
  await plugin({ vueApp: { config: { globalProperties: {} } } } as Parameters<typeof plugin>[0])
  expect(load).toHaveBeenCalledWith('TEST', { auto: false })
  expect(trackPageview).not.toHaveBeenCalled()
  route.path = '/about'
  await nextTick()
  expect(trackPageview).toHaveBeenCalledTimes(1)
})

it('allows explicit pageviews and events in manual mode', async () => {
  fathom.config = { manual: true, auto: false }
  await plugin({} as Parameters<typeof plugin>[0])
  expect(load).toHaveBeenCalledOnce()
  route.path = '/about'
  await nextTick()
  expect(trackPageview).not.toHaveBeenCalled()
  const api = useFathom()
  api.trackPageview()
  api.trackEvent('Purchase', { _value: 500 })
  expect(trackPageview).toHaveBeenCalledOnce()
  expect(trackEvent).toHaveBeenCalledWith('Purchase', { _value: 500 })
})

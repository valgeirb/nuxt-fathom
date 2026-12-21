export default defineNuxtConfig({
  modules: ['../../../src/module'],
  fathom: { siteId: 'TESTSITE' },
  devtools: { enabled: false },
  nitro: { prerender: { routes: ['/'] } },
})

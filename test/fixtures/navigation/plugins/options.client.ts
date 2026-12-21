import { defineNuxtPlugin, useRuntimeConfig } from '#app'

export default defineNuxtPlugin({
  enforce: 'pre',
  setup() {
    const mode = new URLSearchParams(location.search).get('mode')
    const fathom = useRuntimeConfig().public.fathom as { config: object }
    if (mode === 'browser') fathom.config = { canonical: false }
    if (mode === 'manual') fathom.config = { manual: true }
  },
})

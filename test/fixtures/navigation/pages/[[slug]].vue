<script setup lang="ts">
import { useHead, useRoute } from '#imports'
defineOptions({ name: 'NavigationPage' })
const path = useRoute().path
if (path === '/alias/' && import.meta.client) await fetch('/data.json')
if (!['/global/', '/plain/', '/bare/'].includes(path)) {
  const href = 'https://example.org' + (path === '/alias/' ? '/preferred/' : path)
  useHead({ link: [{ rel: 'canonical', href }] })
}
</script>

<template>
  <main>{{ path }}</main>
</template>

<script setup lang="ts">
import { useHead, useRoute } from '#imports'

const route = useRoute()
const reactiveHead = route.path === '/global/'
if (reactiveHead) {
  useHead(() => ({ link: [{ rel: 'canonical', href: `https://example.org/global${route.path}` }] }))
}
</script>

<template>
  <div>
    <NuxtLink v-for="path in ['/', '/smakk/', '/resume/', '/alias/', '/plain/', '/bare/', '/?q=1', '/#section']" :key="path" :to="path">{{ path }}</NuxtLink>
    <NuxtPage :transition="reactiveHead ? false : { name: 'page', mode: 'out-in' }" />
  </div>
</template>

<style>
.page-leave-active { transition: opacity 0.1s; }
.page-leave-to { opacity: 0; }
</style>

<template>
  <div>basic</div>
</template>

<script setup>
import { useFathom } from '#imports'

const { isTrackingEnabled } = useFathom()
if (import.meta.server && isTrackingEnabled() !== undefined) {
  throw new Error('Fathom must be inactive during SSR')
}
</script>

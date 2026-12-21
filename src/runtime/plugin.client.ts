import { defineNuxtPlugin } from "#app";
import { useRuntimeConfig, useRoute, watch } from "#imports";
import type { injectHead } from "#imports";
import { load } from "fathom-client";
import type { ModuleOptions } from "./types";
import { useFathom } from "./composables/useFathom";

function canonicalHref() {
  return document.querySelector<HTMLLinkElement>('link[rel="canonical"][href]')?.href;
}

export default defineNuxtPlugin((nuxtApp) => {
  const {
    fathom: { siteId, config },
  } = useRuntimeConfig().public as {
    fathom: ModuleOptions;
  };

  if (!siteId) return;

  load(siteId, config);

  if (config?.manual) return;

  const { trackPageview } = useFathom();
  const route = useRoute();

  watch(
    () => route.path,
    async (_, __, onCleanup) => {
      // Nuxt can install Unhead lazily. Older Nuxt versions also expose $head.
      const head = nuxtApp.vueApp.config.globalProperties.$head as
        ReturnType<typeof injectHead> | undefined;
      if (config?.canonical === false || !head?.hooks) {
        trackPageview();
        return;
      }

      // Nuxt can retain the outgoing link until leave completes. A replacement
      // is safe to read immediately, even during the animation.
      const transition = nuxtApp["~transitionPromise"];
      let outgoing = transition && canonicalHref();
      let pending = true;
      const unhook = head.hooks.hook("dom:rendered", () => {
        if (!outgoing || canonicalHref() !== outgoing) finish();
      });

      function cancel() {
        if (!pending) return;
        pending = false;
        unhook();
      }
      function finish() {
        if (!pending) return;
        cancel();
        trackPageview();
      }
      onCleanup(cancel);

      if (outgoing) {
        await transition;
        outgoing = undefined;
      }
      // page:finish can schedule a render; a clean head won't emit another one.
      if (!head.dirty) finish();
    },
    { flush: "post" }
  );
});

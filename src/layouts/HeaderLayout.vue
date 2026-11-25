<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import SvgDefs from '@/assets/svg/SvgDefs.vue'
import SplashLoader from '@/components/SplashLoader.vue'
import SidebarNav from '@/components/SidebarNav.vue'
import TopBar from '@/components/TopBar.vue'
import ToastNotification from '@/components/ToastNotification.vue'
import WordDialog from '@/components/WordDialog.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import {
  setRouterInstance,
  showView,
  initAppLoader,
  handleVisibilityChange,
  handlePageHide
} from '@/data/store.js'

const router = useRouter()
setRouterInstance(router)

onMounted(() => {
  initAppLoader()
  const hashView = {
    '#vocabulario': 'vocabulary',
    '#hablar': 'speak',
    '#abecedario': 'alphabet',
    '#guia': 'guide',
    '#traductor': 'translator'
  }[location.hash]
  if (hashView) {
    showView(hashView, true)
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
  window.addEventListener('pagehide', handlePageHide)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('pagehide', handlePageHide)
})
</script>

<template>
  <SvgDefs />
  <SplashLoader />
  <SidebarNav />
  <main>
    <TopBar />
    <router-view />
    <footer class="page-footer">
      <span>seña. <span>Tecnología que nos acerca.</span></span>
      <span>Herramienta educativa experimental de LSM · Procesamiento local</span>
    </footer>
  </main>
  <ToastNotification />
  <WordDialog />
  <ConfirmDialog />
</template>

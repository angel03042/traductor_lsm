<script setup>
import { onBeforeUnmount } from 'vue';
import CameraCard from '@/components/CameraCard.vue';
import TranslationCard from '@/components/TranslationCard.vue';
import TipsSection from '@/components/TipsSection.vue';
import { state, stopCamera } from '@/data/store.js';

onBeforeUnmount(() => {
  if (state.streamActive || state.starting) {
    stopCamera();
  }
});
</script>

<template>
  <section id="translator-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">UNA NUEVA FORMA DE ENTENDERNOS</div>
        <h1>Tus señas, en palabras<span>.</span></h1>
        <p>Enciende tu cámara y dale texto a lo que quieres decir.</p>
      </div>
      <span class="language-pill">LSM <svg><use href="#i-arrow"/></svg> Español</span>
    </div>
    <div class="workspace-grid">
      <CameraCard />
      <TranslationCard />
    </div>
    <TipsSection />
  </section>
</template>

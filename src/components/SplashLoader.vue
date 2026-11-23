<script setup>
import { ref, watch } from 'vue';
import { state } from '@/data/store.js';

const splashOrbitRef = ref(null);
const orbitDockStyle = ref({});

watch(
  () => state.splashDocking,
  docking => {
    if (!docking) {
      orbitDockStyle.value = {};
      return;
    }
    const sourceEl = splashOrbitRef.value;
    const targetEl = document.getElementById('target-camera-orbit');
    if (!sourceEl || !targetEl) return;

    const sourceRect = sourceEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    if (targetRect.width === 0 || targetRect.height === 0) return;

    const dx = (targetRect.left + targetRect.width / 2) - (sourceRect.left + sourceRect.width / 2);
    const dy = (targetRect.top + targetRect.height / 2) - (sourceRect.top + sourceRect.height / 2);
    const scale = targetRect.width / sourceRect.width;

    orbitDockStyle.value = {
      transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`
    };
  }
);
</script>

<template>
  <div
    v-if="state.appLoading"
    class="splash-loader"
    :class="{ 'is-docking': state.splashDocking }"
    role="status"
    aria-live="polite"
    aria-label="Cargando Seña"
  >
    <div class="splash-backdrop"></div>

    <div class="splash-top splash-fade-item">
      <div class="camera-status on splash-badge">
        <span></span>
        <span>Iniciando entorno</span>
      </div>
      <div class="viewport-tag splash-tag">LSM <span>·</span> ESP</div>
    </div>

    <div class="viewfinder splash-viewfinder splash-fade-item" aria-hidden="true">
      <i></i><i></i><i></i><i></i>
    </div>

    <div class="splash-content">
      <div
        ref="splashOrbitRef"
        class="camera-orbit splash-orbit"
        :style="orbitDockStyle"
      >
        <svg class="signing-hand-svg splash-hand-svg" viewBox="0 0 24 24" aria-hidden="true">
          <g class="signing-hand">
            <path class="hand-palm" d="M20 14.5v.5c0 4-3 7-7 7-3 0-5-2-7-5" />
            <path class="hand-thumb" d="M6 17l-3-4a1.6 1.6 0 0 1 2.5-2L8 14v-2" />
            <path class="hand-finger f-index" d="M8 12V5a1.5 1.5 0 0 1 3 0v6" />
            <path class="hand-finger f-middle" d="M11 11V3a1.5 1.5 0 0 1 3 0v8" />
            <path class="hand-finger f-ring" d="M14 11V5a1.5 1.5 0 0 1 3 0v7" />
            <path class="hand-finger f-pinky" d="M17 12V8a1.5 1.5 0 0 1 3 0v7" />
          </g>
        </svg>
        <span class="orbit-dot one"></span>
        <span class="orbit-dot two"></span>
        <span class="orbit-dot three"></span>
      </div>

      <div class="splash-info splash-fade-item">
        <div class="splash-brand">
          seña<span class="brand-dot">.</span>
        </div>
        <h2 class="splash-title">Todo empieza con una seña.</h2>
        <p class="splash-subtitle">{{ state.loadingStageText }}</p>

        <div class="splash-progress-track">
          <span
            class="splash-progress-bar"
            :style="{ width: state.loadingProgress + '%' }"
          ></span>
        </div>

        <span class="camera-privacy splash-privacy">
          <svg><use href="#i-lock"/></svg> Procesamiento local en tu dispositivo
        </span>
      </div>
    </div>
  </div>
</template>

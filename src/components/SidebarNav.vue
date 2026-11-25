<script setup>
import { state, readyCount, isDevEnv, showView, setCreatorMode } from '@/data/store.js';
</script>

<template>
  <aside class="sidebar">
    <a class="brand" href="/" aria-label="Seña, inicio" @click.prevent="showView('translator')">
      <span class="brand-icon">
        <svg class="brand-hand-svg" viewBox="0 0 24 24" aria-hidden="true">
          <g class="brand-signing-hand">
            <path class="hand-palm" d="M20 14.5v.5c0 4-3 7-7 7-3 0-5-2-7-5" />
            <path class="brand-thumb" d="M6 17l-3-4a1.6 1.6 0 0 1 2.5-2L8 14v-2" />
            <path class="brand-finger bf-index" d="M8 12V5a1.5 1.5 0 0 1 3 0v6" />
            <path class="brand-finger bf-middle" d="M11 11V3a1.5 1.5 0 0 1 3 0v8" />
            <path class="brand-finger bf-ring" d="M14 11V5a1.5 1.5 0 0 1 3 0v7" />
            <path class="brand-finger bf-pinky" d="M17 12V8a1.5 1.5 0 0 1 3 0v7" />
          </g>
        </svg>
      </span>
      <span class="brand-word" aria-hidden="true">
        <span class="brand-char" style="--i: 0">s</span><span class="brand-char" style="--i: 1">e</span><span class="brand-char" style="--i: 2">ñ</span><span class="brand-char" style="--i: 3">a</span><span class="brand-dot">.</span>
      </span>
    </a>
    <div class="brand-caption">CONECTAMOS CON PALABRAS</div>
    <p class="nav-label">{{ state.creatorMode ? 'ESTUDIO CREADOR' : 'TU ESPACIO' }}</p>
    <nav aria-label="Navegación principal">
      <button
        class="nav-item"
        :class="{ active: state.currentView === 'translator' }"
        data-view="translator"
        :aria-current="state.currentView === 'translator' ? 'page' : undefined"
        @click="showView('translator')"
      >
        <svg><use href="#i-camera"/></svg> Traductor <span class="nav-dot"></span>
      </button>
      <button
        class="nav-item"
        :class="{ active: state.currentView === 'speak' }"
        data-view="speak"
        :aria-current="state.currentView === 'speak' ? 'page' : undefined"
        @click="showView('speak')"
      >
        <svg><use href="#i-person"/></svg> Español → LSM
      </button>
      <button
        v-if="state.creatorMode"
        class="nav-item"
        :class="{ active: state.currentView === 'vocabulary' }"
        data-view="vocabulary"
        :aria-current="state.currentView === 'vocabulary' ? 'page' : undefined"
        @click="showView('vocabulary')"
      >
        <svg><use href="#i-book"/></svg> Mi vocabulario <span id="nav-count" class="count">{{ readyCount }}</span>
      </button>
      <button
        class="nav-item"
        :class="{ active: state.currentView === 'alphabet' }"
        data-view="alphabet"
        :aria-current="state.currentView === 'alphabet' ? 'page' : undefined"
        @click="showView('alphabet')"
      >
        <svg><use href="#i-alphabet"/></svg> Abecedario LSM
      </button>
      <button
        class="nav-item"
        :class="{ active: state.currentView === 'guide' }"
        data-view="guide"
        :aria-current="state.currentView === 'guide' ? 'page' : undefined"
        @click="showView('guide')"
      >
        <svg><use href="#i-help"/></svg> Guía de uso
      </button>
    </nav>
    <div class="sidebar-note">
      <div class="tiny-flower">✳</div>
      <h3>Cada seña cuenta.</h3>
      <p>Un paso más hacia una comunicación sin barreras.</p>
      <span>HECHO PARA CONECTAR</span>
    </div>
    <div class="sidebar-footer">
      <template v-if="state.creatorMode">
        <button
          type="button"
          class="creator-mode-toggle active"
          @click="setCreatorMode(false)"
          title="Volver a la vista pública para visitantes"
        >
          <span class="status-dot"></span> Modo creador · Ver público
        </button>
      </template>
      <template v-else-if="isDevEnv">
        <button
          type="button"
          class="creator-mode-toggle"
          @click="setCreatorMode(true)"
          title="Abrir herramientas de entrenamiento y vocabulario"
        >
          <span class="status-dot"></span> Modo público · Entrar creador
        </button>
      </template>
      <template v-else>
        <span class="status-dot"></span> Traductor abierto <span>v0.1</span>
      </template>
    </div>
  </aside>
</template>

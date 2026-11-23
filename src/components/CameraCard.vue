<script setup>
import { ref, onMounted } from 'vue';
import {
  state,
  isCameraReady,
  readyCount,
  actionHintText,
  bindViewportElements,
  startCamera,
  stopCamera,
  clearCanvas,
  clearCameraAlert,
  touchCameraActivity,
  setMode,
  capture
} from '@/data/store.js';

const videoRef = ref(null);
const canvasRef = ref(null);

onMounted(() => {
  bindViewportElements(videoRef.value, canvasRef.value);
});

function onShowPointsChange() {
  touchCameraActivity();
  if (!state.showPoints) {
    clearCanvas();
  }
}

function onRecognize() {
  setMode('translation');
  capture(false);
}
</script>

<template>
  <section class="camera-card" aria-labelledby="camera-heading">
    <div class="card-heading">
      <h2 id="camera-heading"><svg><use href="#i-camera"/></svg> Tu cámara</h2>
      <span class="small-muted">Reconocimiento de señas aisladas</span>
    </div>

    <!-- Alerta persistente de permisos, HTTPS, cámara ocupada o privacidad -->
    <div
      v-if="state.cameraAlert"
      class="camera-alert-banner"
      :class="state.cameraAlert.type"
      role="alert"
    >
      <svg><use :href="state.cameraAlert.type === 'info' ? '#i-shield' : '#i-alert'" /></svg>
      <div class="camera-alert-copy">
        <strong>{{ state.cameraAlert.title }}</strong>
        <p>{{ state.cameraAlert.message }}</p>
      </div>
      <button
        type="button"
        class="icon-button"
        aria-label="Cerrar aviso"
        @click="clearCameraAlert"
      >
        <svg><use href="#i-close"/></svg>
      </button>
    </div>

    <div
      class="viewport"
      id="viewport"
      :class="{ running: state.streamActive, mirrored: state.mirror }"
    >
      <video ref="videoRef" id="video" autoplay muted playsinline aria-label="Vista de tu cámara"></video>
      <canvas ref="canvasRef" id="landmarks" aria-hidden="true"></canvas>
      <div class="camera-status" id="camera-status" :class="{ on: isCameraReady }">
        <span></span>
        <span id="camera-status-text">{{ state.cameraStatusText }}</span>
      </div>
      <div class="viewport-tag">LSM <span>·</span> ESP</div>
      <div class="viewfinder" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="camera-empty" id="camera-empty" :hidden="state.streamActive">
        <div
          id="target-camera-orbit"
          class="camera-orbit"
          :class="{ 'orbit-waiting-dock': state.appLoading }"
        >
          <svg class="signing-hand-svg" viewBox="0 0 24 24" aria-hidden="true">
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
        <h3>Todo empieza con una seña.</h3>
        <p>Tu cámara es el puente.<br>Actívala cuando estés listo.</p>
        <button class="button camera-start" id="start-camera" :disabled="state.starting" @click="startCamera">
          <svg><use href="#i-camera"/></svg> Activar cámara <svg><use href="#i-arrow"/></svg>
        </button>
        <span class="camera-privacy">
          <svg><use href="#i-lock"/></svg> Tu video se procesa en este dispositivo y se apaga al inactivar
        </span>
      </div>
      <div
        class="capture-overlay"
        id="capture-overlay"
        :class="{ recording: state.recordingPhase }"
        :hidden="!state.captureOverlayVisible"
      >
        <strong id="capture-count">{{ state.captureCount }}</strong>
        <span id="capture-instruction">{{ state.captureInstruction }}</span>
      </div>
      <div class="live-hint" id="live-hint" :hidden="!state.liveHintVisible">
        {{ state.liveHintText }}
      </div>
    </div>
    <div class="camera-controls">
      <div class="toggle-controls">
        <label class="switch-label">
          <input id="mirror" type="checkbox" v-model="state.mirror" @change="touchCameraActivity">
          <span class="switch"></span> Espejo
        </label>
        <label class="switch-label">
          <input id="show-points" type="checkbox" v-model="state.showPoints" @change="onShowPointsChange">
          <span class="switch"></span> Puntos de manos
        </label>
      </div>
    </div>
    <div class="camera-action">
      <p id="action-hint">
        <span class="status-dot" :class="{ muted: !isCameraReady }"></span> {{ actionHintText }}
      </p>
      <div class="camera-action-buttons">
        <button
          v-if="state.streamActive || state.starting"
          id="stop-camera"
          type="button"
          class="button secondary stop-action-btn"
          @click="stopCamera"
        >
          <svg><use href="#i-close"/></svg> Apagar cámara
        </button>
        <button
          class="button primary"
          id="recognize"
          :disabled="!isCameraReady || state.capturing || readyCount < 2"
          @click="onRecognize"
        >
          <svg><use href="#i-spark"/></svg> Reconocer seña
        </button>
      </div>
    </div>
  </section>
</template>

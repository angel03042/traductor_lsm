<script setup>
import { ref } from 'vue';
import {
  state,
  selectedWord,
  readyWordsMeta,
  readyCount,
  doneTargetSamples,
  totalTargetSamples,
  trainingProgressPercent,
  isCameraReady,
  trainingStatusText,
  nextSampleLabel,
  wordCountLabel,
  setMode,
  selectWordByIndex,
  showView,
  capture,
  setResult,
  download,
  toast,
  PREPARE_SECONDS,
  RECORD_SECONDS
} from '@/data/store.js';

const transcriptRef = ref(null);

async function copyText() {
  try {
    await navigator.clipboard.writeText(state.transcript);
    toast('Texto copiado.');
  } catch {
    transcriptRef.value?.focus();
    transcriptRef.value?.select();
    toast('Seleccionamos el texto. Usa Ctrl+C o la opción Copiar de tu dispositivo.');
  }
}

function downloadText() {
  download('mis-palabras.txt', state.transcript, 'text/plain;charset=utf-8');
}

function clearText() {
  state.transcript = '';
  setResult('Esperando tu siguiente seña');
}
</script>

<template>
  <section class="translation-card" aria-label="Traducción">
    <div class="panel-tabs" role="tablist" aria-label="Modo">
      <button
        role="tab"
        :aria-selected="(!state.creatorMode || state.mode === 'translation') ? 'true' : 'false'"
        id="translation-tab"
        aria-controls="translation-panel"
        :disabled="state.capturing"
        @click="setMode('translation')"
      >
        Traducción
      </button>
      <button
        v-if="state.creatorMode"
        role="tab"
        :aria-selected="state.mode === 'training' ? 'true' : 'false'"
        id="training-tab"
        aria-controls="training-panel"
        :disabled="state.capturing"
        @click="setMode('training')"
      >
        Entrenar <span class="mini-badge">Creador</span>
      </button>
    </div>

    <div
      id="translation-panel"
      role="tabpanel"
      aria-labelledby="translation-tab"
      :hidden="state.creatorMode && state.mode === 'training'"
    >
      <div class="output-heading">
        <span>TEXTO RECONOCIDO</span>
        <span class="output-language">Español</span>
      </div>
      <div class="transcript-wrap">
        <textarea
          ref="transcriptRef"
          id="transcript"
          v-model="state.transcript"
          placeholder="Aquí aparecerán&#10;tus palabras…"
          aria-label="Texto reconocido, editable"
          spellcheck="true"
        ></textarea>
        <span
          class="transcript-note"
          :class="state.resultStatus"
          id="result-status"
          role="status"
        >
          {{ state.resultMessage }}
        </span>
      </div>
      <div class="output-toolbar">
        <span id="word-count">{{ wordCountLabel }}</span>
        <div>
          <button
            id="copy-text"
            class="icon-button"
            aria-label="Copiar texto"
            title="Copiar texto"
            :disabled="!state.transcript.trim()"
            @click="copyText"
          >
            <svg><use href="#i-copy"/></svg>
          </button>
          <button
            id="download-text"
            class="icon-button"
            aria-label="Descargar texto"
            title="Descargar texto"
            :disabled="!state.transcript.trim()"
            @click="downloadText"
          >
            <svg><use href="#i-download"/></svg>
          </button>
          <button
            id="clear-text"
            class="icon-button"
            aria-label="Limpiar texto"
            title="Limpiar texto"
            :disabled="!state.transcript.trim()"
            @click="clearText"
          >
            <svg><use href="#i-trash"/></svg>
          </button>
        </div>
      </div>

      <!-- MODO PÚBLICO: Señas listas para probar con indicador de 2 manos -->
      <div v-if="!state.creatorMode" class="onboarding-box public-signs-box">
        <span class="eyebrow">SEÑAS LISTAS PARA PROBAR</span>
        <h3>Traduce directo con tu cámara</h3>
        <p>Enciende la cámara, pulsa <strong>Reconocer seña</strong> y realiza cualquiera de estas señas disponibles en LSM:</p>
        <div class="available-signs-chips">
          <span
            v-for="word in readyWordsMeta"
            :key="word.label"
            class="sign-chip"
            :title="word.twoHands ? 'Seña entrenada con ambas manos visibles' : 'Seña de una mano'"
          >
            {{ word.label }}
            <small v-if="word.twoHands" class="sign-chip-hands">2 manos</small>
          </span>
        </div>
        <div class="training-summary">
          <span>{{ readyCount }} {{ readyCount === 1 ? 'seña activa' : 'señas activas' }}</span>
          <button type="button" class="text-button" @click="showView('alphabet')">
            Aprender abecedario 3D <svg><use href="#i-arrow"/></svg>
          </button>
        </div>
      </div>

      <!-- MODO CREADOR: Progreso y acceso rápido al entrenamiento -->
      <div v-else class="onboarding-box">
        <span class="onboarding-icon"><svg><use href="#i-spark"/></svg></span>
        <h3 id="training-title">
          {{ readyCount >= 2 ? 'Diccionario listo para publicar' : 'Primero, graba tus señas base' }}
        </h3>
        <p id="training-description">
          {{
            readyCount >= 2
              ? 'Las palabras que grabes se validan y respaldan automáticamente en sena-vocabulario.json.'
              : 'Graba al menos 3 ejemplos por palabra para habilitar el reconocimiento en el modo público.'
          }}
        </p>
        <div class="progress-track">
          <span id="training-progress" :style="{ width: trainingProgressPercent + '%' }"></span>
        </div>
        <div class="training-summary">
          <span id="training-count">{{ doneTargetSamples }} de {{ totalTargetSamples }} ejemplos</span>
          <button id="go-train" class="text-button" @click="setMode('training')">
            {{ readyCount >= 2 ? 'Seguir entrenando' : 'Empezar' }} <svg><use href="#i-arrow"/></svg>
          </button>
        </div>
      </div>
    </div>

    <div
      v-if="state.creatorMode"
      id="training-panel"
      role="tabpanel"
      aria-labelledby="training-tab"
      :hidden="state.mode !== 'training'"
    >
      <div class="training-intro">
        <span class="eyebrow">ESTUDIO DEL CREADOR</span>
        <h3>Enséñale una seña.</h3>
        <p>Elige una palabra y graba el mismo movimiento varias veces (recomendado 6 a 10 ejemplos) para mayor precisión.</p>
      </div>
      <label class="field-label" for="word-select">Palabra a entrenar</label>
      <select
        id="word-select"
        :value="state.selectedWordIndex"
        :disabled="state.capturing"
        @change="e => selectWordByIndex(e.target.value)"
      >
        <option v-for="(w, i) in state.words" :key="w.label" :value="i">
          {{ w.label }}
        </option>
      </select>
      <div class="sample-indicators" id="sample-indicators" aria-label="Ejemplos guardados">
        <span
          v-for="i in 3"
          :key="i"
          :class="{ done: selectedWord.samples.length >= i }"
        >
          <svg v-if="selectedWord.samples.length >= i"><use href="#i-check"/></svg>
          Ejemplo {{ i }}
        </span>
      </div>
      <div class="record-instructions">
        <svg><use href="#i-clock"/></svg>
        <p>Tendrás <strong>{{ PREPARE_SECONDS }} segundos</strong> para prepararte y <strong>{{ RECORD_SECONDS }} segundos</strong> para hacer la seña.</p>
      </div>
      <button
        class="button primary full"
        id="record-sample"
        :disabled="!isCameraReady || state.capturing || selectedWord.samples.length >= 10"
        @click="capture(true)"
      >
        <span class="record-dot"></span> Grabar ejemplo <span id="next-sample">{{ nextSampleLabel }}</span>
      </button>

      <!-- Alerta de conflicto entre señas similares al entrenar -->
      <div v-if="state.trainingConflictWarning" class="conflict-alert-box" role="alert">
        <svg><use href="#i-alert"/></svg>
        <span>{{ state.trainingConflictWarning }}</span>
      </div>

      <p id="training-status" class="training-status" role="status">
        {{ trainingStatusText }}
      </p>
      <button class="text-button" id="manage-vocabulary" @click="showView('vocabulary')">
        Administrar vocabulario <svg><use href="#i-arrow"/></svg>
      </button>
    </div>

    <div class="panel-footer">
      <svg><use href="#i-lock"/></svg>
      {{ state.creatorMode ? 'Respaldo validado en sena-vocabulario.json.' : 'Uso libre sin registro · Video procesado localmente.' }}
    </div>
  </section>
</template>

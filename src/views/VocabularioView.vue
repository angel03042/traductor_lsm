<script setup>
import { ref } from 'vue';
import WordCard from '@/components/WordCard.vue';
import {
  state,
  readyCount,
  vocabularySizeKB,
  isStorageNearLimit,
  trainWordFromVocabulary,
  removeWord,
  restoreDefaultVocabulary,
  exportVocabulary,
  importVocabularyFile,
  toast
} from '@/data/store.js';

const importInputRef = ref(null);

function openAddWordDialog() {
  if (state.words.length >= 30) {
    toast('Puedes guardar hasta 30 palabras en este prototipo.');
    return;
  }
  state.wordDialogOpen = true;
}

function triggerImport() {
  importInputRef.value?.click();
}

async function onImportFileChange(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    await importVocabularyFile(file);
  } finally {
    event.target.value = '';
  }
}
</script>

<template>
  <section id="vocabulary-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">ESTUDIO DEL CREADOR · GESTIÓN DE SEÑAS</div>
        <h1>Tu pequeño diccionario<span>.</span></h1>
        <p>Las palabras que entrenas aquí alimentan el modo público y se respaldan automáticamente.</p>
      </div>
      <button id="add-word" class="button primary" @click="openAddWordDialog">
        <svg><use href="#i-plus"/></svg> Nueva palabra
      </button>
    </div>

    <div v-if="isStorageNearLimit" class="storage-warning-banner" role="alert">
      <svg><use href="#i-alert"/></svg>
      <div>
        <strong>Almacenamiento del navegador casi lleno ({{ vocabularySizeKB }} KB)</strong>
        <p>Exporta tu vocabulario como respaldo JSON y evita superar el límite de 5 MB de localStorage.</p>
      </div>
    </div>

    <div class="vocabulary-banner">
      <svg><use href="#i-book"/></svg>
      <div>
        <strong id="vocabulary-summary">
          {{
            readyCount
              ? `${readyCount} ${readyCount === 1 ? 'palabra lista' : 'palabras listas'} para reconocer`
              : 'Tu vocabulario está por comenzar'
          }}
        </strong>
        <p>Necesitas al menos 2 palabras con 3 ejemplos cada una · Tamaño actual: {{ vocabularySizeKB }} KB.</p>
      </div>
    </div>

    <div class="vocabulary-grid" id="vocabulary-grid">
      <WordCard
        v-for="(word, index) in state.words"
        :key="word.label"
        :word="word"
        :index="index"
        @train="trainWordFromVocabulary"
        @remove="removeWord"
      />
    </div>

    <div class="vocabulary-bottom">
      <p><svg><use href="#i-lock"/></svg> Solo se guardan coordenadas validadas de las manos. Nunca se guarda video.</p>
      <div>
        <button type="button" class="button secondary" @click="restoreDefaultVocabulary">
          <svg><use href="#i-refresh"/></svg> Restaurar original
        </button>
        <button id="import-vocabulary" class="button secondary" @click="triggerImport">
          Importar
        </button>
        <button id="export-vocabulary" class="button secondary" @click="exportVocabulary">
          <svg><use href="#i-download"/></svg> Exportar vocabulario
        </button>
        <input
          ref="importInputRef"
          type="file"
          id="import-file"
          accept="application/json,.json"
          hidden
          @change="onImportFileChange"
        >
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';
import { state, addNewWord } from '@/data/store.js';

const dialogRef = ref(null);
const inputRef = ref(null);
const wordName = ref('');

watch(
  () => state.wordDialogOpen,
  async open => {
    if (!dialogRef.value) return;
    if (open) {
      wordName.value = '';
      state.wordError = '';
      if (!dialogRef.value.open) {
        dialogRef.value.showModal();
      }
      await nextTick();
      inputRef.value?.focus();
    } else if (dialogRef.value.open) {
      dialogRef.value.close();
    }
  }
);

function closeDialog() {
  state.wordDialogOpen = false;
}

function onDialogClose() {
  state.wordDialogOpen = false;
}

function onSubmit() {
  if (addNewWord(wordName.value)) {
    closeDialog();
  }
}
</script>

<template>
  <dialog ref="dialogRef" id="word-dialog" @close="onDialogClose">
    <form id="word-form" @submit.prevent="onSubmit">
      <button
        type="button"
        class="icon-button dialog-close"
        id="close-dialog"
        aria-label="Cerrar"
        @click="closeDialog"
      >
        <svg><use href="#i-close"/></svg>
      </button>
      <span class="eyebrow">AMPLÍA TU VOCABULARIO</span>
      <h2>Una nueva palabra.</h2>
      <p>Escribe el significado de la seña que vas a enseñar.</p>
      <label class="field-label" for="word-name">Nombre de la palabra</label>
      <input
        ref="inputRef"
        id="word-name"
        v-model="wordName"
        type="text"
        maxlength="32"
        required
        placeholder="Por ejemplo: Buenos días"
        autocomplete="off"
      >
      <p id="word-error" class="form-error" role="alert">{{ state.wordError }}</p>
      <button class="button primary full" type="submit">
        Agregar palabra <svg><use href="#i-plus"/></svg>
      </button>
    </form>
  </dialog>
</template>

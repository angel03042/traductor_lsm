<script setup>
import { ref, watch } from 'vue';
import { state, resolveConfirm } from '@/data/store.js';

const dialogRef = ref(null);

watch(
  () => state.confirmDialog.open,
  open => {
    if (!dialogRef.value) return;
    if (open) {
      if (!dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } else if (dialogRef.value.open) {
      dialogRef.value.close();
    }
  }
);

function onCancel() {
  resolveConfirm(false);
}

function onConfirm() {
  resolveConfirm(true);
}
</script>

<template>
  <dialog ref="dialogRef" id="confirm-dialog" class="confirm-dialog" @cancel.prevent="onCancel">
    <div class="confirm-dialog-body">
      <button
        type="button"
        class="icon-button dialog-close"
        aria-label="Cerrar"
        @click="onCancel"
      >
        <svg><use href="#i-close"/></svg>
      </button>
      <span class="eyebrow">{{ state.confirmDialog.eyebrow }}</span>
      <h2>{{ state.confirmDialog.title }}</h2>
      <p>{{ state.confirmDialog.message }}</p>
      <div class="confirm-dialog-actions">
        <button type="button" class="button secondary" @click="onCancel">
          {{ state.confirmDialog.cancelText }}
        </button>
        <button
          type="button"
          class="button"
          :class="state.confirmDialog.danger ? 'danger-btn' : 'primary'"
          @click="onConfirm"
        >
          {{ state.confirmDialog.confirmText }}
        </button>
      </div>
    </div>
  </dialog>
</template>

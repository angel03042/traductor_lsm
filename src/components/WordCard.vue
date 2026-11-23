<script setup>
defineProps({
  word: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    required: true
  }
});

defineEmits(['train', 'remove']);
</script>

<template>
  <article class="word-card">
    <div class="word-top">
      <span class="word-symbol">{{ word.label.slice(0, 1).toUpperCase() }}</span>
      <span class="word-state" :class="{ ready: word.samples.length >= 3 }">
        {{ word.samples.length >= 3 ? 'Lista para reconocer' : 'Por entrenar' }}
      </span>
    </div>
    <h2>{{ word.label }}</h2>
    <p>{{ word.samples.length }} ejemplos guardados · 3 como mínimo</p>
    <div class="word-bottom">
      <button class="text-button" @click="$emit('train', index)">
        {{ word.samples.length ? 'Seguir entrenando' : 'Entrenar seña' }}
        <svg><use href="#i-arrow"/></svg>
      </button>
      <button
        class="icon-button"
        :aria-label="'Eliminar ' + word.label"
        :title="'Eliminar ' + word.label"
        @click="$emit('remove', index)"
      >
        <svg><use href="#i-trash"/></svg>
      </button>
    </div>
  </article>
</template>

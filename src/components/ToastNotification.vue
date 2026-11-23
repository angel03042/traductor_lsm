<script setup>
import { state } from '@/data/store.js';
</script>

<template>
  <div class="toast" id="toast" role="status" :hidden="!state.toastVisible">
    {{ state.toastMessage }}
  </div>
</template>

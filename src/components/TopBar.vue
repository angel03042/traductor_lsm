<script setup>
import { breadcrumbTitle } from '@/data/store.js';
</script>

<template>
  <header class="topbar">
    <div>
      <span class="breadcrumb">Tu espacio</span>
      <span class="slash">/</span>
      <span id="breadcrumb-title">{{ breadcrumbTitle }}</span>
    </div>
    <span class="locale">
      <span class="flag"><i></i><i></i><i></i></span> Lengua de Señas Mexicana
    </span>
  </header>
</template>

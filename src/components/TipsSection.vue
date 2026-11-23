<script setup>
import { showView } from '@/data/store.js';
</script>

<template>
  <section class="tips">
    <div class="tips-intro">
      <span class="eyebrow">UN PEQUEÑO CONSEJO</span>
      <h2>Una buena toma <br>hace la diferencia.</h2>
    </div>
    <div class="tip">
      <span class="tip-icon"><svg><use href="#i-sun"/></svg></span>
      <div>
        <h3>Busca buena luz</h3>
        <p>Ilumina tus manos de frente <br>y evita el contraluz.</p>
      </div>
    </div>
    <div class="tip">
      <span class="tip-icon"><svg><use href="#i-frame"/></svg></span>
      <div>
        <h3>Dale espacio a tus manos</h3>
        <p>Encuadra la parte superior <br>de tu cuerpo.</p>
      </div>
    </div>
    <div class="tip">
      <span class="tip-icon"><svg><use href="#i-clock"/></svg></span>
      <div>
        <h3>Una seña a la vez</h3>
        <p>Repite el ritmo y la posición <br>con naturalidad.</p>
      </div>
    </div>
  </section>
  <div class="scope-note">
    <svg><use href="#i-shield"/></svg>
    <p>Herramienta educativa y experimental de apoyo en LSM. Reconoce únicamente las señas cargadas y no sustituye a un intérprete certificado ni debe usarse en emergencias médicas o trámites legales.</p>
    <button class="text-button" data-view="guide" @click="showView('guide')">
      Conoce el proyecto <svg><use href="#i-arrow"/></svg>
    </button>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import AvatarLsmViewer from '@/components/AvatarLsmViewer.vue';
import {
  LSM_SIGN_LIST,
  QUICK_PHRASES,
  translateSpanishToLsmQueue
} from '@/data/lsmAvatarSigns.js';
import { toast } from '@/data/store.js';

const inputText = ref('Hola, ¿cómo estás?');
const lastBuiltText = ref('');
const queueItems = ref([]);
const summaryTokens = ref([]);
const detectedQuestion = ref(false);
const detectedNegation = ref(false);

const activeIndex = ref(0);
// 'idle' | 'playing' | 'paused' | 'finished'
const playbackStatus = ref('idle');
const loopPlayback = ref(false);
const playbackSpeed = ref(1);
const itemStepKey = ref(0);
const itemProgress = ref(0);

// Web Speech API (reconocimiento de voz local del navegador)
const SpeechRecognitionCtor =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;
const speechSupported = Boolean(SpeechRecognitionCtor);
const isListening = ref(false);
const micAlert = ref('');
let recognition = null;

const currentItem = computed(() => {
  if (!queueItems.value.length) return null;
  return queueItems.value[activeIndex.value] || queueItems.value[0];
});

const overallProgressPercent = computed(() => {
  const total = queueItems.value.length;
  if (!total || playbackStatus.value === 'idle') return 0;
  if (playbackStatus.value === 'finished') return 100;
  return Math.min(100, Math.round(((activeIndex.value + itemProgress.value) / total) * 100));
});

const playButtonLabel = computed(() => {
  if (playbackStatus.value === 'playing') return 'Pausar';
  if (playbackStatus.value === 'paused') return 'Reanudar';
  return 'Reproducir señas';
});

const signMatchCount = computed(() => {
  return summaryTokens.value.filter(t => t.type === 'sign').length;
});

const spellFallbackCount = computed(() => {
  return summaryTokens.value.filter(t => t.type === 'spell').length;
});

function syncQueueOnly() {
  const clean = inputText.value.trim();
  const result = translateSpanishToLsmQueue(clean);
  lastBuiltText.value = clean;
  queueItems.value = result.items;
  summaryTokens.value = result.summaryTokens;
  detectedQuestion.value = result.isQuestion;
  detectedNegation.value = result.hasNegation;
  activeIndex.value = 0;
  itemProgress.value = 0;
}

function startFromZero() {
  syncQueueOnly();
  if (!queueItems.value.length) {
    playbackStatus.value = 'idle';
    return;
  }
  activeIndex.value = 0;
  itemProgress.value = 0;
  playbackStatus.value = 'playing';
  itemStepKey.value++;
}

function onItemFinished() {
  if (playbackStatus.value !== 'playing' || !queueItems.value.length) return;
  if (activeIndex.value < queueItems.value.length - 1) {
    activeIndex.value++;
    itemProgress.value = 0;
    itemStepKey.value++;
  } else if (loopPlayback.value) {
    activeIndex.value = 0;
    itemProgress.value = 0;
    itemStepKey.value++;
  } else {
    playbackStatus.value = 'finished';
    itemProgress.value = 1;
  }
}

function togglePlay() {
  const clean = inputText.value.trim();
  if (!clean) return;

  if (playbackStatus.value === 'playing') {
    playbackStatus.value = 'paused';
    return;
  }

  // Si está pausado y el texto no cambió, reanuda exactamente donde se quedó
  if (playbackStatus.value === 'paused' && clean === lastBuiltText.value && queueItems.value.length) {
    playbackStatus.value = 'playing';
    return;
  }

  // En cualquier otro caso (inicio, terminada o texto modificado), arranca SIEMPRE desde cero
  startFromZero();
}

function replaySequence() {
  startFromZero();
}

function jumpToItem(idx) {
  if (!queueItems.value.length) return;
  activeIndex.value = idx;
  itemProgress.value = 0;
  playbackStatus.value = 'playing';
  itemStepKey.value++;
}

function useQuickPhrase(phrase) {
  stopDictation();
  inputText.value = phrase;
  startFromZero();
}

function previewCatalogSign(sign) {
  stopDictation();
  inputText.value = sign.label;
  startFromZero();
}

function clearInput() {
  stopDictation();
  inputText.value = '';
  lastBuiltText.value = '';
  queueItems.value = [];
  summaryTokens.value = [];
  detectedQuestion.value = false;
  detectedNegation.value = false;
  activeIndex.value = 0;
  itemProgress.value = 0;
  playbackStatus.value = 'idle';
}

function stopDictation() {
  if (recognition) {
    try {
      recognition.onend = null;
      recognition.stop();
    } catch {
      // Ignorar si ya estaba detenido
    }
    recognition = null;
  }
  isListening.value = false;
}

function toggleDictation() {
  micAlert.value = '';
  if (!speechSupported) {
    micAlert.value =
      'Tu navegador no soporta dictado por voz (Web Speech API). Puedes probar en Chrome/Edge o escribir directamente.';
    return;
  }
  if (isListening.value) {
    stopDictation();
    return;
  }

  try {
    const rec = new SpeechRecognitionCtor();
    rec.lang = 'es-MX';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalTranscript = '';

    rec.onstart = () => {
      isListening.value = true;
      micAlert.value = '';
    };

    rec.onresult = event => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalTranscript += res[0].transcript;
        } else {
          interim += res[0].transcript;
        }
      }
      inputText.value = (finalTranscript || interim).trim();
    };

    rec.onerror = event => {
      const messages = {
        'not-allowed': 'Permiso de micrófono bloqueado. Permite el acceso en el candado del navegador.',
        'service-not-allowed': 'El servicio de dictado del navegador no está disponible en este entorno.',
        'no-speech': 'No se detectó voz. Acércate al micrófono e intenta hablar con claridad.',
        'audio-capture': 'No se encontró un micrófono activo en este dispositivo.'
      };
      micAlert.value = messages[event.error] || 'No se pudo completar el dictado por voz. Intenta de nuevo.';
      isListening.value = false;
      recognition = null;
    };

    rec.onend = () => {
      isListening.value = false;
      recognition = null;
      if (inputText.value.trim()) {
        startFromZero();
        toast('Frase dictada lista en LSM.');
      }
    };

    recognition = rec;
    rec.start();
  } catch {
    micAlert.value = 'No se pudo iniciar el micrófono. Verifica que estés usando HTTPS o localhost.';
    isListening.value = false;
  }
}

// Al editar manualmente el texto, actualizamos la glosa y preparamos para arrancar desde cero
watch(inputText, val => {
  if (val.trim() !== lastBuiltText.value && playbackStatus.value !== 'playing') {
    syncQueueOnly();
    playbackStatus.value = 'idle';
  }
});

// Preparar glosa inicial en espera (el avatar entra saludando y queda listo en 0 %)
syncQueueOnly();

onBeforeUnmount(() => {
  stopDictation();
});
</script>

<template>
  <section id="speak-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">COMUNICACIÓN OYENTE → SORDA · PROTOTIPO 3D</div>
        <h1>De tu voz o texto a señas<span>.</span></h1>
        <p>
          Escribe o dicta una frase en español. El avatar humano 3D interpreta señas cotidianas en LSM con expresión facial
          y deletrea automáticamente las palabras nuevas.
        </p>
      </div>
    </div>

    <div class="workspace-grid avatar-workspace-grid">
      <!-- Escenario 3D del avatar humano -->
      <section class="camera-card avatar-stage-card" aria-label="Avatar 3D en LSM">
        <div class="card-heading">
          <h2><svg><use href="#i-person"/></svg> Intérprete humano 3D</h2>
          <span class="small-muted">
            {{
              playbackStatus === 'idle'
                ? 'Listo desde el inicio'
                : queueItems.length
                  ? `Paso ${activeIndex + 1} de ${queueItems.length}`
                  : 'En espera'
            }}
          </span>
        </div>

        <AvatarLsmViewer
          :current-item="currentItem"
          :playback-status="playbackStatus"
          :playback-speed="playbackSpeed"
          :item-step-key="itemStepKey"
          @item-finished="onItemFinished"
          @progress="val => (itemProgress = val)"
        />

        <!-- Línea de tiempo de señas y deletreo -->
        <div class="avatar-timeline-wrap">
          <div class="progress-track spell-progress-track">
            <span :style="{ width: overallProgressPercent + '%' }"></span>
          </div>

          <div v-if="queueItems.length" class="avatar-queue-strip" role="list" aria-label="Secuencia de señas">
            <button
              v-for="(item, idx) in queueItems"
              :key="item.id"
              type="button"
              class="queue-step-chip"
              :class="{
                active: playbackStatus !== 'idle' && playbackStatus !== 'finished' && idx === activeIndex,
                passed: playbackStatus === 'finished' || (playbackStatus !== 'idle' && idx < activeIndex),
                letter: item.type === 'letter'
              }"
              @click="jumpToItem(idx)"
            >
              <span v-if="item.type === 'sign'">{{ item.label }}</span>
              <span v-else>{{ item.letter }}</span>
            </button>
          </div>
          <p v-else class="small-muted avatar-empty-queue">
            Escribe una frase o elige un ejemplo rápido para generar la secuencia en señas.
          </p>
        </div>

        <!-- Controles de reproducción -->
        <div class="avatar-playback-bar">
          <div class="avatar-playback-primary">
            <button
              type="button"
              class="button primary"
              :disabled="!inputText.trim()"
              @click="togglePlay"
            >
              <svg><use :href="playbackStatus === 'playing' ? '#i-pause' : '#i-play'"/></svg>
              {{ playButtonLabel }}
            </button>
            <button
              type="button"
              class="button secondary"
              :disabled="!queueItems.length"
              @click="replaySequence"
              title="Repetir frase completa desde el inicio"
            >
              <svg><use href="#i-refresh"/></svg> Repetir
            </button>
          </div>

          <div class="spell-speed-group" role="group" aria-label="Velocidad del avatar">
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 0.7 }"
              @click="playbackSpeed = 0.7"
            >
              Lento
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 1 }"
              @click="playbackSpeed = 1"
            >
              Normal
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 1.4 }"
              @click="playbackSpeed = 1.4"
            >
              Rápido
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: loopPlayback }"
              @click="loopPlayback = !loopPlayback"
            >
              Bucle
            </button>
          </div>
        </div>
      </section>

      <!-- Panel de entrada de texto, voz y catálogo -->
      <section class="translation-card avatar-input-card" aria-label="Entrada en español">
        <div class="output-heading">
          <span>MENSAJE DEL OYENTE</span>
          <span class="output-language">Español → LSM</span>
        </div>

        <div class="avatar-textarea-wrap">
          <textarea
            id="spanish-to-lsm-input"
            v-model="inputText"
            maxlength="180"
            rows="3"
            placeholder="Escribe una frase o pulsa Hablar…&#10;Ej. Buenos días, necesito ayuda por favor"
            aria-label="Texto en español para traducir a señas"
            @keydown.ctrl.enter.prevent="startFromZero"
          ></textarea>
          <div class="avatar-input-actions">
            <button
              type="button"
              class="button secondary mic-btn"
              :class="{ listening: isListening }"
              @click="toggleDictation"
            >
              <svg><use href="#i-mic"/></svg>
              {{ isListening ? 'Escuchando… detener' : 'Hablar (micrófono)' }}
            </button>
            <div class="avatar-input-right-btns">
              <button
                type="button"
                class="icon-button"
                aria-label="Limpiar mensaje"
                title="Limpiar mensaje"
                :disabled="!inputText.trim()"
                @click="clearInput"
              >
                <svg><use href="#i-trash"/></svg>
              </button>
              <button
                type="button"
                class="button primary"
                :disabled="!inputText.trim()"
                @click="startFromZero"
              >
                <svg><use href="#i-spark"/></svg> Animar
              </button>
            </div>
          </div>
        </div>

        <div v-if="micAlert" class="conflict-alert-box" role="alert">
          <svg><use href="#i-alert"/></svg>
          <span>{{ micAlert }}</span>
        </div>

        <!-- Desglose transparente: señas completas vs deletreo automático -->
        <div v-if="summaryTokens.length" class="avatar-gloss-box">
          <div class="avatar-gloss-header">
            <span class="eyebrow">INTERPRETACIÓN EN LSM</span>
            <span class="small-muted">
              {{ signMatchCount }} {{ signMatchCount === 1 ? 'seña' : 'señas' }}
              <template v-if="spellFallbackCount">
                · {{ spellFallbackCount }} {{ spellFallbackCount === 1 ? 'palabra deletreada' : 'palabras deletreadas' }}
              </template>
            </span>
          </div>
          <div class="avatar-gloss-chips">
            <span
              v-for="(tok, idx) in summaryTokens"
              :key="idx + '-' + tok.label"
              class="gloss-chip"
              :class="tok.type"
            >
              <strong>{{ tok.label }}</strong>
              <small>{{ tok.type === 'sign' ? 'Seña' : 'Deletreo 3D' }}</small>
            </span>
            <span v-if="detectedQuestion" class="gloss-chip tone">
              <small>Expresión: Pregunta</small>
            </span>
            <span v-else-if="detectedNegation" class="gloss-chip tone">
              <small>Expresión: Negación</small>
            </span>
          </div>
        </div>

        <!-- Frases rápidas de prueba -->
        <div class="avatar-section-block">
          <span class="eyebrow">FRASES RÁPIDAS PARA PROBAR</span>
          <div class="quick-phrases-grid">
            <button
              v-for="phrase in QUICK_PHRASES"
              :key="phrase"
              type="button"
              class="quick-phrase-btn"
              @click="useQuickPhrase(phrase)"
            >
              {{ phrase }}
            </button>
          </div>
        </div>

        <!-- Catálogo de las 16 señas integradas -->
        <div class="avatar-section-block">
          <span class="eyebrow">SEÑAS COTIDIANAS DISPONIBLES ({{ LSM_SIGN_LIST.length }})</span>
          <div class="available-signs-chips">
            <button
              v-for="sign in LSM_SIGN_LIST"
              :key="sign.id"
              type="button"
              class="sign-chip clickable"
              :class="{ active: playbackStatus !== 'idle' && currentItem?.signId === sign.id }"
              :title="sign.description"
              @click="previewCatalogSign(sign)"
            >
              {{ sign.label }}
              <small v-if="sign.twoHands" class="sign-chip-hands">2 manos</small>
            </button>
          </div>
        </div>

        <div class="panel-footer">
          <svg><use href="#i-shield"/></svg>
          Prototipo educativo: señas cotidianas + deletreo automático 3D para palabras nuevas.
        </div>
      </section>
    </div>
  </section>
</template>

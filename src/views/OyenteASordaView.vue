<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import AvatarLsmViewer from '@/components/AvatarLsmViewer.vue';
import {
  LSM_SIGN_LIST,
  SIGN_CATEGORIES,
  QUICK_PHRASES,
  translateSpanishToLsmQueue
} from '@/data/lsmAvatarSigns.js';
import { useAvatarSpeech } from '@/utils/useAvatarSpeech.js';
import { toast } from '@/data/store.js';

const {
  ttsSupported,
  voiceEnabled,
  voiceButtonStatus,
  isVoiceSpeaking,
  voiceLevel,
  unlockAudio,
  isItemAudioCached,
  prefetchQueueItems,
  prepareItemAudio,
  speakItemNow,
  toggleVoiceEnabled,
  updateActiveSpeed,
  cancelSpeech
} = useAvatarSpeech();

const inputText = ref('Hola, ¿cómo estás?');
const lastBuiltText = ref('');
const queueItems = ref([]);
const wordBlocks = ref([]);
const summaryTokens = ref([]);
const omittedWords = ref([]);
const reorderedQuestion = ref(false);
const detectedQuestion = ref(false);
const detectedNegation = ref(false);
const selectedCategory = ref('Todas');

const activeIndex = ref(0);
// 'idle' | 'playing' | 'paused' | 'finished'
const playbackStatus = ref('idle');
const isWaitingVoiceStart = ref(false);
const loopPlayback = ref(false);
const playbackSpeed = ref(1);
const itemStepKey = ref(0);
const itemProgress = ref(0);
let playStartToken = 0;
let prefetchTimer = null;

// Web Speech API (reconocimiento de voz local del navegador)
const SpeechRecognitionCtor =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition || null
    : null;
const speechSupported = Boolean(SpeechRecognitionCtor);
const isListening = ref(false);
const micAlert = ref('');
let recognition = null;

const isActivelyAnimating = computed(() => {
  return playbackStatus.value === 'playing' || playbackStatus.value === 'paused';
});

const currentItem = computed(() => {
  if (!queueItems.value.length) return null;
  return queueItems.value[activeIndex.value] || queueItems.value[0];
});

const activeBlockIndex = computed(() => {
  if (!isActivelyAnimating.value || !currentItem.value) return -1;
  return typeof currentItem.value.blockIndex === 'number' ? currentItem.value.blockIndex : -1;
});

const overallProgressPercent = computed(() => {
  const total = queueItems.value.length;
  if (!total || playbackStatus.value === 'idle') return 0;
  if (playbackStatus.value === 'finished') return 100;
  return Math.min(100, Math.round(((activeIndex.value + itemProgress.value) / total) * 100));
});

const stageProgressLabel = computed(() => {
  const totalBlocks = wordBlocks.value.length;
  if (!totalBlocks) return 'En espera';
  if (playbackStatus.value === 'idle') {
    return `Listo · ${totalBlocks} ${totalBlocks === 1 ? 'unidad LSM' : 'unidades LSM'}`;
  }
  if (playbackStatus.value === 'finished') {
    return `Completado · ${totalBlocks} ${totalBlocks === 1 ? 'unidad LSM' : 'unidades LSM'}`;
  }
  const curBlock = (currentItem.value?.blockIndex ?? 0) + 1;
  if (currentItem.value?.type === 'letter') {
    return `Unidad ${curBlock} de ${totalBlocks} · Letra ${currentItem.value.letterIndex + 1}/${currentItem.value.letterTotal}`;
  }
  return `Unidad ${curBlock} de ${totalBlocks}`;
});

const playButtonLabel = computed(() => {
  if (isWaitingVoiceStart.value) return 'Preparando voz…';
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

const hasAdaptedRoots = computed(() => {
  return wordBlocks.value.some(b => b.type === 'sign' && b.showSourceHint);
});

const filteredCatalogSigns = computed(() => {
  if (selectedCategory.value === 'Todas') return LSM_SIGN_LIST;
  return LSM_SIGN_LIST.filter(s => s.category === selectedCategory.value);
});

function categoryCount(cat) {
  if (cat === 'Todas') return LSM_SIGN_LIST.length;
  return LSM_SIGN_LIST.filter(s => s.category === cat).length;
}

function isBlockActive(block, idx) {
  return isActivelyAnimating.value && activeBlockIndex.value === idx;
}

function isBlockPassed(block, idx) {
  if (playbackStatus.value === 'finished') return true;
  if (!isActivelyAnimating.value) return false;
  return idx < activeBlockIndex.value;
}

function isSpellLetterActive(block, letterIdx) {
  return isActivelyAnimating.value && activeIndex.value === block.startItemIndex + letterIdx;
}

function isSpellLetterPassed(block, letterIdx) {
  if (playbackStatus.value === 'finished') return true;
  if (!isActivelyAnimating.value) return false;
  return activeIndex.value > block.startItemIndex + letterIdx;
}

function syncQueueOnly() {
  const clean = inputText.value.trim();
  const result = translateSpanishToLsmQueue(clean);
  lastBuiltText.value = clean;
  queueItems.value = result.items;
  wordBlocks.value = result.wordBlocks;
  summaryTokens.value = result.summaryTokens;
  omittedWords.value = result.omittedWords;
  reorderedQuestion.value = result.reorderedQuestion;
  detectedQuestion.value = result.isQuestion;
  detectedNegation.value = result.hasNegation;
  activeIndex.value = 0;
  itemProgress.value = 0;
}

function scheduleQueuePrefetch(immediate = false) {
  clearTimeout(prefetchTimer);
  if (!voiceEnabled.value || !queueItems.value.length) return;
  if (immediate) {
    prefetchQueueItems(queueItems.value);
    return;
  }
  prefetchTimer = setTimeout(() => {
    prefetchQueueItems(queueItems.value);
  }, 180);
}

function onToggleVoice() {
  unlockAudio();
  toggleVoiceEnabled();
  if (voiceEnabled.value) {
    scheduleQueuePrefetch(true);
    if (playbackStatus.value === 'playing' && currentItem.value) {
      const forceLetter =
        currentItem.value.type === 'letter' && currentItem.value.letterIndex > 0;
      speakItemNow(currentItem.value, playbackSpeed.value, forceLetter);
    }
  } else if (isWaitingVoiceStart.value) {
    playStartToken++;
    isWaitingVoiceStart.value = false;
    if (queueItems.value.length) {
      activeIndex.value = 0;
      itemProgress.value = 0;
      playbackStatus.value = 'playing';
      itemStepKey.value++;
    }
  }
}

function setPlaybackSpeed(speed) {
  playbackSpeed.value = speed;
  updateActiveSpeed(speed);
}

async function startFromZero() {
  const myToken = ++playStartToken;
  clearTimeout(prefetchTimer);
  unlockAudio();
  syncQueueOnly();

  if (!queueItems.value.length) {
    isWaitingVoiceStart.value = false;
    cancelSpeech();
    playbackStatus.value = 'idle';
    return;
  }

  const firstItem = queueItems.value[0];
  prefetchQueueItems(queueItems.value);

  if (voiceEnabled.value && !isItemAudioCached(firstItem)) {
    cancelSpeech();
    playbackStatus.value = 'idle';
    isWaitingVoiceStart.value = true;
    await prepareItemAudio(firstItem);
    if (myToken !== playStartToken) return;
    isWaitingVoiceStart.value = false;
  } else {
    isWaitingVoiceStart.value = false;
  }

  activeIndex.value = 0;
  itemProgress.value = 0;
  playbackStatus.value = 'playing';
  itemStepKey.value++;
  speakItemNow(firstItem, playbackSpeed.value);
}

async function onItemFinished() {
  if (playbackStatus.value !== 'playing' || !queueItems.value.length) return;

  if (activeIndex.value < queueItems.value.length - 1) {
    const nextIdx = activeIndex.value + 1;
    const nextItem = queueItems.value[nextIdx];
    if (voiceEnabled.value && !isItemAudioCached(nextItem)) {
      const myToken = ++playStartToken;
      await prepareItemAudio(nextItem);
      if (myToken !== playStartToken || playbackStatus.value !== 'playing') return;
    }
    activeIndex.value = nextIdx;
    itemProgress.value = 0;
    itemStepKey.value++;
    speakItemNow(nextItem, playbackSpeed.value);
  } else if (loopPlayback.value) {
    const firstItem = queueItems.value[0];
    if (voiceEnabled.value && !isItemAudioCached(firstItem)) {
      const myToken = ++playStartToken;
      await prepareItemAudio(firstItem);
      if (myToken !== playStartToken || playbackStatus.value !== 'playing') return;
    }
    activeIndex.value = 0;
    itemProgress.value = 0;
    itemStepKey.value++;
    speakItemNow(firstItem, playbackSpeed.value);
  } else {
    playbackStatus.value = 'finished';
    itemProgress.value = 1;
  }
}

async function togglePlay() {
  const clean = inputText.value.trim();
  if (!clean) return;

  if (isWaitingVoiceStart.value) {
    playStartToken++;
    isWaitingVoiceStart.value = false;
    cancelSpeech();
    playbackStatus.value = 'idle';
    return;
  }

  if (playbackStatus.value === 'playing') {
    playStartToken++;
    cancelSpeech();
    playbackStatus.value = 'paused';
    return;
  }

  // Si está pausado y el texto no cambió, reanuda exactamente donde se quedó
  if (playbackStatus.value === 'paused' && clean === lastBuiltText.value && queueItems.value.length) {
    const myToken = ++playStartToken;
    unlockAudio();
    const item = currentItem.value;
    const forceLetter = item?.type === 'letter' && item.letterIndex > 0;
    if (voiceEnabled.value && item && !isItemAudioCached(item, forceLetter)) {
      isWaitingVoiceStart.value = true;
      await prepareItemAudio(item, forceLetter);
      if (myToken !== playStartToken) return;
      isWaitingVoiceStart.value = false;
    }
    playbackStatus.value = 'playing';
    if (item) {
      speakItemNow(item, playbackSpeed.value, forceLetter);
    }
    return;
  }

  // En cualquier otro caso (inicio, terminada o texto modificado), arranca SIEMPRE desde cero
  startFromZero();
}

function replaySequence() {
  startFromZero();
}

async function jumpToItem(idx, forceLetter = false) {
  if (!queueItems.value.length || !queueItems.value[idx]) return;
  const myToken = ++playStartToken;
  unlockAudio();

  const targetItem = queueItems.value[idx];
  prefetchQueueItems(queueItems.value.slice(idx));

  if (voiceEnabled.value && !isItemAudioCached(targetItem, forceLetter)) {
    cancelSpeech();
    isWaitingVoiceStart.value = true;
    await prepareItemAudio(targetItem, forceLetter);
    if (myToken !== playStartToken) return;
    isWaitingVoiceStart.value = false;
  } else {
    isWaitingVoiceStart.value = false;
  }

  activeIndex.value = idx;
  itemProgress.value = 0;
  playbackStatus.value = 'playing';
  itemStepKey.value++;
  speakItemNow(targetItem, playbackSpeed.value, forceLetter);
}

function useQuickPhrase(phrase) {
  stopDictation();
  inputText.value = phrase;
  startFromZero();
}

function previewCatalogSign(sign) {
  stopDictation();
  const cleanLabel = sign.label.includes('/') ? sign.label.split('/')[0].trim() : sign.label;
  inputText.value = cleanLabel;
  startFromZero();
}

function clearInput() {
  playStartToken++;
  clearTimeout(prefetchTimer);
  isWaitingVoiceStart.value = false;
  stopDictation();
  cancelSpeech();
  inputText.value = '';
  lastBuiltText.value = '';
  queueItems.value = [];
  wordBlocks.value = [];
  summaryTokens.value = [];
  omittedWords.value = [];
  reorderedQuestion.value = false;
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
  playStartToken++;
  isWaitingVoiceStart.value = false;
  micAlert.value = '';
  unlockAudio();
  cancelSpeech();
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

// Mantener SIEMPRE sincronizado el mensaje del oyente con la secuencia debajo del modelo 3D
watch(inputText, val => {
  if (val.trim() !== lastBuiltText.value) {
    playStartToken++;
    isWaitingVoiceStart.value = false;
    cancelSpeech();
    playbackStatus.value = 'idle';
    syncQueueOnly();
    scheduleQueuePrefetch(false);
  }
});

// Preparar glosa inicial en espera y pre-sintetizar en segundo plano la frase por defecto
syncQueueOnly();
scheduleQueuePrefetch(true);

onBeforeUnmount(() => {
  clearTimeout(prefetchTimer);
  stopDictation();
});
</script>

<template>
  <section id="speak-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">COMUNICACIÓN OYENTE → SORDA · INTÉRPRETE 3D</div>
        <h1>De tu voz o texto a señas<span>.</span></h1>
        <p>
          Escribe o dicta una frase en español. El avatar humano 3D adapta la frase a gramática de Lengua de Señas Mexicana
          (glosa LSM) y deletrea automáticamente los nombres propios o palabras nuevas.
        </p>
      </div>
    </div>

    <div class="workspace-grid avatar-workspace-grid">
      <!-- Escenario 3D del avatar humano -->
      <section class="camera-card avatar-stage-card" aria-label="Avatar 3D en LSM">
        <div class="card-heading">
          <h2><svg><use href="#i-person"/></svg> Intérprete humano 3D</h2>
          <span class="small-muted">{{ stageProgressLabel }}</span>
        </div>

        <AvatarLsmViewer
          :current-item="currentItem"
          :playback-status="playbackStatus"
          :playback-speed="playbackSpeed"
          :item-step-key="itemStepKey"
          :can-play="Boolean(inputText.trim())"
          :has-queue="Boolean(queueItems.length)"
          :play-label="playButtonLabel"
          :tts-supported="ttsSupported"
          :voice-enabled="voiceEnabled"
          :voice-speaking="isVoiceSpeaking"
          :voice-level="voiceLevel"
          :voice-status-label="voiceButtonStatus"
          @item-finished="onItemFinished"
          @progress="val => (itemProgress = val)"
          @toggle-play="togglePlay"
          @replay="replaySequence"
          @toggle-voice="onToggleVoice"
        >
          <template #fullscreen-panel>
            <div class="fs-panel-section">
              <label class="fs-panel-label" for="fs-spanish-input">Mensaje del oyente</label>
              <textarea
                id="fs-spanish-input"
                v-model="inputText"
                class="fs-textarea"
                maxlength="180"
                rows="3"
                placeholder="Escribe o dicta una frase en español…"
                @keydown.ctrl.enter.prevent="startFromZero"
              ></textarea>
              <div class="fs-panel-btn-row">
                <button
                  type="button"
                  class="fs-hud-btn"
                  :class="{ 'primary-fs': isListening }"
                  @click="toggleDictation"
                >
                  <svg><use href="#i-mic"/></svg>
                  {{ isListening ? 'Detener voz' : 'Hablar' }}
                </button>
                <button
                  type="button"
                  class="fs-hud-btn"
                  :disabled="!inputText.trim()"
                  title="Limpiar mensaje"
                  @click="clearInput"
                >
                  <svg><use href="#i-trash"/></svg>
                </button>
                <button
                  type="button"
                  class="fs-hud-btn primary-fs"
                  :disabled="!inputText.trim()"
                  @click="startFromZero"
                >
                  <svg><use href="#i-spark"/></svg> Animar
                </button>
              </div>
              <p v-if="micAlert" class="fs-panel-alert">{{ micAlert }}</p>
            </div>

            <div v-if="wordBlocks.length" class="fs-panel-section">
              <span class="fs-panel-label">Secuencia en Glosa LSM</span>
              <div class="fs-chips-wrap">
                <template v-for="(block, bIdx) in wordBlocks" :key="'fs-' + block.id">
                  <button
                    v-if="block.type === 'sign'"
                    type="button"
                    class="fs-mini-chip"
                    :class="{ active: isBlockActive(block, bIdx), passed: isBlockPassed(block, bIdx) }"
                    @click="jumpToItem(block.startItemIndex)"
                  >
                    <small v-if="block.showSourceHint">“{{ block.sourceWord }}” →</small>
                    {{ block.label }}
                  </button>
                  <button
                    v-else
                    type="button"
                    class="fs-mini-chip spell"
                    :class="{ active: isBlockActive(block, bIdx), passed: isBlockPassed(block, bIdx) }"
                    @click="jumpToItem(block.startItemIndex)"
                  >
                    Deletreo: {{ block.word }}
                  </button>
                </template>
              </div>
            </div>

            <div class="fs-panel-section">
              <span class="fs-panel-label">Velocidad, bucle y voz IA</span>
              <div class="fs-chips-wrap">
                <button type="button" class="fs-mini-chip" :class="{ active: playbackSpeed === 0.7 }" @click="setPlaybackSpeed(0.7)">Lento</button>
                <button type="button" class="fs-mini-chip" :class="{ active: playbackSpeed === 1 }" @click="setPlaybackSpeed(1)">Normal</button>
                <button type="button" class="fs-mini-chip" :class="{ active: playbackSpeed === 1.4 }" @click="setPlaybackSpeed(1.4)">Rápido</button>
                <button type="button" class="fs-mini-chip" :class="{ active: loopPlayback }" @click="loopPlayback = !loopPlayback">Bucle</button>
                <button
                  v-if="ttsSupported"
                  type="button"
                  class="fs-mini-chip"
                  :class="{ active: voiceEnabled }"
                  @click="onToggleVoice"
                >
                  {{ voiceButtonStatus }}
                </button>
              </div>
            </div>

            <div class="fs-panel-section">
              <span class="fs-panel-label">Frases rápidas</span>
              <div class="fs-phrases-list">
                <button
                  v-for="phrase in QUICK_PHRASES"
                  :key="'fs-ph-' + phrase"
                  type="button"
                  class="fs-phrase-btn"
                  :class="{ active: inputText.trim() === phrase }"
                  @click="useQuickPhrase(phrase)"
                >
                  {{ phrase }}
                </button>
              </div>
            </div>

            <div class="fs-panel-section">
              <span class="fs-panel-label">Señas verificadas ({{ LSM_SIGN_LIST.length }})</span>
              <div class="fs-chips-wrap">
                <button
                  v-for="cat in SIGN_CATEGORIES"
                  :key="'fs-cat-' + cat"
                  type="button"
                  class="fs-cat-chip"
                  :class="{ active: selectedCategory === cat }"
                  @click="selectedCategory = cat"
                >
                  {{ cat }} ({{ categoryCount(cat) }})
                </button>
              </div>
              <div class="fs-chips-wrap fs-signs-scroll">
                <button
                  v-for="sign in filteredCatalogSigns"
                  :key="'fs-sign-' + sign.id"
                  type="button"
                  class="fs-mini-chip"
                  :class="{ active: isActivelyAnimating && currentItem?.signId === sign.id }"
                  @click="previewCatalogSign(sign)"
                >
                  {{ sign.label }}
                </button>
              </div>
            </div>
          </template>
        </AvatarLsmViewer>

        <!-- Línea de tiempo sincronizada en Glosa LSM -->
        <div class="avatar-timeline-wrap">
          <div class="progress-track spell-progress-track">
            <span :style="{ width: overallProgressPercent + '%' }"></span>
          </div>

          <div v-if="wordBlocks.length" class="avatar-timeline-header">
            <span class="timeline-glosa-title">// SECUENCIA EN GLOSA LSM</span>
            <span v-if="omittedWords.length || hasAdaptedRoots || reorderedQuestion" class="timeline-glosa-hint">
              Adaptada a estructura propia de LSM
            </span>
          </div>

          <div v-if="wordBlocks.length" class="avatar-queue-strip" role="list" aria-label="Secuencia en Glosa LSM">
            <template v-for="(block, bIdx) in wordBlocks" :key="block.id">
              <!-- Seña directa o adaptada desde verbo conjugado / sinónimo -->
              <button
                v-if="block.type === 'sign'"
                type="button"
                class="queue-step-chip sign-block"
                :class="{
                  active: isBlockActive(block, bIdx),
                  passed: isBlockPassed(block, bIdx)
                }"
                :title="block.showSourceHint ? `Español: “${block.sourceWord}” → Glosa LSM: ${block.label}` : `Seña LSM: ${block.label}`"
                @click="jumpToItem(block.startItemIndex)"
              >
                <small v-if="block.showSourceHint" class="chip-origin-word">“{{ block.sourceWord }}” →</small>
                <span>{{ block.label }}</span>
              </button>

              <!-- Palabra deletreada agrupada en un solo bloque legible -->
              <div
                v-else
                class="spell-word-group"
                :class="{
                  active: isBlockActive(block, bIdx),
                  passed: isBlockPassed(block, bIdx)
                }"
                role="group"
                :aria-label="`Deletreo de ${block.sourceWord}`"
              >
                <button
                  type="button"
                  class="spell-group-tag"
                  :title="`Deletrear “${block.sourceWord}” desde el inicio`"
                  @click="jumpToItem(block.startItemIndex)"
                >
                  Deletreo “{{ block.sourceWord }}”:
                </button>
                <div class="spell-group-letters">
                  <button
                    v-for="(ch, lIdx) in block.letters"
                    :key="`${block.id}-${lIdx}-${ch}`"
                    type="button"
                    class="queue-step-chip letter"
                    :class="{
                      active: isSpellLetterActive(block, lIdx),
                      passed: isSpellLetterPassed(block, lIdx)
                    }"
                    @click="jumpToItem(block.startItemIndex + lIdx, true)"
                  >
                    {{ ch }}
                  </button>
                </div>
              </div>
            </template>
          </div>
          <p v-else class="small-muted avatar-empty-queue">
            Escribe una frase o elige un ejemplo rápido para generar la secuencia en señas.
          </p>
        </div>

        <!-- Controles de reproducción y voz opcional -->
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
            <button
              v-if="ttsSupported"
              type="button"
              class="button secondary voice-toggle-btn"
              :class="{ active: voiceEnabled, speaking: voiceEnabled && isVoiceSpeaking }"
              :aria-pressed="voiceEnabled ? 'true' : 'false'"
              :title="voiceEnabled ? 'Voz neuronal femenina activa (pulsa para silenciar)' : 'Activar voz neuronal femenina'"
              @click="onToggleVoice"
            >
              <svg><use :href="voiceEnabled ? '#i-volume' : '#i-volume-off'"/></svg>
              {{ voiceButtonStatus }}
            </button>
          </div>

          <div class="avatar-playback-right">
            <div class="spell-speed-group" role="group" aria-label="Velocidad del avatar">
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 0.7 }"
              @click="setPlaybackSpeed(0.7)"
            >
              Lento
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 1 }"
              @click="setPlaybackSpeed(1)"
            >
              Normal
            </button>
            <button
              type="button"
              class="filter-chip"
              :class="{ active: playbackSpeed === 1.4 }"
              @click="setPlaybackSpeed(1.4)"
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
        </div>
      </section>

      <!-- Panel de entrada de texto, voz y catálogo -->
      <section class="translation-card avatar-input-card" aria-label="Entrada en español">
        <div class="output-heading">
          <span>MENSAJE DEL OYENTE</span>
          <span class="output-language">Español → Glosa LSM</span>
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

        <!-- Desglose transparente: español del oyente -> glosa LSM -->
        <div v-if="summaryTokens.length" class="avatar-gloss-box">
          <div class="avatar-gloss-header">
            <span class="eyebrow">TRADUCCIÓN A GLOSA LSM</span>
            <span class="small-muted">
              {{ signMatchCount }} {{ signMatchCount === 1 ? 'seña' : 'señas' }}
              <template v-if="spellFallbackCount">
                · {{ spellFallbackCount }} {{ spellFallbackCount === 1 ? 'deletreo' : 'deletreos' }}
              </template>
            </span>
          </div>
          <div class="avatar-gloss-chips">
            <button
              v-for="(tok, idx) in summaryTokens"
              :key="idx + '-' + tok.label"
              type="button"
              class="gloss-chip clickable"
              :class="[tok.type, { active: isActivelyAnimating && activeBlockIndex === idx }]"
              @click="jumpToItem(wordBlocks[idx]?.startItemIndex || 0)"
            >
              <em v-if="tok.type === 'sign' && tok.showSourceHint" class="gloss-source-word">“{{ tok.sourceWord }}” →</em>
              <strong>{{ tok.type === 'spell' ? `“${tok.sourceWord}” (${tok.label})` : tok.label }}</strong>
              <small>{{ tok.type === 'sign' ? 'Seña' : 'Deletreo 3D' }}</small>
            </button>
            <span v-if="detectedQuestion" class="gloss-chip tone">
              <small>Expresión: Pregunta</small>
            </span>
            <span v-else-if="detectedNegation" class="gloss-chip tone">
              <small>Expresión: Negación</small>
            </span>
          </div>

          <div v-if="omittedWords.length || hasAdaptedRoots || reorderedQuestion" class="lsm-grammar-notes">
            <p v-if="hasAdaptedRoots">
              <strong>Raíz LSM:</strong> los verbos conjugados se signan en su forma base (infinitivo).
            </p>
            <p v-if="omittedWords.length">
              <strong>Conectores omitidos:</strong> {{ omittedWords.map(w => `“${w}”`).join(', ') }} (la LSM no usa artículos ni verbos copulativos de enlace).
            </p>
            <p v-if="reorderedQuestion">
              <strong>Orden interrogativo LSM:</strong> la seña de pregunta se coloca al final de la oración.
            </p>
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
              :class="{ active: inputText.trim() === phrase }"
              @click="useQuickPhrase(phrase)"
            >
              {{ phrase }}
            </button>
          </div>
        </div>

        <!-- Catálogo de las 40 señas verificadas con filtro por categoría -->
        <div class="avatar-section-block">
          <span class="eyebrow">SEÑAS COTIDIANAS VERIFICADAS ({{ LSM_SIGN_LIST.length }})</span>
          <div class="catalog-category-tabs" role="tablist" aria-label="Categorías de señas LSM">
            <button
              v-for="cat in SIGN_CATEGORIES"
              :key="cat"
              type="button"
              role="tab"
              :aria-selected="selectedCategory === cat"
              class="catalog-cat-pill"
              :class="{ active: selectedCategory === cat }"
              @click="selectedCategory = cat"
            >
              {{ cat }} <span>{{ categoryCount(cat) }}</span>
            </button>
          </div>
          <div class="available-signs-chips">
            <button
              v-for="sign in filteredCatalogSigns"
              :key="sign.id"
              type="button"
              class="sign-chip clickable"
              :class="{ active: isActivelyAnimating && currentItem?.signId === sign.id }"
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
          Glosa LSM verificada: 40 señas cotidianas + deletreo dactilológico 3D automático.
        </div>
      </section>
    </div>
  </section>
</template>

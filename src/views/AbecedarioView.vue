<script setup>
import { ref, computed, onBeforeUnmount } from 'vue';
import alphabetData from '@/data/abecedario-lsm.json';
import HandAlphabetSvg from '@/components/HandAlphabetSvg.vue';
import { state, showView, trainLetterInCamera, toast } from '@/data/store.js';

const progressStorageKey = 'sena-lsm-alphabet-progress-v1';
const letters = alphabetData.letters;

const activeTab = ref('explore'); // 'explore' | 'spell' | 'practice'
const selectedLetterCode = ref('A');
const activeFingerId = ref('');
const filterMode = ref('all'); // 'all' | 'static' | 'dynamic' | 'learned'

// Progreso de letras aprendidas guardado en localStorage
const learnedLetters = ref([]);
try {
  const saved = JSON.parse(localStorage.getItem(progressStorageKey) || '[]');
  if (Array.isArray(saved)) {
    learnedLetters.value = saved.filter(l => typeof l === 'string');
  }
} catch {
  learnedLetters.value = [];
}

function saveLearnedProgress() {
  try {
    localStorage.setItem(progressStorageKey, JSON.stringify(learnedLetters.value));
  } catch {
    // Ignorar error de cuota
  }
}

const currentLetter = computed(() => {
  return letters.find(item => item.letter === selectedLetterCode.value) || letters[0];
});

const currentIndex = computed(() => {
  return letters.findIndex(item => item.letter === currentLetter.value.letter);
});

const isCurrentLearned = computed(() => {
  return learnedLetters.value.includes(currentLetter.value.letter);
});

const learnedPercent = computed(() => {
  return Math.round((learnedLetters.value.length / letters.length) * 100);
});

const filteredLetters = computed(() => {
  if (filterMode.value === 'static') return letters.filter(l => l.type === 'static');
  if (filterMode.value === 'dynamic') return letters.filter(l => l.type === 'dynamic');
  if (filterMode.value === 'learned') return letters.filter(l => learnedLetters.value.includes(l.letter));
  return letters;
});

function selectLetter(letter) {
  selectedLetterCode.value = letter;
}

function prevLetter() {
  const idx = (currentIndex.value - 1 + letters.length) % letters.length;
  selectedLetterCode.value = letters[idx].letter;
}

function nextLetter() {
  const idx = (currentIndex.value + 1) % letters.length;
  selectedLetterCode.value = letters[idx].letter;
}

function toggleLearned(letterCode) {
  const code = letterCode || currentLetter.value.letter;
  const idx = learnedLetters.value.indexOf(code);
  if (idx >= 0) {
    learnedLetters.value.splice(idx, 1);
    toast(`Letra ${code} marcada como por repasar.`);
  } else {
    learnedLetters.value.push(code);
    toast(`Letra ${code} marcada como aprendida.`);
  }
  saveLearnedProgress();
}

function practiceInCamera() {
  trainLetterInCamera(currentLetter.value.letter);
}

// --- MODO 2: DELETREO INTERACTIVO ---
const spellInput = ref('HOLA');
const spellIndex = ref(0);
const spellStepKey = ref(0);
const isPlayingSpell = ref(false);
const spellLoop = ref(true);
const spellSpeedMs = ref(1200);
let spellTimer = null;

const spellTransitionMs = computed(() => {
  return Math.round(spellSpeedMs.value * 0.58);
});

const spellProgressPercent = computed(() => {
  const len = normalizedSpellSequence.value.length;
  if (!len) return 0;
  return Math.round(((spellIndex.value + 1) / len) * 100);
});

const normalizedSpellSequence = computed(() => {
  const raw = spellInput.value.toLocaleUpperCase('es-MX');
  const clean = [];
  for (const ch of raw) {
    const normalized = ch === 'Ñ' ? 'Ñ' : ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (letters.some(l => l.letter === normalized)) {
      clean.push(normalized);
    }
  }
  return clean;
});

const currentSpellLetterData = computed(() => {
  const code = normalizedSpellSequence.value[spellIndex.value] || 'A';
  return letters.find(l => l.letter === code) || letters[0];
});

function stopSpellPlayback() {
  isPlayingSpell.value = false;
  if (spellTimer) {
    clearInterval(spellTimer);
    spellTimer = null;
  }
}

function startSpellPlayback() {
  if (!normalizedSpellSequence.value.length) return;
  stopSpellPlayback();
  if (spellIndex.value >= normalizedSpellSequence.value.length - 1) {
    spellIndex.value = 0;
    spellStepKey.value++;
  }
  isPlayingSpell.value = true;
  spellTimer = setInterval(() => {
    if (spellIndex.value < normalizedSpellSequence.value.length - 1) {
      spellIndex.value++;
      spellStepKey.value++;
    } else if (spellLoop.value && normalizedSpellSequence.value.length > 1) {
      spellIndex.value = 0;
      spellStepKey.value++;
    } else {
      stopSpellPlayback();
    }
  }, spellSpeedMs.value);
}

function selectSpellIndex(idx) {
  stopSpellPlayback();
  spellIndex.value = idx;
  spellStepKey.value++;
}

function toggleSpellPlayback() {
  if (isPlayingSpell.value) {
    stopSpellPlayback();
  } else {
    startSpellPlayback();
  }
}

function onSpellInputChange() {
  stopSpellPlayback();
  spellIndex.value = 0;
  spellStepKey.value++;
}

function changeSpellSpeed(ms) {
  spellSpeedMs.value = ms;
  if (isPlayingSpell.value) {
    startSpellPlayback();
  }
}

// --- MODO 3: PRÁCTICA INTERACTIVA (RETO) ---
const quizTarget = ref(letters[0]);
const quizOptions = ref([]);
const quizSelected = ref('');
const quizAnswered = ref(false);
const quizScore = ref(0);
const quizStreak = ref(0);
const quizTotal = ref(0);

function generateQuizQuestion() {
  quizAnswered.value = false;
  quizSelected.value = '';
  const target = letters[Math.floor(Math.random() * letters.length)];
  quizTarget.value = target;

  const distractors = letters
    .filter(l => l.letter !== target.letter)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  quizOptions.value = [target, ...distractors].sort(() => Math.random() - 0.5);
}

function answerQuiz(optionLetter) {
  if (quizAnswered.value) return;
  quizSelected.value = optionLetter;
  quizAnswered.value = true;
  quizTotal.value++;

  if (optionLetter === quizTarget.value.letter) {
    quizScore.value++;
    quizStreak.value++;
    if (!learnedLetters.value.includes(optionLetter)) {
      learnedLetters.value.push(optionLetter);
      saveLearnedProgress();
    }
  } else {
    quizStreak.value = 0;
  }
}

function switchTab(tab) {
  stopSpellPlayback();
  activeTab.value = tab;
  if (tab === 'practice' && !quizOptions.value.length) {
    generateQuizQuestion();
  }
}

generateQuizQuestion();

onBeforeUnmount(() => {
  stopSpellPlayback();
});
</script>

<template>
  <section id="alphabet-view" class="page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">DACTILOLOGÍA INTERACTIVA EN LSM</div>
        <h1>El abecedario en tus manos<span>.</span></h1>
        <p>Explora las 27 letras de la Lengua de Señas Mexicana, deletrea palabras en tiempo real y pon a prueba tu memoria visual.</p>
      </div>
      <div class="alphabet-progress-card">
        <div class="alphabet-progress-header">
          <span>PROGRESO DE APRENDIZAJE</span>
          <strong>{{ learnedLetters.length }} / {{ letters.length }} letras ({{ learnedPercent }}%)</strong>
        </div>
        <div class="progress-track">
          <span :style="{ width: learnedPercent + '%' }"></span>
        </div>
      </div>
    </div>

    <!-- Pestañas de modos interactivos -->
    <div class="alphabet-mode-tabs" role="tablist" aria-label="Modos de aprendizaje del abecedario">
      <button
        type="button"
        role="tab"
        class="alphabet-mode-tab"
        :class="{ active: activeTab === 'explore' }"
        :aria-selected="activeTab === 'explore' ? 'true' : 'false'"
        @click="switchTab('explore')"
      >
        <svg><use href="#i-alphabet"/></svg> Explorar letras
      </button>
      <button
        type="button"
        role="tab"
        class="alphabet-mode-tab"
        :class="{ active: activeTab === 'spell' }"
        :aria-selected="activeTab === 'spell' ? 'true' : 'false'"
        @click="switchTab('spell')"
      >
        <svg><use href="#i-play"/></svg> Deletrear palabra
      </button>
      <button
        type="button"
        role="tab"
        class="alphabet-mode-tab"
        :class="{ active: activeTab === 'practice' }"
        :aria-selected="activeTab === 'practice' ? 'true' : 'false'"
        @click="switchTab('practice')"
      >
        <svg><use href="#i-spark"/></svg> Reto interactivo
      </button>
    </div>

    <!-- MODO 1: EXPLORAR LETRAS -->
    <div v-if="activeTab === 'explore'" class="alphabet-workspace">
      <div class="alphabet-selector-bar">
        <div class="alphabet-filters">
          <button
            type="button"
            class="filter-chip"
            :class="{ active: filterMode === 'all' }"
            @click="filterMode = 'all'"
          >
            Todas ({{ letters.length }})
          </button>
          <button
            type="button"
            class="filter-chip"
            :class="{ active: filterMode === 'static' }"
            @click="filterMode = 'static'"
          >
            Estáticas (21)
          </button>
          <button
            type="button"
            class="filter-chip"
            :class="{ active: filterMode === 'dynamic' }"
            @click="filterMode = 'dynamic'"
          >
            Con movimiento (6)
          </button>
          <button
            type="button"
            class="filter-chip"
            :class="{ active: filterMode === 'learned' }"
            @click="filterMode = 'learned'"
          >
            Aprendidas ({{ learnedLetters.length }})
          </button>
        </div>

        <div class="alphabet-keys-grid" role="listbox" aria-label="Letras del abecedario LSM">
          <button
            v-for="item in filteredLetters"
            :key="item.letter"
            type="button"
            class="letter-key"
            :class="{
              active: item.letter === currentLetter.letter,
              learned: learnedLetters.includes(item.letter),
              dynamic: item.type === 'dynamic'
            }"
            @click="selectLetter(item.letter)"
          >
            <span class="letter-key-char">{{ item.letter }}</span>
            <span v-if="learnedLetters.includes(item.letter)" class="letter-key-check" aria-hidden="true">
              <svg><use href="#i-check"/></svg>
            </span>
          </button>
        </div>
      </div>

      <div class="workspace-grid alphabet-detail-grid">
        <!-- Visor interactivo SVG de la mano -->
        <div class="camera-card alphabet-visual-card">
          <div class="card-heading">
            <h2><svg><use href="#i-hand"/></svg> Configuración anatómica · Letra {{ currentLetter.letter }}</h2>
            <div class="alphabet-nav-arrows">
              <button type="button" class="icon-button" aria-label="Letra anterior" @click="prevLetter">
                <svg><use href="#i-arrow-left"/></svg>
              </button>
              <span class="small-muted">{{ currentIndex + 1 }} de {{ letters.length }}</span>
              <button type="button" class="icon-button" aria-label="Siguiente letra" @click="nextLetter">
                <svg><use href="#i-arrow"/></svg>
              </button>
            </div>
          </div>

          <HandAlphabetSvg
            :letter-data="currentLetter"
            :active-finger="activeFingerId"
            :show-letter-nav="true"
            @select-finger="id => (activeFingerId = id)"
            @prev-letter="prevLetter"
            @next-letter="nextLetter"
          >
            <template #fullscreen-panel>
              <div class="fs-panel-section">
                <span class="fs-panel-label">Filtrar letras</span>
                <div class="fs-chips-wrap">
                  <button type="button" class="fs-cat-chip" :class="{ active: filterMode === 'all' }" @click="filterMode = 'all'">Todas ({{ letters.length }})</button>
                  <button type="button" class="fs-cat-chip" :class="{ active: filterMode === 'static' }" @click="filterMode = 'static'">Estáticas</button>
                  <button type="button" class="fs-cat-chip" :class="{ active: filterMode === 'dynamic' }" @click="filterMode = 'dynamic'">Con movimiento</button>
                </div>
                <div class="fs-letters-grid">
                  <button
                    v-for="item in filteredLetters"
                    :key="'fs-exp-' + item.letter"
                    type="button"
                    class="fs-letter-key"
                    :class="{ active: item.letter === currentLetter.letter, learned: learnedLetters.includes(item.letter) }"
                    @click="selectLetter(item.letter)"
                  >
                    {{ item.letter }}
                  </button>
                </div>
              </div>

              <div class="fs-panel-section">
                <span class="fs-panel-label">Inspector de dedos</span>
                <div class="fs-chips-wrap">
                  <button
                    v-for="finger in currentLetter.fingers"
                    :key="'fs-f-' + finger.id"
                    type="button"
                    class="fs-mini-chip"
                    :class="{ active: activeFingerId === finger.id }"
                    @click="activeFingerId = activeFingerId === finger.id ? '' : finger.id"
                  >
                    {{ finger.label }}
                  </button>
                </div>
                <p class="fs-panel-note">
                  {{
                    activeFingerId
                      ? currentLetter.fingers.find(f => f.id === activeFingerId)?.detail
                      : currentLetter.summary
                  }}
                </p>
              </div>

              <div class="fs-panel-section">
                <span class="fs-panel-label">Cómo hacer la letra {{ currentLetter.letter }}</span>
                <p v-for="(step, idx) in currentLetter.steps" :key="'fs-st-' + idx" class="fs-panel-step">
                  <strong>0{{ idx + 1 }}.</strong> {{ step }}
                </p>
                <button
                  type="button"
                  class="fs-hud-btn"
                  :class="{ 'primary-fs': isCurrentLearned }"
                  @click="toggleLearned(currentLetter.letter)"
                >
                  <svg><use href="#i-check"/></svg>
                  {{ isCurrentLearned ? 'Letra aprendida' : 'Marcar como aprendida' }}
                </button>
              </div>
            </template>
          </HandAlphabetSvg>

          <div class="finger-inspector">
            <span class="eyebrow">INSPECTOR DE DEDOS (TOCA UNO PARA RESALTARLO EN 3D)</span>
            <div class="finger-pills">
              <button
                v-for="finger in currentLetter.fingers"
                :key="finger.id"
                type="button"
                class="finger-pill"
                :class="{ active: activeFingerId === finger.id }"
                @click="activeFingerId = activeFingerId === finger.id ? '' : finger.id"
              >
                <strong>{{ finger.label }}</strong>
                <span>{{ finger.state }}</span>
              </button>
            </div>
            <p v-if="activeFingerId" class="finger-detail-box">
              <strong>{{ currentLetter.fingers.find(f => f.id === activeFingerId)?.label }}:</strong>
              {{ currentLetter.fingers.find(f => f.id === activeFingerId)?.detail }}
            </p>
            <p v-else class="finger-detail-box">
              Selecciona cualquier dedo arriba o directamente sobre la escultura 3D para inspeccionar su postura exacta.
            </p>
          </div>
        </div>

        <!-- Panel de guía paso a paso y acciones -->
        <div class="translation-card alphabet-info-card">
          <div class="alphabet-info-body">
            <div class="alphabet-letter-header">
              <div class="alphabet-big-badge">{{ currentLetter.letter }}</div>
              <div>
                <span class="eyebrow">LETRA {{ currentLetter.name.toUpperCase() }} · {{ currentLetter.orientation.toUpperCase() }}</span>
                <h2>{{ currentLetter.summary }}</h2>
              </div>
            </div>

            <div class="alphabet-steps-list">
              <span class="eyebrow">CÓMO HACER LA SEÑA PASO A PASO</span>
              <div
                v-for="(step, idx) in currentLetter.steps"
                :key="idx"
                class="alphabet-step-item"
              >
                <span class="alphabet-step-num">0{{ idx + 1 }}</span>
                <p>{{ step }}</p>
              </div>
            </div>

            <div class="onboarding-box alphabet-tip-box">
              <span class="eyebrow">CLAVE PARA DISTINGUIRLA EN LSM</span>
              <p>{{ currentLetter.tip }}</p>
              <div class="alphabet-example-word">
                <span>Palabra de ejemplo:</span>
                <strong>{{ currentLetter.exampleWord }}</strong>
              </div>
            </div>
          </div>

          <div class="alphabet-card-actions">
            <button
              type="button"
              class="button secondary"
              :class="{ 'learned-btn-active': isCurrentLearned }"
              @click="toggleLearned(currentLetter.letter)"
            >
              <svg><use href="#i-check"/></svg>
              {{ isCurrentLearned ? 'Letra aprendida' : 'Marcar como aprendida' }}
            </button>
            <button
              v-if="state.creatorMode"
              type="button"
              class="button primary"
              @click="practiceInCamera"
            >
              <svg><use href="#i-camera"/></svg> Entrenar letra en cámara
            </button>
            <button
              v-else
              type="button"
              class="button primary"
              @click="showView('translator')"
            >
              <svg><use href="#i-camera"/></svg> Ir al traductor
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- MODO 2: DELETREO INTERACTIVO -->
    <div v-else-if="activeTab === 'spell'" class="workspace-grid alphabet-detail-grid">
      <div class="camera-card alphabet-visual-card">
        <div class="card-heading">
          <h2><svg><use href="#i-play"/></svg> Simulador de deletreo en tiempo real</h2>
          <span class="small-muted">
            {{
              normalizedSpellSequence.length
                ? `Letra ${spellIndex + 1} de ${normalizedSpellSequence.length}`
                : 'Escribe una palabra'
            }}
          </span>
        </div>

        <HandAlphabetSvg
          :letter-data="currentSpellLetterData"
          :active-finger="activeFingerId"
          :lock-camera="true"
          :transition-ms="spellTransitionMs"
          :step-key="spellStepKey"
          :show-spell-controls="Boolean(normalizedSpellSequence.length)"
          :is-playing-spell="isPlayingSpell"
          @select-finger="id => (activeFingerId = id)"
          @toggle-spell-play="toggleSpellPlayback"
        >
          <template #fullscreen-panel>
            <div class="fs-panel-section">
              <label class="fs-panel-label" for="fs-spell-word-input">Palabra a deletrear</label>
              <input
                id="fs-spell-word-input"
                v-model="spellInput"
                class="fs-text-input"
                type="text"
                maxlength="24"
                placeholder="Ej. HOLA"
                autocomplete="off"
                @input="onSpellInputChange"
              >
              <button
                type="button"
                class="fs-hud-btn primary-fs"
                :disabled="!normalizedSpellSequence.length"
                @click="toggleSpellPlayback"
              >
                <svg><use :href="isPlayingSpell ? '#i-pause' : '#i-play'"/></svg>
                {{ isPlayingSpell ? 'Pausar deletreo' : 'Reproducir deletreo' }}
              </button>
            </div>

            <div class="fs-panel-section">
              <span class="fs-panel-label">Velocidad y bucle</span>
              <div class="fs-chips-wrap">
                <button type="button" class="fs-mini-chip" :class="{ active: spellSpeedMs === 1800 }" @click="changeSpellSpeed(1800)">Lento</button>
                <button type="button" class="fs-mini-chip" :class="{ active: spellSpeedMs === 1200 }" @click="changeSpellSpeed(1200)">Normal</button>
                <button type="button" class="fs-mini-chip" :class="{ active: spellSpeedMs === 700 }" @click="changeSpellSpeed(700)">Rápido</button>
                <button type="button" class="fs-mini-chip" :class="{ active: spellLoop }" @click="spellLoop = !spellLoop">Bucle</button>
              </div>
            </div>

            <div v-if="normalizedSpellSequence.length" class="fs-panel-section">
              <span class="fs-panel-label">Secuencia de letras ({{ spellIndex + 1 }}/{{ normalizedSpellSequence.length }})</span>
              <div class="fs-letters-grid">
                <button
                  v-for="(char, idx) in normalizedSpellSequence"
                  :key="'fs-sp-' + idx + '-' + char"
                  type="button"
                  class="fs-letter-key"
                  :class="{ active: idx === spellIndex, learned: idx < spellIndex }"
                  @click="selectSpellIndex(idx)"
                >
                  {{ char }}
                </button>
              </div>
              <p class="fs-panel-note">
                <strong>Letra {{ currentSpellLetterData.letter }}:</strong> {{ currentSpellLetterData.summary }}
              </p>
            </div>
          </template>
        </HandAlphabetSvg>

        <div class="spell-timeline-wrap">
          <div class="progress-track spell-progress-track">
            <span :style="{ width: spellProgressPercent + '%' }"></span>
          </div>
          <div class="spell-sequence-strip">
            <button
              v-for="(char, idx) in normalizedSpellSequence"
              :key="idx + '-' + char"
              type="button"
              class="spell-char-tile"
              :class="{ active: idx === spellIndex, passed: idx < spellIndex }"
              @click="selectSpellIndex(idx)"
            >
              {{ char }}
            </button>
          </div>
        </div>
      </div>

      <div class="translation-card alphabet-info-card">
        <div class="alphabet-info-body">
          <span class="eyebrow">LABORATORIO DE DELETREO DACTILOLÓGICO</span>
          <h2 class="spell-heading">Convierte cualquier palabra en una secuencia de señas.</h2>
          <p class="small-muted">Escribe tu nombre o una palabra para observar cómo se articula letra por letra en LSM.</p>

          <label class="field-label" for="spell-word-input">Palabra a deletrear</label>
          <input
            id="spell-word-input"
            v-model="spellInput"
            type="text"
            maxlength="24"
            placeholder="Escribe una palabra, ej. HOLA"
            autocomplete="off"
            @input="onSpellInputChange"
          >

          <div class="spell-controls-row">
            <button
              type="button"
              class="button primary"
              :disabled="!normalizedSpellSequence.length"
              @click="toggleSpellPlayback"
            >
              <svg><use :href="isPlayingSpell ? '#i-pause' : '#i-play'"/></svg>
              {{ isPlayingSpell ? 'Pausar deletreo' : 'Reproducir deletreo' }}
            </button>

            <div class="spell-speed-group" role="group" aria-label="Velocidad de deletreo">
              <button
                type="button"
                class="filter-chip"
                :class="{ active: spellSpeedMs === 1800 }"
                @click="changeSpellSpeed(1800)"
              >
                Lento
              </button>
              <button
                type="button"
                class="filter-chip"
                :class="{ active: spellSpeedMs === 1200 }"
                @click="changeSpellSpeed(1200)"
              >
                Normal
              </button>
              <button
                type="button"
                class="filter-chip"
                :class="{ active: spellSpeedMs === 700 }"
                @click="changeSpellSpeed(700)"
              >
                Rápido
              </button>
              <button
                type="button"
                class="filter-chip"
                :class="{ active: spellLoop }"
                @click="spellLoop = !spellLoop"
                title="Repetir palabra continuamente"
              >
                Bucle
              </button>
            </div>
          </div>

          <div v-if="normalizedSpellSequence.length" class="onboarding-box spell-current-box">
            <span class="eyebrow">LETRA ACTUAL: {{ currentSpellLetterData.letter }} ({{ currentSpellLetterData.categoryLabel.toUpperCase() }})</span>
            <h3>{{ currentSpellLetterData.summary }}</h3>
            <p>{{ currentSpellLetterData.steps[0] }} {{ currentSpellLetterData.steps[1] }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- MODO 3: RETO INTERACTIVO (PRÁCTICA) -->
    <div v-else-if="activeTab === 'practice'" class="workspace-grid alphabet-detail-grid">
      <div class="camera-card alphabet-visual-card">
        <div class="card-heading">
          <h2><svg><use href="#i-spark"/></svg> Identifica la seña en pantalla</h2>
          <span class="small-muted">Racha: {{ quizStreak }} · Aciertos: {{ quizScore }} / {{ quizTotal }}</span>
        </div>

        <HandAlphabetSvg
          :letter-data="quizTarget"
          :active-finger="activeFingerId"
          :hide-letter-badge="!quizAnswered"
          @select-finger="id => (activeFingerId = id)"
        >
          <template #fullscreen-panel>
            <div class="fs-panel-section">
              <span class="fs-panel-label">Reto · Racha {{ quizStreak }} ({{ quizScore }}/{{ quizTotal }})</span>
              <p class="fs-panel-note">{{ quizTarget.summary }}</p>
              <div class="fs-phrases-list">
                <button
                  v-for="opt in quizOptions"
                  :key="'fs-q-' + opt.letter"
                  type="button"
                  class="fs-phrase-btn"
                  :class="{
                    active: quizAnswered && opt.letter === quizTarget.letter,
                    wrong: quizAnswered && quizSelected === opt.letter && opt.letter !== quizTarget.letter
                  }"
                  :disabled="quizAnswered"
                  @click="answerQuiz(opt.letter)"
                >
                  <strong>{{ opt.letter }}</strong> · Letra {{ opt.name }}
                </button>
              </div>
              <p v-if="quizAnswered" class="fs-panel-note">
                <strong>{{ quizSelected === quizTarget.letter ? 'Correcto:' : 'Respuesta:' }}</strong>
                Letra {{ quizTarget.letter }} ({{ quizTarget.name }}). {{ quizTarget.tip }}
              </p>
              <button type="button" class="fs-hud-btn primary-fs" @click="generateQuizQuestion">
                <svg><use href="#i-refresh"/></svg> Siguiente letra
              </button>
            </div>
          </template>
        </HandAlphabetSvg>
      </div>

      <div class="translation-card alphabet-info-card">
        <div class="alphabet-info-body">
          <span class="eyebrow"> ENTRENAMIENTO DE MEMORIA VISUAL</span>
          <h2 class="spell-heading">¿A qué letra del abecedario LSM corresponde esta postura?</h2>

          <div class="onboarding-box quiz-clue-box">
            <span class="eyebrow">PISTA ANATÓMICA ({{ quizTarget.orientation.toUpperCase() }})</span>
            <p>{{ quizTarget.summary }}</p>
          </div>

          <div class="quiz-options-grid">
            <button
              v-for="opt in quizOptions"
              :key="opt.letter"
              type="button"
              class="quiz-option-btn"
              :class="{
                correct: quizAnswered && opt.letter === quizTarget.letter,
                wrong: quizAnswered && quizSelected === opt.letter && opt.letter !== quizTarget.letter
              }"
              :disabled="quizAnswered"
              @click="answerQuiz(opt.letter)"
            >
              <span class="quiz-option-letter">{{ opt.letter }}</span>
              <span class="quiz-option-name">Letra {{ opt.name }}</span>
            </button>
          </div>

          <div v-if="quizAnswered" class="quiz-feedback-box" :class="{ ok: quizSelected === quizTarget.letter }">
            <strong>
              {{
                quizSelected === quizTarget.letter
                  ? `Correcto: es la letra ${quizTarget.letter} (${quizTarget.name}).`
                  : `Respuesta correcta: Letra ${quizTarget.letter} (${quizTarget.name}).`
              }}
            </strong>
            <p>{{ quizTarget.tip }}</p>
          </div>
        </div>

        <div class="alphabet-card-actions">
          <button type="button" class="button primary full" @click="generateQuizQuestion">
            <svg><use href="#i-refresh"/></svg> Siguiente letra de práctica
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

import { reactive, computed } from 'vue';
import {
  DEFAULT_WORDS,
  MIN_SAMPLES,
  encodeHands,
  resample,
  classify,
  validateVocabulary,
  wordRequiresTwoHands,
  findConflictingWord
} from './recognizer.js';
import bundledVocabulary from './sena-vocabulario.json';

const storageKey = 'sena-lsm-vocabulary-v1';
const creatorSessionKey = 'sena-lsm-creator-mode';

// Modo Creador restringido estrictamente al entorno local de desarrollo (bloqueado en producción)
export const isDevEnv = Boolean(import.meta.env.DEV);

// Configuración de tiempos de captura, carga y privacidad de cámara
export const PREPARE_SECONDS = 3;            // Cuenta regresiva para prepararse (segundos)
export const RECORD_SECONDS = 3;             // Duración de grabación/reconocimiento (segundos)
export const INITIAL_LOAD_MS = 2400;         // Duración mínima de pantalla de carga (ms)
export const CAMERA_IDLE_TIMEOUT_MS = 5 * 60 * 1000; // Apagado automático por inactividad (5 min)
export const CAMERA_HIDDEN_TIMEOUT_MS = 30 * 1000;   // Apagado automático si cambias de pestaña (30 s)

const connections = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];

function getInitialWords() {
  try {
    return validateVocabulary(bundledVocabulary);
  } catch {
    return DEFAULT_WORDS.map(label => ({ label, samples: [] }));
  }
}

export const state = reactive({
  words: getInitialWords(),
  selectedWordIndex: 0,
  mode: 'translation',
  currentView: 'translator',
  streamActive: false,
  modelReady: false,
  starting: false,
  capturing: false,
  recordingPhase: false,
  captureOverlayVisible: false,
  captureCount: '3',
  captureInstruction: 'Prepárate',
  cameraStatusText: 'Cámara apagada',
  cameraAlert: null, // { type: 'warning' | 'error' | 'info', title: string, message: string }
  liveHintVisible: false,
  liveHintText: 'Mantén tus manos dentro del encuadre',
  mirror: true,
  showPoints: true,
  transcript: '',
  resultMessage: 'Esperando tu primera seña',
  resultStatus: '',
  trainingStatusOverride: '',
  trainingConflictWarning: '',
  toastMessage: '',
  toastVisible: false,
  wordDialogOpen: false,
  wordError: '',
  confirmDialog: {
    open: false,
    eyebrow: 'CONFIRMACIÓN',
    title: '',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    danger: false
  },
  creatorMode:
    isDevEnv &&
    typeof sessionStorage !== 'undefined' &&
    sessionStorage.getItem(creatorSessionKey) === '1',
  appLoading: true,
  splashDocking: false,
  loadingProgress: 8,
  loadingStageText: 'Cargando diccionario de señas…'
});

let stream = null;
let worker = null;
let modelPromise = null;
let processing = false;
let captureFrames = null;
let captureToken = 0;
let lastFrameTime = 0;
let lastVideoTime = -1;
let animation = 0;
let toastTimer = 0;
let cameraIdleTimer = 0;
let cameraHiddenTimer = 0;
let cameraGeneration = 0;
let videoEl = null;
let canvasEl = null;
let routerInstance = null;
let confirmResolver = null;

export function setRouterInstance(router) {
  routerInstance = router;
}

export function bindViewportElements(video, canvas) {
  videoEl = video;
  canvasEl = canvas;
  if (stream && videoEl && videoEl.srcObject !== stream) {
    videoEl.srcObject = stream;
  }
}

export function toast(message) {
  clearTimeout(toastTimer);
  state.toastMessage = message;
  state.toastVisible = true;
  toastTimer = setTimeout(() => {
    state.toastVisible = false;
  }, 4500);
}

export function setCameraAlert(type, title, message) {
  state.cameraAlert = { type, title, message };
}

export function clearCameraAlert() {
  state.cameraAlert = null;
}

export function requestConfirm({
  eyebrow = 'CONFIRMACIÓN',
  title = '¿Continuar?',
  message = '',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  danger = false
}) {
  return new Promise(resolve => {
    confirmResolver = resolve;
    state.confirmDialog = {
      open: true,
      eyebrow,
      title,
      message,
      confirmText,
      cancelText,
      danger
    };
  });
}

export function resolveConfirm(accepted) {
  state.confirmDialog.open = false;
  if (confirmResolver) {
    const fn = confirmResolver;
    confirmResolver = null;
    fn(Boolean(accepted));
  }
}

function saveToDisk(payload) {
  if (!isDevEnv || !state.creatorMode || typeof fetch === 'undefined') return;
  fetch('/api/vocabulary', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Sena-Creator': '1'
    },
    body: JSON.stringify(payload)
  }).catch(() => {
    // En producción estática sin servidor Vite se utiliza solo almacenamiento local
  });
}

function countTotalSamples(wordsList) {
  return wordsList.reduce((sum, w) => sum + (w.samples?.length || 0), 0);
}

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const localWords = validateVocabulary(JSON.parse(saved));
    const bundledWords = getInitialWords();
    if (countTotalSamples(localWords) > countTotalSamples(bundledWords)) {
      state.words = localWords;
    } else {
      state.words = bundledWords;
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, words: state.words }));
    }
  } else {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, words: state.words }));
  }
} catch {
  setTimeout(() => toast('Se cargó el diccionario oficial del proyecto.'), 100);
}

// Sincronización inicial con el archivo en disco (solo en modo desarrollo local)
if (isDevEnv && typeof fetch !== 'undefined') {
  fetch('/api/vocabulary')
    .then(r => (r.ok ? r.json() : null))
    .then(diskData => {
      if (!diskData) return;
      const diskWords = validateVocabulary(diskData);
      if (countTotalSamples(diskWords) >= countTotalSamples(state.words) && diskWords.length >= state.words.length) {
        state.words = diskWords;
        localStorage.setItem(storageKey, JSON.stringify({ version: 1, words: state.words }));
      } else if (state.creatorMode && countTotalSamples(state.words) > countTotalSamples(diskWords)) {
        saveToDisk({ version: 1, words: state.words });
      }
    })
    .catch(() => {});
}

export function persist() {
  const payload = { version: 1, words: state.words };
  saveToDisk(payload);
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload));
    return true;
  } catch {
    toast('El almacenamiento del navegador está lleno. Exporta un respaldo JSON antes de salir.');
    return false;
  }
}

export const selectedWord = computed(() => {
  return state.words[state.selectedWordIndex] || state.words[0] || { label: '', samples: [] };
});

export const readyWords = computed(() => {
  return state.words.filter(w => w.samples.length >= MIN_SAMPLES);
});

export const readyWordsMeta = computed(() => {
  return readyWords.value.map(word => ({
    label: word.label,
    twoHands: wordRequiresTwoHands(word)
  }));
});

export const readyCount = computed(() => {
  return readyWords.value.length;
});

export const totalTargetSamples = computed(() => {
  return state.words.length * MIN_SAMPLES;
});

export const doneTargetSamples = computed(() => {
  return state.words.reduce((s, w) => s + Math.min(w.samples.length, MIN_SAMPLES), 0);
});

export const trainingProgressPercent = computed(() => {
  const total = totalTargetSamples.value;
  return total ? (doneTargetSamples.value / total) * 100 : 0;
});

export const vocabularySizeKB = computed(() => {
  try {
    const bytes = new Blob([JSON.stringify({ version: 1, words: state.words })]).size;
    return Math.round(bytes / 1024);
  } catch {
    return 0;
  }
});

export const isStorageNearLimit = computed(() => {
  return vocabularySizeKB.value >= 3500;
});

export const isCameraReady = computed(() => {
  return state.streamActive && state.modelReady;
});

export const actionHintText = computed(() => {
  if (state.capturing) return 'Captura en curso…';
  if (!isCameraReady.value) return 'Activa la cámara para comenzar';
  if (readyCount.value < 2) {
    return state.creatorMode
      ? 'Entrena al menos 2 palabras para reconocer'
      : 'Aún no hay suficientes señas cargadas';
  }
  if (state.creatorMode && state.mode === 'training') return 'Listo para grabar una seña';
  return 'Listo. Pulsa Reconocer seña cuando quieras comenzar.';
});

export const trainingStatusText = computed(() => {
  if (state.trainingStatusOverride) return state.trainingStatusOverride;
  const word = selectedWord.value;
  if (!state.streamActive) return 'Activa la cámara para grabar tus ejemplos.';
  if (word.samples.length >= 10) return 'Tienes 10 ejemplos. Ya puedes reconocer esta seña.';
  if (word.samples.length >= 3) return 'Esta palabra está lista. Puedes añadir más ejemplos o entrenar otra palabra.';
  return 'Repite la misma seña, con ambas manos visibles si las utiliza.';
});

export const nextSampleLabel = computed(() => {
  const len = selectedWord.value.samples.length;
  if (len >= 10) return '10 de 10';
  if (len >= 3) return `${len + 1} de 10`;
  return `${len + 1} de 3`;
});

export const wordCount = computed(() => {
  const text = state.transcript.trim();
  return text ? text.split(/\s+/u).length : 0;
});

export const wordCountLabel = computed(() => {
  const count = wordCount.value;
  return `${count} ${count === 1 ? 'palabra' : 'palabras'}`;
});

export const breadcrumbTitle = computed(() => {
  return {
    translator: 'Traductor',
    speak: 'Español → LSM',
    vocabulary: 'Mi vocabulario',
    alphabet: 'Abecedario LSM',
    guide: 'Guía de uso'
  }[state.currentView] || 'Traductor';
});

export function setResult(message, status = '') {
  state.resultMessage = message;
  state.resultStatus = status;
}

export function setMode(next) {
  if (state.capturing) return;
  if (next === 'training' && !state.creatorMode) {
    state.mode = 'translation';
    return;
  }
  state.mode = next;
  state.trainingStatusOverride = '';
  state.trainingConflictWarning = '';
}

export function setCreatorMode(enabled, notify = true) {
  if (enabled && !isDevEnv) {
    state.creatorMode = false;
    return;
  }
  if (state.capturing) {
    toast('Termina la captura antes de cambiar de modo.');
    return;
  }
  state.creatorMode = Boolean(enabled);
  try {
    if (state.creatorMode) {
      sessionStorage.setItem(creatorSessionKey, '1');
    } else {
      sessionStorage.removeItem(creatorSessionKey);
    }
  } catch {
    // Ignorar error de sessionStorage
  }
  if (!state.creatorMode) {
    state.mode = 'translation';
    state.trainingConflictWarning = '';
    if (state.currentView === 'vocabulary') {
      showView('translator');
    }
    if (notify) toast('Cambiado a Modo Público (vista para visitantes).');
  } else if (notify) {
    toast('Modo Creador activo: puedes entrenar y administrar el diccionario.');
  }
}

export function selectWordByIndex(index) {
  if (state.capturing) return;
  state.selectedWordIndex = Number(index) || 0;
  state.trainingStatusOverride = '';
  state.trainingConflictWarning = '';
}

export function showView(view, updateRoute = true) {
  if (state.capturing) {
    toast('Termina la captura o apaga la cámara antes de cambiar de vista.');
    return false;
  }
  if (view === 'vocabulary' && !state.creatorMode) {
    view = 'translator';
  }
  if (view !== 'translator' && (stream || state.starting)) {
    stopCamera();
    toast('Cámara apagada automáticamente por privacidad al cambiar de sección.');
  }
  state.currentView = view;
  const routeMap = { translator: '/', speak: '/hablar', vocabulary: '/vocabulario', alphabet: '/abecedario', guide: '/guia' };
  if (updateRoute && routerInstance) {
    const targetPath = routeMap[view] || '/';
    if (routerInstance.currentRoute.value.path !== targetPath) {
      routerInstance.push(targetPath);
    }
  }
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  return true;
}

export function trainWordFromVocabulary(index) {
  if (!state.creatorMode) return;
  if (!showView('translator')) return;
  state.selectedWordIndex = index;
  setMode('training');
}

export function trainLetterInCamera(letter) {
  if (!state.creatorMode) return;
  const label = `Letra ${letter}`;
  let idx = state.words.findIndex(w => w.label.toLocaleLowerCase('es') === label.toLocaleLowerCase('es'));
  if (idx === -1) {
    if (state.words.length >= 30) {
      toast('Tu vocabulario tiene 30 palabras. Elimina una para agregar esta letra.');
      return;
    }
    state.words.push({ label, samples: [] });
    persist();
    idx = state.words.length - 1;
  }
  if (!showView('translator')) return;
  state.selectedWordIndex = idx;
  setMode('training');
  toast(`Listo para entrenar “${label}” en tu cámara.`);
}

export async function removeWord(index) {
  if (state.capturing) {
    toast('Termina la captura antes de editar el vocabulario.');
    return;
  }
  if (state.words.length === 1) {
    toast('Conserva al menos una palabra en tu vocabulario.');
    return;
  }
  const word = state.words[index];
  if (!word) return;
  const ok = await requestConfirm({
    eyebrow: 'ELIMINAR PALABRA',
    title: `¿Eliminar “${word.label}”?`,
    message: `Se borrarán sus ${word.samples.length} ejemplos guardados de este vocabulario.`,
    confirmText: 'Sí, eliminar',
    cancelText: 'Cancelar',
    danger: true
  });
  if (!ok) return;
  const previousLabel = selectedWord.value?.label;
  state.words.splice(index, 1);
  const newIdx = state.words.findIndex(w => w.label === previousLabel);
  state.selectedWordIndex = newIdx >= 0 ? newIdx : 0;
  state.trainingStatusOverride = '';
  state.trainingConflictWarning = '';
  const saved = persist();
  if (saved) toast('Palabra eliminada.');
}

export async function restoreDefaultVocabulary() {
  if (state.capturing) {
    toast('Termina la captura antes de restaurar el diccionario.');
    return;
  }
  const ok = await requestConfirm({
    eyebrow: 'RESTAURAR DICCIONARIO',
    title: '¿Restaurar señas originales?',
    message: 'Se reemplazará el diccionario actual del navegador por el archivo base del proyecto (sena-vocabulario.json).',
    confirmText: 'Restaurar diccionario',
    cancelText: 'Cancelar',
    danger: true
  });
  if (!ok) return;
  state.words = getInitialWords();
  state.selectedWordIndex = 0;
  state.trainingStatusOverride = '';
  state.trainingConflictWarning = '';
  const saved = persist();
  if (saved) toast('Diccionario restaurado al estado original.');
}

export function addNewWord(rawLabel) {
  const label = rawLabel.trim();
  if (!label) {
    state.wordError = 'Escribe una palabra.';
    return false;
  }
  if (state.words.some(w => w.label.toLocaleLowerCase('es') === label.toLocaleLowerCase('es'))) {
    state.wordError = 'Esta palabra ya está en tu vocabulario.';
    return false;
  }
  state.words.push({ label, samples: [] });
  state.wordError = '';
  const saved = persist();
  if (saved) toast(`“${label}” está lista para entrenar.`);
  return true;
}

export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportVocabulary() {
  download('sena-vocabulario.json', JSON.stringify({ version: 1, words: state.words }), 'application/json');
}

export async function importVocabularyFile(file) {
  if (!file) return;
  try {
    if (file.size > 15 * 1024 * 1024) throw new Error('El archivo supera los 15 MB permitidos.');
    const imported = validateVocabulary(JSON.parse(await file.text()));
    const ok = await requestConfirm({
      eyebrow: 'IMPORTAR RESPALDO',
      title: '¿Reemplazar vocabulario actual?',
      message: `El archivo contiene ${imported.length} palabras. Esta acción sustituirá las señas guardadas actualmente.`,
      confirmText: 'Importar y reemplazar',
      cancelText: 'Cancelar',
      danger: false
    });
    if (!ok) return;
    const previousLabel = selectedWord.value?.label;
    state.words = imported;
    const newIdx = state.words.findIndex(w => w.label === previousLabel);
    state.selectedWordIndex = newIdx >= 0 ? newIdx : 0;
    state.trainingStatusOverride = '';
    state.trainingConflictWarning = '';
    const saved = persist();
    if (saved) toast('Vocabulario importado correctamente.');
  } catch (error) {
    toast(error instanceof SyntaxError ? 'El archivo no contiene JSON válido.' : error.message);
  }
}

export function clearCanvas() {
  if (!canvasEl) return;
  const ctx = canvasEl.getContext('2d');
  ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height);
}

export function touchCameraActivity() {
  clearTimeout(cameraIdleTimer);
  if (!stream) return;
  cameraIdleTimer = setTimeout(() => {
    if (stream && !state.capturing) {
      stopCamera();
      setCameraAlert(
        'info',
        'Cámara apagada por privacidad',
        'Se desactivó automáticamente tras 5 minutos de inactividad. Puedes volver a encenderla cuando quieras.'
      );
      toast('Cámara apagada automáticamente por privacidad e inactividad.');
    }
  }, CAMERA_IDLE_TIMEOUT_MS);
}

function drawHands(result) {
  if (!canvasEl || !videoEl) return;
  const ctx = canvasEl.getContext('2d');
  if (canvasEl.width !== videoEl.videoWidth || canvasEl.height !== videoEl.videoHeight) {
    canvasEl.width = videoEl.videoWidth;
    canvasEl.height = videoEl.videoHeight;
  }
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  if (!state.showPoints) return;
  for (const hand of result.landmarks) {
    ctx.strokeStyle = '#dcff50';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#a78bfa';
    for (const [a, b] of connections) {
      ctx.beginPath();
      ctx.moveTo(hand[a].x * canvasEl.width, hand[a].y * canvasEl.height);
      ctx.lineTo(hand[b].x * canvasEl.width, hand[b].y * canvasEl.height);
      ctx.stroke();
    }
    for (const p of hand) {
      ctx.beginPath();
      ctx.arc(p.x * canvasEl.width, p.y * canvasEl.height, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function initModel() {
  if (state.modelReady) return Promise.resolve();
  if (modelPromise) return modelPromise;
  modelPromise = new Promise((resolve, reject) => {
    let settled = false;
    const workerUrl = new URL(`${import.meta.env.BASE_URL}vision-worker.js`, window.location.href);
    worker = new Worker(workerUrl);
    const fail = message => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        worker?.terminate();
        worker = null;
        modelPromise = null;
        reject(new Error(message));
      } else {
        stopCamera();
        worker?.terminate();
        worker = null;
        state.modelReady = false;
        modelPromise = null;
        setCameraAlert('error', 'El detector de manos se detuvo', 'Vuelve a activar la cámara o recarga la página.');
        toast('El detector se detuvo. Vuelve a activar la cámara.');
      }
    };
    const timer = setTimeout(() => fail('El modelo tardó demasiado en cargar. Intenta de nuevo.'), 45000);
    worker.onerror = () => fail('No se pudo cargar el detector de manos. Recarga la página e intenta de nuevo.');
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') {
        settled = true;
        clearTimeout(timer);
        state.modelReady = true;
        resolve();
      } else if (data.type === 'error') {
        fail('No se pudo iniciar el detector de manos. Prueba con un navegador actualizado.');
      } else if (data.type === 'result') {
        processing = false;
        if (!stream) return;
        drawHands(data.result);
        const count = data.result.landmarks.length;
        state.liveHintText = count
          ? `${count === 1 ? '1 mano detectada' : count + ' manos detectadas'} · ${state.capturing ? 'Sigue el indicador de captura' : 'Listo para tu seña'}`
          : 'Coloca tus manos dentro del encuadre con buena luz';
        if (captureFrames) {
          const videoAspect =
            videoEl && videoEl.videoWidth && videoEl.videoHeight
              ? videoEl.videoWidth / videoEl.videoHeight
              : 1.6;
          captureFrames.push(encodeHands(data.result, videoAspect));
        }
      }
    };
    worker.postMessage({ type: 'init' });
  });
  return modelPromise;
}

async function tick(time) {
  if (!stream) return;
  animation = requestAnimationFrame(tick);
  if (
    processing ||
    document.hidden ||
    time - lastFrameTime < 75 ||
    !videoEl ||
    videoEl.readyState < 2 ||
    lastVideoTime === videoEl.currentTime
  ) {
    return;
  }
  processing = true;
  lastFrameTime = time;
  lastVideoTime = videoEl.currentTime;
  const generation = cameraGeneration;
  try {
    const vw = videoEl.videoWidth || 640;
    const vh = videoEl.videoHeight || 480;
    const maxDim = 520;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const frame =
      scale < 1
        ? await createImageBitmap(videoEl, {
            resizeWidth: Math.round(vw * scale),
            resizeHeight: Math.round(vh * scale),
            resizeQuality: 'low'
          })
        : await createImageBitmap(videoEl);
    if (!stream || generation !== cameraGeneration) {
      frame.close();
      processing = false;
      return;
    }
    worker.postMessage({ type: 'frame', frame, time }, [frame]);
  } catch {
    processing = false;
    stopCamera();
    setCameraAlert('error', 'Error al procesar el video', 'Vuelve a activar la cámara para continuar.');
    toast('No se pudo procesar el video. Vuelve a activar la cámara.');
  }
}

export async function startCamera() {
  if (state.starting || stream) return;
  clearCameraAlert();
  if (!navigator.mediaDevices?.getUserMedia) {
    setCameraAlert(
      'warning',
      'Conexión segura requerida para la cámara',
      'El navegador bloquea la cámara en páginas sin HTTPS. Abre la aplicación usando https:// o localhost.'
    );
    toast('La cámara requiere HTTPS o localhost y un navegador compatible.');
    return;
  }
  state.starting = true;
  state.cameraStatusText = 'Preparando cámara…';
  const token = ++cameraGeneration;
  try {
    const media = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 960 }, height: { ideal: 600 }, facingMode: 'user' },
      audio: false
    });
    if (token !== cameraGeneration) {
      media.getTracks().forEach(t => t.stop());
      return;
    }
    stream = media;
    state.streamActive = true;
    state.trainingStatusOverride = '';
    if (videoEl) videoEl.srcObject = media;
    state.cameraStatusText = 'Cargando detector…';
    await Promise.all([videoEl ? videoEl.play() : Promise.resolve(), initModel()]);
    if (token !== cameraGeneration || !stream) return;
    state.liveHintVisible = true;
    state.cameraStatusText = 'Cámara activa';
    lastVideoTime = -1;
    processing = false;
    touchCameraActivity();
    animation = requestAnimationFrame(tick);
    media.getVideoTracks()[0].onended = () => {
      stopCamera();
      setCameraAlert(
        'warning',
        'Cámara desconectada',
        'Se perdió la señal de video. Verifica tu cámara y vuelve a activarla.'
      );
      toast('La cámara se desconectó. Puedes activarla de nuevo.');
    };
  } catch (error) {
    if (token !== cameraGeneration) return;
    stopCamera();
    const alertByError = {
      NotAllowedError: {
        title: 'Permiso de cámara bloqueado',
        message: 'Toca el ícono del candado junto a la barra de dirección de tu navegador, permite el acceso a la cámara y vuelve a intentarlo.'
      },
      NotFoundError: {
        title: 'No se encontró ninguna cámara',
        message: 'Conecta una cámara web o revisa los permisos de privacidad de tu sistema operativo.'
      },
      NotReadableError: {
        title: 'La cámara está ocupada por otra app',
        message: 'Cierra aplicaciones como Zoom, Meet, Teams o la cámara del sistema y vuelve a intentarlo.'
      }
    };
    const info = alertByError[error.name] || {
      title: 'No se pudo activar la cámara',
      message: error.message || 'Verifica los permisos del navegador y vuelve a intentarlo.'
    };
    setCameraAlert('error', info.title, info.message);
    toast(info.message);
  } finally {
    state.starting = false;
  }
}

export function stopCamera() {
  cameraGeneration++;
  captureToken++;
  clearTimeout(cameraIdleTimer);
  clearTimeout(cameraHiddenTimer);
  state.capturing = false;
  state.recordingPhase = false;
  captureFrames = null;
  state.starting = false;
  cancelAnimationFrame(animation);
  stream?.getTracks().forEach(track => {
    track.onended = null;
    track.stop();
  });
  stream = null;
  state.streamActive = false;
  state.trainingStatusOverride = '';
  if (videoEl) videoEl.srcObject = null;
  state.liveHintVisible = false;
  state.captureOverlayVisible = false;
  state.cameraStatusText = 'Cámara apagada';
  clearCanvas();
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function capture(training) {
  if (training && !state.creatorMode) return;
  if (state.capturing || !stream || !state.modelReady || (!training && readyCount.value < 2)) return;
  touchCameraActivity();
  clearCameraAlert();
  state.trainingConflictWarning = '';
  state.capturing = true;
  const token = ++captureToken;
  const word = selectedWord.value;
  state.captureOverlayVisible = true;
  state.recordingPhase = false;
  try {
    for (let i = PREPARE_SECONDS; i > 0; i--) {
      state.captureCount = String(i);
      state.captureInstruction = training ? `Prepárate para “${word.label}”` : 'Prepárate para hacer tu seña';
      await delay(1000);
      if (token !== captureToken) return;
    }
    state.recordingPhase = true;
    state.captureInstruction = training ? `Haz la seña de “${word.label}”` : 'Haz tu seña ahora';
    captureFrames = [];
    for (let i = RECORD_SECONDS; i > 0; i--) {
      state.captureCount = `● ${i} s`;
      await delay(1000);
      if (token !== captureToken) return;
    }
    const frames = captureFrames;
    captureFrames = null;
    const activeFrames = frames.filter(f => f[0] || f[67]);
    if (frames.length < 8 || activeFrames.length / frames.length < 0.65) {
      const message =
        'No se vieron tus manos con suficiente claridad. Colócate con luz de frente y mantén las manos dentro del encuadre.';
      if (training) state.trainingStatusOverride = message;
      else setResult('Manos poco visibles. Revisa la iluminación y vuelve a intentarlo.', 'unknown');
      toast(message);
      return;
    }
    if (training) {
      const resampled = resample(activeFrames.length >= 8 ? activeFrames : frames);
      const conflict = findConflictingWord(resampled, word.label, state.words);
      word.samples.push(resampled);
      const saved = persist();
      if (conflict) {
        state.trainingConflictWarning = `Este movimiento es muy parecido al de “${conflict.label}”. Si notas confusión al traducir, graba un gesto más diferenciado.`;
        toast(`Aviso: el movimiento se parece mucho a “${conflict.label}”.`);
      } else if (saved) {
        toast(`Ejemplo de “${word.label}” guardado.`);
      }
      state.trainingStatusOverride = saved
        ? `Ejemplo ${word.samples.length} de “${word.label}” guardado. ${word.samples.length < 3 ? 'Repite el mismo movimiento.' : 'Esta palabra está lista; puedes añadir más ejemplos para mayor precisión.'}`
        : 'El ejemplo está solo en memoria. Exporta tu vocabulario antes de cerrar esta página.';
    } else {
      const result = classify(frames, state.words);
      if (result.accepted) {
        state.transcript = [state.transcript.trim(), result.label].filter(Boolean).join(' ');
        setResult(`Seña reconocida: ${result.label}`, 'match');
      } else {
        const twoHandWords = readyWordsMeta.value.filter(w => w.twoHands).map(w => w.label);
        if (!result.capturedTwoHands && twoHandWords.length > 0 && result.nearestRequiresTwoHands) {
          setResult(
            `No reconocida. Si intentabas hacer “${result.nearestLabel}”, recuerda mostrar ambas manos visibles en cámara.`,
            'unknown'
          );
        } else {
          setResult(
            'Seña no reconocida. Verifica la lista de señas disponibles y repite el movimiento con claridad.',
            'unknown'
          );
        }
      }
    }
  } finally {
    if (token === captureToken) {
      state.capturing = false;
      state.recordingPhase = false;
      captureFrames = null;
      state.captureOverlayVisible = false;
      touchCameraActivity();
    }
  }
}

let loaderStarted = false;

export async function initAppLoader() {
  if (loaderStarted) return;
  loaderStarted = true;
  state.appLoading = true;
  state.loadingProgress = 12;
  state.loadingStageText = 'Cargando diccionario de señas…';

  const modelPrewarm = initModel().catch(() => {});
  const stepMs = Math.max(100, Math.round(INITIAL_LOAD_MS / 3));

  await delay(stepMs);
  state.loadingProgress = 48;
  state.loadingStageText = 'Preparando detector de manos…';

  await Promise.race([modelPrewarm, delay(stepMs)]);
  state.loadingProgress = 86;
  state.loadingStageText = 'Sincronizando espacio de trabajo…';

  await delay(stepMs);
  state.loadingProgress = 100;
  state.loadingStageText = 'Todo listo para comenzar';

  await delay(320);
  state.splashDocking = true;

  await delay(950);
  state.appLoading = false;
  state.splashDocking = false;
}

export function handleVisibilityChange() {
  if (document.hidden) {
    if (state.capturing) {
      captureToken++;
      state.capturing = false;
      state.recordingPhase = false;
      captureFrames = null;
      state.captureOverlayVisible = false;
      toast('Se canceló la captura al cambiar de pestaña.');
    }
    if (stream) {
      clearTimeout(cameraHiddenTimer);
      cameraHiddenTimer = setTimeout(() => {
        if (document.hidden && stream) {
          stopCamera();
          setCameraAlert(
            'info',
            'Cámara apagada en segundo plano',
            'Por tu privacidad, la cámara se desactivó automáticamente al salir de esta pestaña.'
          );
        }
      }, CAMERA_HIDDEN_TIMEOUT_MS);
    }
  } else {
    clearTimeout(cameraHiddenTimer);
    if (stream) touchCameraActivity();
  }
}

export function handlePageHide() {
  stopCamera();
  worker?.terminate();
  worker = null;
  state.modelReady = false;
  modelPromise = null;
}

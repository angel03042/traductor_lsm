import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const VOICE_ENABLED_KEY = 'sena-lsm-avatar-voice-enabled-v1';
const MAX_AUDIO_CACHE = 80;

const LETTER_SPOKEN_NAMES = {
  A: 'a',
  B: 'be',
  C: 'ce',
  D: 'de',
  E: 'e',
  F: 'efe',
  G: 'ge',
  H: 'hache',
  I: 'i',
  J: 'jota',
  K: 'ka',
  L: 'ele',
  M: 'eme',
  N: 'ene',
  Ñ: 'eñe',
  O: 'o',
  P: 'pe',
  Q: 'cu',
  R: 'erre',
  S: 'ese',
  T: 'te',
  U: 'u',
  V: 'uve',
  W: 'doble u',
  X: 'equis',
  Y: 'ye',
  Z: 'zeta'
};

/**
 * Resuelve la palabra o expresión natural en español que debe pronunciar el avatar
 * para una unidad de la secuencia LSM (seña por seña, o palabra completa al iniciar deletreo).
 */
export function resolveSpokenTextForItem(item, forceLetterSpeak = false) {
  if (!item) return '';

  if (item.type === 'letter') {
    if (forceLetterSpeak && item.letter) {
      const upper = String(item.letter).trim().toUpperCase();
      return LETTER_SPOKEN_NAMES[upper] || upper.toLowerCase();
    }
    if (item.letterIndex === 0 && item.sourceWord) {
      return String(item.sourceWord).trim();
    }
    return '';
  }

  const rawSource = String(item.sourceWord || '').trim();
  let spoken = '';
  if (rawSource) {
    spoken = rawSource.includes('/') ? rawSource.split('/')[0].trim() : rawSource;
  } else {
    const rawLabel = String(item.label || '').trim();
    spoken = rawLabel.includes('/') ? rawLabel.split('/')[0].trim() : rawLabel;
  }

  if (!spoken) return '';

  // Ajustar pronombres y verbos reflexivos adaptados desde glosa LSM para sonar naturales en español
  if (item.signId === 'YO' && /^(me|mi|mí)$/i.test(spoken)) {
    spoken = 'Yo';
  } else if (item.signId === 'TU' && /^te$/i.test(spoken)) {
    spoken = 'Tú';
  } else if (item.signId === 'NOMBRE' && /^llamo$/i.test(spoken)) {
    spoken = 'me llamo';
  } else if (item.signId === 'NOMBRE' && /^llamas$/i.test(spoken)) {
    spoken = 'te llamas';
  }

  // Conservar entonación interrogativa cuando la seña en sí es una pregunta (ej. ¿Cómo estás?, ¿Dónde?)
  if (/[¿?]/.test(String(item.label || '')) && !/[¿?]/.test(spoken)) {
    return `¿${spoken}?`;
  }

  return spoken;
}

/**
 * Normaliza una unidad hablada en español para darle cierre entonativo natural en VITS.
 */
export function prepareNaturalSpanishPhrase(rawText) {
  const clean = String(rawText || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return '';

  if ((clean.startsWith('¿') || clean.endsWith('?')) && !clean.endsWith('?')) {
    return `${clean}?`;
  }
  if (!/[.!?…]$/.test(clean)) {
    return `${clean}.`;
  }
  return clean;
}

function encodeFloat32ToWavBlob(samples, sampleRate) {
  const numSamples = samples.length;
  const view = new DataView(new ArrayBuffer(44 + numSamples * 2));
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = samples[i];
    const pcm16 = s >= 1 ? 32767 : s <= -1 ? -32768 : (s * 32768) | 0;
    view.setInt16(offset, pcm16, true);
    offset += 2;
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

export function useAvatarSpeech() {
  const ttsSupported = typeof window !== 'undefined' && typeof Worker !== 'undefined';

  let initialEnabled = true;
  try {
    const saved = localStorage.getItem(VOICE_ENABLED_KEY);
    if (saved !== null) {
      initialEnabled = saved === '1';
    }
  } catch {
    // Ignorar acceso restringido a localStorage
  }

  const voiceEnabled = ref(initialEnabled);
  const isVoiceSpeaking = ref(false);
  const voiceLevel = ref(0);
  const modelReady = ref(false);
  const modelDownloadPercent = ref(null);
  const isSynthesizing = ref(false);

  let worker = null;
  let reqCounter = 0;
  let activePlaySeq = 0;
  let currentSpeed = 1;

  // Caché LRU en RAM: phrase -> { samples: Float32Array, sampleRate: number }
  const pcmCache = new Map();
  // Cola priorizada para que una reproducción inmediata nunca espere detrás de precargas
  const inflightMap = new Map(); // phrase -> { promise, resolve, reject, priority, reqId, dispatched }
  const highQueue = [];
  const lowQueue = [];
  let activeWorkerJob = null;

  let audioCtx = null;
  let analyser = null;
  let currentSourceNode = null;
  let timeDomainBuf = null;
  let meterRafId = 0;

  // Respaldo HTMLAudioElement sólo si el navegador bloquea Web Audio API
  let fallbackAudioEl = null;
  let fallbackObjectUrl = '';

  const voiceButtonStatus = computed(() => {
    if (!voiceEnabled.value) return 'Voz: Silencio';
    if (modelDownloadPercent.value !== null && !modelReady.value) {
      return `Descargando voz IA (${modelDownloadPercent.value}%)`;
    }
    if (isSynthesizing.value) {
      return 'Preparando voz…';
    }
    return 'Voz: Activa';
  });

  function storeInCache(phrase, audioData) {
    if (pcmCache.has(phrase)) {
      pcmCache.delete(phrase);
    } else if (pcmCache.size >= MAX_AUDIO_CACHE) {
      const oldest = pcmCache.keys().next().value;
      pcmCache.delete(oldest);
    }
    pcmCache.set(phrase, audioData);
  }

  function ensureWorker() {
    if (worker || !ttsSupported) return worker;
    worker = new Worker(new URL('../workers/neuralTts.worker.js', import.meta.url), {
      type: 'module'
    });

    worker.addEventListener('message', event => {
      const msg = event.data || {};
      if (msg.type === 'progress') {
        modelDownloadPercent.value = msg.percent;
      } else if (msg.type === 'ready') {
        modelReady.value = true;
        modelDownloadPercent.value = null;
      } else if (msg.type === 'audio') {
        modelReady.value = true;
        modelDownloadPercent.value = null;
        if (activeWorkerJob && activeWorkerJob.reqId === msg.reqId) {
          const job = activeWorkerJob;
          activeWorkerJob = null;
          inflightMap.delete(job.phrase);
          const audioData = {
            samples: new Float32Array(msg.pcmBuffer),
            sampleRate: msg.sampleRate || 22050
          };
          storeInCache(job.phrase, audioData);
          job.resolve(audioData);
          pumpSynthesisQueue();
        }
      } else if (msg.type === 'error') {
        modelDownloadPercent.value = null;
        if (activeWorkerJob && activeWorkerJob.reqId === msg.reqId) {
          const job = activeWorkerJob;
          activeWorkerJob = null;
          inflightMap.delete(job.phrase);
          job.reject(new Error(msg.message || 'Error en síntesis neuronal'));
          pumpSynthesisQueue();
        }
      }
    });

    return worker;
  }

  function pumpSynthesisQueue() {
    if (activeWorkerJob) {
      isSynthesizing.value = activeWorkerJob.priority === 'high' || highQueue.length > 0;
      return;
    }

    const nextJob = highQueue.shift() || lowQueue.shift() || null;
    if (!nextJob) {
      isSynthesizing.value = false;
      return;
    }

    const w = ensureWorker();
    if (!w) {
      inflightMap.delete(nextJob.phrase);
      nextJob.reject(new Error('Web Worker no disponible'));
      isSynthesizing.value = false;
      return;
    }

    nextJob.dispatched = true;
    nextJob.reqId = ++reqCounter;
    activeWorkerJob = nextJob;
    isSynthesizing.value = nextJob.priority === 'high' || highQueue.length > 0;
    w.postMessage({ type: 'synthesize', reqId: nextJob.reqId, text: nextJob.phrase });
  }

  function requestSynthesis(phrase, priority = 'high') {
    if (pcmCache.has(phrase)) {
      const cached = pcmCache.get(phrase);
      // Refrescar orden LRU
      pcmCache.delete(phrase);
      pcmCache.set(phrase, cached);
      return Promise.resolve(cached);
    }

    const existing = inflightMap.get(phrase);
    if (existing) {
      if (priority === 'high' && existing.priority !== 'high') {
        existing.priority = 'high';
        if (!existing.dispatched) {
          const idx = lowQueue.indexOf(existing);
          if (idx !== -1) {
            lowQueue.splice(idx, 1);
            highQueue.push(existing);
          }
        }
        isSynthesizing.value = true;
      }
      return existing.promise;
    }

    let resolveFn;
    let rejectFn;
    const promise = new Promise((resolve, reject) => {
      resolveFn = resolve;
      rejectFn = reject;
    });

    const job = {
      phrase,
      priority,
      reqId: 0,
      dispatched: false,
      promise,
      resolve: resolveFn,
      reject: rejectFn
    };

    inflightMap.set(phrase, job);
    if (priority === 'high') {
      highQueue.push(job);
    } else {
      lowQueue.push(job);
    }

    pumpSynthesisQueue();
    return promise;
  }

  function preloadVoiceModel() {
    if (!voiceEnabled.value || !ttsSupported) return;
    const w = ensureWorker();
    w?.postMessage({ type: 'preload' });
  }

  function computePlaybackRate(speed = 1) {
    return speed <= 0.75 ? 0.94 : speed >= 1.3 ? 1.08 : 1.0;
  }

  function ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxCtor) return null;

    if (!audioCtx) {
      try {
        audioCtx = new AudioCtxCtor();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.55;
        timeDomainBuf = new Uint8Array(analyser.fftSize);
        analyser.connect(audioCtx.destination);
      } catch {
        audioCtx = null;
        analyser = null;
      }
    }

    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Desbloquea Web Audio sincrónicamente dentro del gesto de clic del usuario
   * para eliminar demoras o bloqueos tras promesas asíncronas.
   */
  function unlockAudio() {
    if (!ttsSupported || !voiceEnabled.value) return;
    ensureAudioContext();
  }

  function startAudioMeter() {
    cancelAnimationFrame(meterRafId);
    const updateMeter = () => {
      if (!isVoiceSpeaking.value) {
        voiceLevel.value = 0;
        return;
      }
      if (analyser && timeDomainBuf) {
        analyser.getByteTimeDomainData(timeDomainBuf);
        let sumSq = 0;
        for (let i = 0; i < timeDomainBuf.length; i++) {
          const centered = (timeDomainBuf[i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / timeDomainBuf.length);
        const normalized = Math.min(1, Math.max(0, (rms - 0.01) * 5.4));
        voiceLevel.value = voiceLevel.value * 0.4 + normalized * 0.6;
      } else {
        voiceLevel.value = 0.55;
      }
      meterRafId = requestAnimationFrame(updateMeter);
    };
    meterRafId = requestAnimationFrame(updateMeter);
  }

  function stopAudioMeter() {
    cancelAnimationFrame(meterRafId);
    meterRafId = 0;
    voiceLevel.value = 0;
  }

  function stopCurrentAudioOnly() {
    isVoiceSpeaking.value = false;
    stopAudioMeter();

    if (currentSourceNode) {
      try {
        currentSourceNode.onended = null;
        currentSourceNode.stop(0);
        currentSourceNode.disconnect();
      } catch {
        // Ignorar si ya había terminado
      }
      currentSourceNode = null;
    }

    if (fallbackAudioEl) {
      try {
        fallbackAudioEl.pause();
        fallbackAudioEl.currentTime = 0;
      } catch {
        // Ignorar
      }
    }
  }

  function playPcmImmediate(audioData, playbackSpeed = 1) {
    if (!audioData?.samples?.length || !voiceEnabled.value) return;
    currentSpeed = playbackSpeed;
    stopCurrentAudioOnly();

    const ctx = ensureAudioContext();
    if (ctx && analyser) {
      try {
        const audioBuffer = ctx.createBuffer(1, audioData.samples.length, audioData.sampleRate);
        audioBuffer.copyToChannel(audioData.samples, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = computePlaybackRate(playbackSpeed);
        source.connect(analyser);

        currentSourceNode = source;
        isVoiceSpeaking.value = true;
        startAudioMeter();

        source.onended = () => {
          if (currentSourceNode === source) {
            currentSourceNode = null;
            isVoiceSpeaking.value = false;
            stopAudioMeter();
          }
        };

        source.start(0);
        return;
      } catch {
        // Caer a respaldo HTMLAudioElement si falla AudioBufferSourceNode
      }
    }

    // Respaldo universal con HTMLAudioElement
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      if (!fallbackAudioEl) {
        fallbackAudioEl = new Audio();
        fallbackAudioEl.addEventListener('ended', () => {
          isVoiceSpeaking.value = false;
          stopAudioMeter();
        });
      }
      if (fallbackObjectUrl) {
        URL.revokeObjectURL(fallbackObjectUrl);
      }
      const wavBlob = encodeFloat32ToWavBlob(audioData.samples, audioData.sampleRate);
      fallbackObjectUrl = URL.createObjectURL(wavBlob);
      fallbackAudioEl.src = fallbackObjectUrl;
      fallbackAudioEl.playbackRate = computePlaybackRate(playbackSpeed);
      isVoiceSpeaking.value = true;
      startAudioMeter();
      fallbackAudioEl.play().catch(() => {
        isVoiceSpeaking.value = false;
        stopAudioMeter();
      });
    }
  }

  function isItemAudioCached(item, forceLetterSpeak = false) {
    if (!ttsSupported || !voiceEnabled.value || !item) return true;
    const raw = resolveSpokenTextForItem(item, forceLetterSpeak);
    if (!raw) return true;
    const phrase = prepareNaturalSpanishPhrase(raw);
    return !phrase || pcmCache.has(phrase);
  }

  /**
   * Pre-sintetiza en segundo plano todas las señas/palabras de la cola actual
   * para que estén listas en RAM (0 ms de espera) antes de que el avatar llegue a cada paso.
   */
  function prefetchQueueItems(items) {
    if (!ttsSupported || !voiceEnabled.value || !Array.isArray(items) || !items.length) return;

    const neededPhrases = [];
    const neededSet = new Set();
    for (const item of items) {
      const raw = resolveSpokenTextForItem(item, false);
      if (!raw) continue;
      const phrase = prepareNaturalSpanishPhrase(raw);
      if (phrase && !neededSet.has(phrase)) {
        neededSet.add(phrase);
        neededPhrases.push(phrase);
      }
    }

    // Descartar precargas pendientes de frases viejas que aún no entraron al Worker
    for (let i = lowQueue.length - 1; i >= 0; i--) {
      const job = lowQueue[i];
      if (!neededSet.has(job.phrase)) {
        lowQueue.splice(i, 1);
        inflightMap.delete(job.phrase);
        job.resolve(null);
      }
    }

    for (const phrase of neededPhrases) {
      if (!pcmCache.has(phrase)) {
        requestSynthesis(phrase, 'low').catch(() => {});
      }
    }
  }

  /**
   * Garantiza con máxima prioridad que el audio de una seña esté listo en RAM antes de iniciar su animación 3D.
   */
  async function prepareItemAudio(item, forceLetterSpeak = false) {
    if (!ttsSupported || !voiceEnabled.value || !item) return null;
    const raw = resolveSpokenTextForItem(item, forceLetterSpeak);
    if (!raw) return null;
    const phrase = prepareNaturalSpanishPhrase(raw);
    if (!phrase) return null;

    try {
      return await requestSynthesis(phrase, 'high');
    } catch {
      return null;
    }
  }

  /**
   * Reproduce al instante la palabra/seña correspondiente al paso actual del avatar 3D.
   * En letras subsecuentes de una palabra deletreada (letterIndex > 0), deja terminar la palabra sin cortarla.
   */
  async function speakItemNow(item, playbackSpeed = 1, forceLetterSpeak = false) {
    if (!ttsSupported || !voiceEnabled.value || !item) return;
    const raw = resolveSpokenTextForItem(item, forceLetterSpeak);
    if (!raw) return;

    const phrase = prepareNaturalSpanishPhrase(raw);
    if (!phrase) return;

    const seq = ++activePlaySeq;

    if (pcmCache.has(phrase)) {
      playPcmImmediate(pcmCache.get(phrase), playbackSpeed);
      return;
    }

    stopCurrentAudioOnly();
    try {
      const audioData = await requestSynthesis(phrase, 'high');
      if (seq !== activePlaySeq || !voiceEnabled.value || !audioData) return;
      playPcmImmediate(audioData, playbackSpeed);
    } catch {
      if (seq === activePlaySeq) {
        isVoiceSpeaking.value = false;
        stopAudioMeter();
      }
    }
  }

  function cancelSpeech() {
    activePlaySeq++;
    stopCurrentAudioOnly();
  }

  function setVoiceEnabled(val) {
    voiceEnabled.value = Boolean(val);
    try {
      localStorage.setItem(VOICE_ENABLED_KEY, voiceEnabled.value ? '1' : '0');
    } catch {
      // Ignorar cuota
    }
    if (!voiceEnabled.value) {
      cancelSpeech();
    } else {
      preloadVoiceModel();
    }
  }

  function toggleVoiceEnabled() {
    setVoiceEnabled(!voiceEnabled.value);
  }

  function updateActiveSpeed(speed) {
    currentSpeed = speed;
    const rate = computePlaybackRate(speed);
    if (currentSourceNode) {
      try {
        currentSourceNode.playbackRate.value = rate;
      } catch {
        // Ignorar
      }
    }
    if (fallbackAudioEl) {
      fallbackAudioEl.playbackRate = rate;
    }
  }

  onMounted(() => {
    if (voiceEnabled.value) {
      preloadVoiceModel();
    }
  });

  onBeforeUnmount(() => {
    cancelSpeech();
    if (fallbackObjectUrl) {
      URL.revokeObjectURL(fallbackObjectUrl);
      fallbackObjectUrl = '';
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      analyser = null;
    }
    if (worker) {
      worker.terminate();
      worker = null;
    }
    highQueue.length = 0;
    lowQueue.length = 0;
    inflightMap.clear();
  });

  return {
    ttsSupported,
    voiceEnabled,
    voiceButtonStatus,
    isVoiceSpeaking,
    voiceLevel,
    modelReady,
    modelDownloadPercent,
    isSynthesizing,
    unlockAudio,
    isItemAudioCached,
    prefetchQueueItems,
    prepareItemAudio,
    speakItemNow,
    toggleVoiceEnabled,
    updateActiveSpeed,
    cancelSpeech
  };
}

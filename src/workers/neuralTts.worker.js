import * as ort from 'onnxruntime-web';
import { HF_BASE, ONNX_BASE, PATH_MAP, WASM_BASE } from '@diffusionstudio/vits-web';
import { createPiperPhonemize } from '@vits-piper';

const VOICE_ID = 'es_MX-claude-high';
const REL_MODEL_PATH = PATH_MAP[VOICE_ID];
const ONNX_FILENAME = REL_MODEL_PATH.split('/').at(-1);
const JSON_FILENAME = `${ONNX_FILENAME}.json`;
const PHONEMIZE_WASM_FILENAME = 'piper_phonemize.wasm';
const PHONEMIZE_DATA_FILENAME = 'piper_phonemize.data';

const MAX_PHONEME_CACHE = 300;

// Evitar intentos de usar pthreads/SharedArrayBuffer cuando no hay aislamiento COOP/COEP
if (!self.crossOriginIsolated && self.navigator) {
  try {
    Object.defineProperty(self.navigator, 'hardwareConcurrency', {
      get: () => 1,
      configurable: true
    });
  } catch {
    // Ignorar si no es configurable
  }
}

ort.env.allowLocalModels = false;
ort.env.wasm.wasmPaths = ONNX_BASE;
ort.env.wasm.numThreads = self.crossOriginIsolated
  ? Math.min(4, self.navigator?.hardwareConcurrency || 1)
  : 1;

// Estado persistente en RAM del Worker (se carga y compila una sola vez)
let cachedSession = null;
let cachedConfig = null;
let cachedWasmModule = null;
let cachedPhonemizeData = null;
let engineInitPromise = null;

const phonemeIdsCache = new Map();
let workerChain = Promise.resolve();

async function getOpfsPiperDir() {
  if (!self.navigator?.storage?.getDirectory) return null;
  try {
    const root = await self.navigator.storage.getDirectory();
    return await root.getDirectoryHandle('piper', { create: true });
  } catch {
    return null;
  }
}

async function fetchBufferWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`No se pudo descargar recurso de voz (${res.status})`);
  }

  const reader = res.body?.getReader?.();
  const contentLength = Number(res.headers.get('Content-Length') || 0);
  if (!reader) {
    return await res.arrayBuffer();
  }

  let received = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    if (onProgress && contentLength > 0) {
      onProgress(received, contentLength);
    }
  }

  const combined = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined.buffer;
}

async function readOrDownloadAsset(fileName, remoteUrl, minValidBytes, onProgress) {
  const dir = await getOpfsPiperDir();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(fileName);
      const file = await fh.getFile();
      if (file.size >= minValidBytes) {
        return await file.arrayBuffer();
      }
    } catch {
      // Aún no existe en OPFS; se descargará a continuación
    }
  }

  const buffer = await fetchBufferWithProgress(remoteUrl, onProgress);

  if (dir && buffer.byteLength >= minValidBytes) {
    try {
      const fh = await dir.getFileHandle(fileName, { create: true });
      const writable = await fh.createWritable();
      await writable.write(buffer);
      await writable.close();
    } catch {
      // Si el navegador limita OPFS (ej. modo privado), se mantiene en RAM
    }
  }

  return buffer;
}

async function ensureEngineReady() {
  if (cachedSession && cachedConfig && cachedWasmModule && cachedPhonemizeData) {
    return;
  }

  if (!engineInitPromise) {
    engineInitPromise = (async () => {
      const modelUrl = `${HF_BASE}/${REL_MODEL_PATH}`;
      const jsonUrl = `${HF_BASE}/${REL_MODEL_PATH}.json`;
      const wasmUrl = `${WASM_BASE}.wasm`;
      const dataUrl = `${WASM_BASE}.data`;

      const [jsonBuf, wasmBuf, dataBuf, onnxBuf] = await Promise.all([
        readOrDownloadAsset(JSON_FILENAME, jsonUrl, 256),
        readOrDownloadAsset(PHONEMIZE_WASM_FILENAME, wasmUrl, 50 * 1024),
        readOrDownloadAsset(PHONEMIZE_DATA_FILENAME, dataUrl, 1024 * 1024),
        readOrDownloadAsset(ONNX_FILENAME, modelUrl, 10 * 1024 * 1024, (loaded, total) => {
          const percent = Math.min(99, Math.round((loaded * 100) / total));
          self.postMessage({ type: 'progress', percent });
        })
      ]);

      const parsedConfig = JSON.parse(new TextDecoder('utf-8').decode(jsonBuf));
      const compiledWasm = await WebAssembly.compile(wasmBuf);
      const session = await ort.InferenceSession.create(onnxBuf, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all'
      });

      cachedConfig = parsedConfig;
      cachedWasmModule = compiledWasm;
      cachedPhonemizeData = dataBuf;
      cachedSession = session;

      self.postMessage({ type: 'ready' });
    })().catch(err => {
      engineInitPromise = null;
      throw err;
    });
  }

  await engineInitPromise;
}

async function textToPhonemeIds(cleanText) {
  if (phonemeIdsCache.has(cleanText)) {
    return phonemeIdsCache.get(cleanText);
  }

  let resolvedIds = null;
  const stderrLines = [];

  const phonemizer = await createPiperPhonemize({
    print: line => {
      try {
        const parsed = JSON.parse(line);
        if (Array.isArray(parsed?.phoneme_ids)) {
          resolvedIds = parsed.phoneme_ids;
        }
      } catch {
        // Ignorar salidas no JSON
      }
    },
    printErr: line => {
      if (line) stderrLines.push(String(line));
    },
    instantiateWasm(imports, successCallback) {
      WebAssembly.instantiate(cachedWasmModule, imports)
        .then(res => {
          successCallback(res instanceof WebAssembly.Instance ? res : res.instance);
        })
        .catch(err => {
          stderrLines.push(err?.message || String(err));
        });
      return {};
    },
    getPreloadedPackage: () => cachedPhonemizeData,
    locateFile: path => {
      if (path.endsWith('.wasm')) return `${WASM_BASE}.wasm`;
      if (path.endsWith('.data')) return `${WASM_BASE}.data`;
      return path;
    }
  });

  phonemizer.callMain([
    '-l',
    cachedConfig.espeak.voice,
    '--input',
    JSON.stringify([{ text: cleanText }]),
    '--espeak_data',
    '/espeak-ng-data'
  ]);

  if (!resolvedIds || !resolvedIds.length) {
    throw new Error(stderrLines.join(' ') || 'No se pudieron generar fonemas para el texto.');
  }

  if (phonemeIdsCache.size >= MAX_PHONEME_CACHE) {
    const firstKey = phonemeIdsCache.keys().next().value;
    phonemeIdsCache.delete(firstKey);
  }
  phonemeIdsCache.set(cleanText, resolvedIds);
  return resolvedIds;
}

/**
 * Recorta el silencio muerto inicial y final que agrega VITS por defecto (~150-220 ms),
 * dejando un ataque suave de 14 ms para que la voz arranque en el instante 0 junto con la seña 3D.
 */
function trimSpeechEdges(rawSamples, sampleRate) {
  const len = rawSamples.length;
  if (!len) return new Float32Array(0);

  const threshold = 0.007;
  let firstVoice = -1;
  let lastVoice = -1;

  for (let i = 0; i < len; i++) {
    if (Math.abs(rawSamples[i]) > threshold) {
      firstVoice = i;
      break;
    }
  }

  if (firstVoice === -1) {
    return rawSamples.slice(0, Math.min(len, Math.round(sampleRate * 0.08)));
  }

  for (let i = len - 1; i >= firstVoice; i--) {
    if (Math.abs(rawSamples[i]) > threshold) {
      lastVoice = i;
      break;
    }
  }

  const leadPad = Math.round(sampleRate * 0.014);
  const tailPad = Math.round(sampleRate * 0.065);
  const startIdx = Math.max(0, firstVoice - leadPad);
  const endIdx = Math.min(len, lastVoice + tailPad);

  // slice() crea un ArrayBuffer independiente seguro para transferir por postMessage
  const trimmed = rawSamples.slice(startIdx, endIdx);

  const fadeSamples = Math.min(Math.round(sampleRate * 0.004), Math.floor(trimmed.length / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const gain = i / fadeSamples;
    trimmed[i] *= gain;
    trimmed[trimmed.length - 1 - i] *= gain;
  }

  return trimmed;
}

async function synthesizePcm(rawText) {
  await ensureEngineReady();

  const cleanText = String(rawText || '').trim();
  const phonemeIds = await textToPhonemeIds(cleanText);

  const sampleRate = cachedConfig.audio?.sample_rate || 22050;
  const { noise_scale, length_scale, noise_w } = cachedConfig.inference;
  const bigIds = BigInt64Array.from(phonemeIds, id => BigInt(id));

  const feeds = {
    input: new ort.Tensor('int64', bigIds, [1, bigIds.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(bigIds.length)])),
    scales: new ort.Tensor('float32', Float32Array.from([noise_scale, length_scale, noise_w]))
  };

  if (cachedConfig.speaker_id_map && Object.keys(cachedConfig.speaker_id_map).length > 0) {
    feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]));
  }

  let outputTensor = null;
  try {
    const results = await cachedSession.run(feeds);
    outputTensor = results.output ?? results[cachedSession.outputNames[0]];
    const pcm = trimSpeechEdges(outputTensor.data, sampleRate);
    return { pcmBuffer: pcm.buffer, sampleRate };
  } finally {
    feeds.input.dispose?.();
    feeds.input_lengths.dispose?.();
    feeds.scales.dispose?.();
    feeds.sid?.dispose?.();
    outputTensor?.dispose?.();
  }
}

self.addEventListener('message', event => {
  const { type, reqId, text } = event.data || {};

  workerChain = workerChain
    .then(async () => {
      try {
        if (type === 'preload') {
          await ensureEngineReady();
          return;
        }

        if (type === 'synthesize' && text) {
          const { pcmBuffer, sampleRate } = await synthesizePcm(text);
          self.postMessage({ type: 'audio', reqId, pcmBuffer, sampleRate }, [pcmBuffer]);
        }
      } catch (err) {
        self.postMessage({
          type: 'error',
          reqId,
          message: err?.message || 'No se pudo sintetizar la voz neuronal.'
        });
      }
    })
    .catch(() => {});
});

// An example-based classifier for isolated hand-motion sequences, not a language model.
export const MIN_SAMPLES = 3;
export const FRAME_SIZE = 134;
export const DEFAULT_WORDS = ['Hola', 'Gracias', 'Ayuda'];

const REFERENCE_ASPECT = 1.6; // Relación de aspecto base (960x600 en PC)

export function encodeHands(result, videoAspect = REFERENCE_ASPECT) {
  const slots = [Array(67).fill(0), Array(67).fill(0)];
  // Corrige la distorsión entre cámara vertical de teléfono (ej. 0.625) y horizontal de PC (1.6)
  const aspectRatioCorrection =
    videoAspect > 0 && Number.isFinite(videoAspect)
      ? Math.max(0.55, Math.min(1.8, videoAspect / REFERENCE_ASPECT))
      : 1;

  (result.landmarks || []).slice(0, 2).forEach((points, i) => {
    if (points.length !== 21) return;
    const side = result.handedness?.[i]?.[0]?.categoryName === 'Left' ? 0 : 1;
    const wrist = points[0];
    const dx9 = (points[9].x - wrist.x) * aspectRatioCorrection;
    const dy9 = points[9].y - wrist.y;
    const scale = Math.max(0.025, Math.hypot(dx9, dy9));
    slots[side] = [
      1,
      wrist.x,
      wrist.y,
      scale,
      ...points.flatMap(p => [
        Math.max(-4, Math.min(4, ((p.x - wrist.x) * aspectRatioCorrection) / scale)),
        Math.max(-4, Math.min(4, (p.y - wrist.y) / scale)),
        Math.max(-4, Math.min(4, (p.z - wrist.z) / scale))
      ])
    ];
  });
  return slots.flat();
}

export function sequenceUsesTwoHands(sequence) {
  if (!Array.isArray(sequence) || !sequence.length) return false;
  const active = sequence.filter(f => f[0] || f[67]);
  if (!active.length) return false;
  const both = active.filter(f => f[0] && f[67]).length;
  return both / active.length >= 0.45;
}

export function wordRequiresTwoHands(word) {
  if (!word || !Array.isArray(word.samples) || !word.samples.length) return false;
  const twoHandSamples = word.samples.filter(s => sequenceUsesTwoHands(s)).length;
  return twoHandSamples / word.samples.length >= 0.5;
}

function singleSlotDistance(a, offA, b, offB, mirrorX = false) {
  let shape = 0;
  for (let j = 4; j < 67; j++) {
    const isX = (j - 4) % 3 === 0;
    const isZ = (j - 4) % 3 === 2;
    const valA = a[offA + j];
    const valB = mirrorX && isX ? -b[offB + j] : b[offB + j];
    shape += (valA - valB) ** 2 * (isZ ? 0.35 : 1);
  }
  const wristX_B = mirrorX ? 1 - b[offB + 1] : b[offB + 1];
  const posDist = Math.hypot(a[offA + 1] - wristX_B, a[offA + 2] - b[offB + 2]);
  const scaleDist = Math.abs(a[offA + 3] - b[offB + 3]);
  return Math.sqrt(shape / 50.4) + 0.14 * posDist + 0.06 * scaleDist;
}

export function frameDistance(a, b) {
  const aLeft = !!a[0], aRight = !!a[67];
  const bLeft = !!b[0], bRight = !!b[67];
  const aCount = (aLeft ? 1 : 0) + (aRight ? 1 : 0);
  const bCount = (bLeft ? 1 : 0) + (bRight ? 1 : 0);

  if (aCount === 0 && bCount === 0) return 1.5;

  if (aCount === 1 && bCount === 1 && aLeft !== bLeft) {
    const offA = aLeft ? 0 : 67;
    const offB = bLeft ? 0 : 67;
    return singleSlotDistance(a, offA, b, offB, true) + 0.05;
  }

  let total = 0, hands = 0;
  for (const off of [0, 67]) {
    if (!a[off] && !b[off]) continue;
    hands++;
    if (a[off] !== b[off]) {
      total += 1.25;
      continue;
    }
    total += singleSlotDistance(a, off, b, off, false);
  }
  return hands ? total / hands : 1.5;
}

export function resample(sequence, count = 24) {
  if (!sequence.length) return [];
  return Array.from({ length: count }, (_, i) => sequence[Math.round(i * (sequence.length - 1) / (count - 1))].slice());
}

export function sequenceDistance(a, b) {
  if (!a.length || !b.length) return Infinity;
  const costs = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(Infinity));
  const lengths = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  costs[0][0] = 0;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    if (Math.abs(i / a.length - j / b.length) > 0.4) continue;
    const candidates = [[i - 1, j - 1], [i - 1, j], [i, j - 1]];
    const [x, y] = candidates.reduce((p, c) => costs[c[0]][c[1]] < costs[p[0]][p[1]] ? c : p);
    costs[i][j] = costs[x][y] + frameDistance(a[i - 1], b[j - 1]);
    lengths[i][j] = lengths[x][y] + 1;
  }
  return costs[a.length][b.length] / lengths[a.length][b.length];
}

export function findConflictingWord(resampledSample, targetLabel, vocabulary) {
  const others = vocabulary.filter(
    w => w.label.toLocaleLowerCase('es') !== targetLabel.toLocaleLowerCase('es') && w.samples.length >= 1
  );
  let closest = null;
  for (const other of others) {
    const minDist = Math.min(...other.samples.map(s => sequenceDistance(resampledSample, s)));
    if (minDist < 0.24 && (!closest || minDist < closest.distance)) {
      closest = { label: other.label, distance: minDist };
    }
  }
  return closest;
}

export function classify(sequence, vocabulary) {
  const ready = vocabulary.filter(word => word.samples.length >= MIN_SAMPLES);
  if (ready.length < 2) return { accepted: false, reason: 'untrained' };
  const activeFrames = sequence.filter(f => f[0] || f[67]);
  if (sequence.length < 8 || activeFrames.length / sequence.length < 0.65) {
    return { accepted: false, reason: 'no-hands' };
  }
  const sample = resample(activeFrames.length >= 8 ? activeFrames : sequence);
  const ranked = ready.map(word => {
    const distances = word.samples.map(s => sequenceDistance(sample, s)).sort((a, b) => a - b);
    return { word, distance: (distances[0] + distances[1]) / 2 };
  }).sort((a, b) => a.distance - b.distance);
  const best = ranked[0], second = ranked[1];
  const within = [];
  for (let i = 0; i < best.word.samples.length; i++) {
    for (let j = i + 1; j < best.word.samples.length; j++) {
      within.push(sequenceDistance(best.word.samples[i], best.word.samples[j]));
    }
  }
  within.sort((a, b) => a - b);
  const medianWithin = within[Math.floor(within.length / 2)] || 0;
  const threshold = Math.min(0.52, Math.max(0.28, medianWithin * 2.1 + 0.1));
  const accepted = best.distance < threshold && best.distance < second.distance * 0.88;
  return {
    accepted,
    reason: accepted ? 'match' : 'unknown',
    label: accepted ? best.word.label : null,
    distance: best.distance,
    capturedTwoHands: sequenceUsesTwoHands(sample),
    nearestLabel: best.word.label,
    nearestRequiresTwoHands: wordRequiresTwoHands(best.word)
  };
}

export function validateVocabulary(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.words) || data.words.length < 1 || data.words.length > 30) throw new Error('El archivo no es un vocabulario compatible de Seña.');
  const labels = new Set();
  return data.words.map(word => {
    if (typeof word.label !== 'string' || !word.label.trim() || word.label.length > 32 || !Array.isArray(word.samples) || word.samples.length > 10) throw new Error('El vocabulario contiene una seña no válida.');
    const label = word.label.trim();
    if (labels.has(label.toLocaleLowerCase('es'))) throw new Error('Hay nombres de señas repetidos.');
    labels.add(label.toLocaleLowerCase('es'));
    for (const sequence of word.samples) {
      if (!Array.isArray(sequence) || sequence.length !== 24) throw new Error('Hay una muestra incompleta.');
      for (const f of sequence) {
        if (!Array.isArray(f) || f.length !== FRAME_SIZE || f.some(n => typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > 5) || ![0, 1].includes(f[0]) || ![0, 1].includes(f[67])) throw new Error('Hay coordenadas no válidas.');
      }
      if (sequence.filter(f => f[0] || f[67]).length < 15) throw new Error('Una muestra no contiene suficientes manos.');
    }
    return { label, samples: word.samples };
  });
}

import alphabetData from './abecedario-lsm.json';

const LETTERS_BY_CODE = Object.fromEntries(
  (alphabetData.letters || []).map(item => [item.letter, item])
);

/**
 * Configuraciones anatómicas de mano verificadas para Lengua de Señas Mexicana (LSM).
 * En ambos lados (Right y Left), +rx flexiona los dedos hacia la palma (+Y -> +Z).
 * thumb: [flex1, abductZ1, flex2, flex3] en grados.
 * index/middle/ring/pinky: [proximal, intermediate, distal, spread] en grados.
 */
export const HANDSHAPES = {
  relaxed: {
    thumb: [12, -8, 10, 6],
    index: [14, 16, 10, 0],
    middle: [18, 20, 12, 0],
    ring: [22, 24, 14, 0],
    pinky: [26, 26, 16, 0]
  },
  open: {
    thumb: [4, -26, 4, 2],
    index: [2, 2, 2, -6],
    middle: [2, 2, 2, -1],
    ring: [2, 2, 2, 3],
    pinky: [3, 3, 2, 8]
  },
  flatB: {
    thumb: [42, 28, 34, 18],
    index: [2, 2, 2, 0],
    middle: [2, 2, 2, 0],
    ring: [2, 2, 2, 0],
    pinky: [2, 2, 2, 0]
  },
  cuppedGracias: {
    thumb: [12, -16, 10, 6],
    index: [6, 6, 4, 0],
    middle: [42, 28, 14, 0],
    ring: [6, 6, 4, 0],
    pinky: [6, 6, 4, 0]
  },
  fistA: {
    thumb: [8, -24, 6, 4],
    index: [82, 92, 68, 0],
    middle: [84, 94, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 90, 68, 0]
  },
  fistS: {
    thumb: [46, 26, 42, 24],
    index: [84, 94, 72, 0],
    middle: [86, 96, 74, 0],
    ring: [86, 96, 74, 0],
    pinky: [84, 92, 72, 0]
  },
  letterI: {
    thumb: [44, 24, 34, 18],
    index: [84, 92, 70, 0],
    middle: [86, 94, 72, 0],
    ring: [86, 94, 72, 0],
    pinky: [2, 2, 2, 6]
  },
  letterIBent: {
    thumb: [44, 24, 34, 18],
    index: [84, 92, 70, 0],
    middle: [86, 94, 72, 0],
    ring: [86, 94, 72, 0],
    pinky: [48, 42, 24, 6]
  },
  letterL: {
    thumb: [4, -34, 2, 2],
    index: [2, 2, 2, 0],
    middle: [84, 92, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 90, 68, 0]
  },
  letterLBent: {
    thumb: [6, -32, 4, 2],
    index: [34, 42, 26, 0],
    middle: [84, 92, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 90, 68, 0]
  },
  letterH: {
    thumb: [40, 22, 28, 16],
    index: [3, 3, 2, -2],
    middle: [3, 3, 2, 2],
    ring: [82, 92, 70, 0],
    pinky: [82, 92, 70, 0]
  },
  letterU: {
    thumb: [42, 22, 30, 16],
    index: [4, 4, 2, 0],
    middle: [4, 4, 2, 0],
    ring: [84, 92, 70, 0],
    pinky: [84, 92, 70, 0]
  },
  letterD: {
    thumb: [38, 18, 28, 20],
    index: [2, 2, 2, 0],
    middle: [64, 70, 52, 0],
    ring: [72, 78, 56, 0],
    pinky: [76, 82, 60, 0]
  },
  letterF: {
    thumb: [34, 16, 26, 18],
    index: [54, 58, 40, 0],
    middle: [4, 4, 2, 0],
    ring: [4, 4, 2, 3],
    pinky: [5, 5, 3, 6]
  },
  letterY: {
    thumb: [4, -34, 4, 2],
    index: [84, 92, 70, 0],
    middle: [86, 94, 72, 0],
    ring: [86, 94, 72, 0],
    pinky: [4, 4, 2, 12]
  },
  letterC: {
    thumb: [24, -18, 22, 18],
    index: [34, 42, 34, 0],
    middle: [36, 44, 36, 0],
    ring: [38, 44, 36, 0],
    pinky: [40, 46, 36, 0]
  },
  letterX: {
    thumb: [42, 22, 30, 18],
    index: [18, 72, 66, 0],
    middle: [84, 94, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 92, 68, 0]
  },
  letterXRelaxed: {
    thumb: [40, 20, 28, 16],
    index: [6, 32, 28, 0],
    middle: [84, 94, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 92, 68, 0]
  },
  capulloComer: {
    thumb: [30, 14, 20, 12],
    index: [48, 32, 18, -2],
    middle: [50, 34, 18, 0],
    ring: [52, 36, 18, 2],
    pinky: [54, 38, 18, 4]
  },
  pinchNoOpen: {
    thumb: [22, 6, 16, 12],
    index: [22, 14, 10, 0],
    middle: [24, 16, 10, 0],
    ring: [82, 92, 70, 0],
    pinky: [82, 92, 70, 0]
  },
  pinchNoClosed: {
    thumb: [36, 16, 26, 18],
    index: [54, 42, 22, 0],
    middle: [56, 44, 22, 0],
    ring: [84, 92, 70, 0],
    pinky: [84, 92, 70, 0]
  },
  pointIndex: {
    thumb: [42, 22, 32, 18],
    index: [2, 2, 2, 0],
    middle: [84, 92, 70, 0],
    ring: [84, 92, 70, 0],
    pinky: [82, 90, 68, 0]
  },
  clawDolor: {
    thumb: [20, -14, 28, 20],
    index: [28, 48, 38, -4],
    middle: [30, 50, 40, 0],
    ring: [32, 50, 40, 4],
    pinky: [34, 52, 40, 8]
  }
};

/**
 * Convierte cualquier postura del abecedario existente (abecedario-lsm.json)
 * al formato de huesos del avatar humano 3D para deletreo automático fluido.
 */
export function letterPoseToAvatarHandshape(letterData) {
  const p = letterData?.pose3d;
  if (!p) return HANDSHAPES.open;

  const th = p.thumb || { mX: 0, mY: 0, mZ: 0, pX: 0, dX: 0 };
  const mapFinger = f => {
    const curl = f?.curl || [0, 0, 0];
    const spread = f?.spread || 0;
    return [
      Math.max(-8, Math.min(92, curl[0] * 0.96)),
      Math.max(-4, Math.min(98, curl[1] * 0.98)),
      Math.max(-4, Math.min(82, curl[2] * 0.95)),
      Math.max(-14, Math.min(14, spread * 0.85))
    ];
  };

  const thumbFlex1 = Math.max(-6, Math.min(54, 12 + (-th.mX || 0) * 0.55 + (th.mY || 0) * 0.25));
  const thumbAbduct1 = Math.max(-36, Math.min(34, -8 + (th.mZ || 0) * 0.45 + (th.mY || 0) * 0.35));
  const thumbFlex2 = Math.max(0, Math.min(58, (-th.pX || 0) * 0.72));
  const thumbFlex3 = Math.max(0, Math.min(58, (-th.dX || 0) * 0.68));

  return {
    thumb: [thumbFlex1, thumbAbduct1, thumbFlex2, thumbFlex3],
    index: mapFinger(p.index),
    middle: mapFinger(p.middle),
    ring: mapFinger(p.ring),
    pinky: mapFinger(p.pinky)
  };
}

/**
 * Calcula orientación del puño/muñeca en el espacio de deletreo del avatar
 * a partir de los ángulos wrist de abecedario-lsm.json.
 */
export function letterPoseToArmTarget(letterData, motionPhase = 0, horizontalShift = 0) {
  const wrist = letterData?.pose3d?.wrist || [0, 0, 0];
  const motion = letterData?.pose3d?.motion || 'none';

  let x = -0.19 + horizontalShift;
  let y = 1.40;
  let z = 0.30;

  let fingerDir = [0, 1, 0];
  let palmDir = [0, 0, 1];

  const wy = wrist[1] || 0;
  const wx = wrist[0] || 0;
  const wz = wrist[2] || 0;

  if (Math.abs(wy) >= 70 && Math.abs(wy) <= 120) {
    palmDir = wy > 0 ? [0.95, 0, 0.3] : [-0.95, 0, 0.3];
  } else if (Math.abs(wy) > 120) {
    palmDir = [0, 0, -1];
  }

  if (wx >= 45) {
    fingerDir = [0, -0.35, 0.94];
    palmDir = [0, -0.94, -0.35];
  } else if (wx <= -40) {
    fingerDir = [0, 0.75, -0.66];
  }

  if (Math.abs(wz) >= 40) {
    fingerDir = [wz > 0 ? 0.96 : -0.96, 0.22, 0.16];
    palmDir = [0, -0.25, 0.97];
  }

  const s = Math.sin(motionPhase * Math.PI * 2);
  const c = Math.cos(motionPhase * Math.PI * 2);
  if (motion === 'arc-j') {
    x += 0.045 * (1 - c);
    y -= 0.06 * Math.sin(motionPhase * Math.PI);
    z += 0.03 * Math.sin(motionPhase * Math.PI);
  } else if (motion === 'up-down-k') {
    y += 0.055 * s;
  } else if (motion === 'sway-n' || motion === 'shake-q') {
    x += 0.045 * s;
  } else if (motion === 'pull-x') {
    z -= 0.055 * Math.sin(motionPhase * Math.PI);
  } else if (motion === 'trace-z') {
    if (motionPhase < 0.33) {
      x += -0.05 + 0.10 * (motionPhase / 0.33);
      y += 0.04;
    } else if (motionPhase < 0.66) {
      const k = (motionPhase - 0.33) / 0.33;
      x += 0.05 - 0.10 * k;
      y += 0.04 - 0.08 * k;
    } else {
      const k = (motionPhase - 0.66) / 0.34;
      x += -0.05 + 0.10 * k;
      y -= 0.04;
    }
  }

  return {
    pos: [x, y, z],
    elbow: [-0.30, 1.16, 0.06],
    fingerDir,
    palmDir
  };
}

// Postura neutral natural de intérprete (codos relajados junto al torso, sin postura de manos en cintura)
export const REST_RIGHT_ARM = {
  pos: [-0.22, 1.05, 0.16],
  elbow: [-0.24, 1.19, 0.01],
  fingerDir: [0.06, -0.96, 0.27],
  palmDir: [0.94, 0.10, 0.32],
  handshape: 'relaxed'
};

export const REST_LEFT_ARM = {
  pos: [0.22, 1.05, 0.16],
  elbow: [0.24, 1.19, 0.01],
  fingerDir: [-0.06, -0.96, 0.27],
  palmDir: [-0.94, 0.10, 0.32],
  handshape: 'relaxed'
};

export const SIGN_CATEGORIES = [
  'Todas',
  'Saludos',
  'Preguntas',
  'Respuestas',
  'Personas',
  'Necesidades'
];

/**
 * Diccionario verificado de 40 señas cotidianas en Lengua de Señas Mexicana (LSM),
 * basado en configuraciones de referencia (Manos con Voz / Diccionario LSM SEP).
 */
export const LSM_SIGNS = {
  // ======================== SALUDOS Y CORTESÍA (9) ========================
  HOLA: {
    id: 'HOLA',
    label: 'Hola',
    category: 'Saludos',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Saludo cordial',
    description: 'Mano derecha en configuración H cerca de la sien derecha desplazándose hacia adelante.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.18, 1.56, 0.21],
          elbow: [-0.34, 1.28, 0.08],
          fingerDir: [0.12, 0.96, 0.24],
          palmDir: [0.28, -0.08, 0.96],
          handshape: 'letterH'
        },
        head: { pitch: -3, yaw: -4, roll: 5 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.27, 1.55, 0.30],
          elbow: [-0.36, 1.26, 0.10],
          fingerDir: [-0.14, 0.96, 0.24],
          palmDir: [0.15, -0.1, 0.98],
          handshape: 'letterH'
        },
        head: { pitch: 2, yaw: 3, roll: -4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.24, 1.53, 0.29],
          elbow: [-0.35, 1.25, 0.09],
          fingerDir: [0.04, 0.98, 0.2],
          palmDir: [0.15, -0.05, 0.98],
          handshape: 'letterH'
        },
        head: { pitch: 0, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  BUENOS_DIAS: {
    id: 'BUENOS_DIAS',
    label: 'Buenos días',
    category: 'Saludos',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Amable',
    description: 'Seña compuesta en LSM: Bueno (B desde barbilla/pecho) + Día (D elevándose como el sol).',
    durationMs: 1600,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.42, 0.24],
          elbow: [-0.31, 1.19, 0.08],
          fingerDir: [0.18, 0.92, 0.32],
          palmDir: [0.06, 0.28, -0.96],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.42,
        right: {
          pos: [-0.11, 1.39, 0.32],
          elbow: [-0.33, 1.19, 0.10],
          fingerDir: [0.02, 0.76, 0.65],
          palmDir: [0.22, 0.62, -0.75],
          handshape: 'flatB'
        },
        head: { pitch: -2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.21, 1.53, 0.29],
          elbow: [-0.35, 1.25, 0.09],
          fingerDir: [0, 0.98, 0.18],
          palmDir: [0.12, -0.05, 0.99],
          handshape: 'letterD'
        },
        head: { pitch: -3, yaw: -2, roll: 3 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_aa'
      }
    ]
  },

  BUENAS_TARDES: {
    id: 'BUENAS_TARDES',
    label: 'Buenas tardes',
    category: 'Saludos',
    twoHands: true,
    expression: 'happy',
    expressionLabel: 'Saludo vespertino',
    description: 'Seña Bueno seguida de Tarde: mano en F deslizándose sobre el antebrazo izquierdo.',
    durationMs: 1600,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.42, 0.24],
          elbow: [-0.31, 1.19, 0.08],
          fingerDir: [0.18, 0.92, 0.32],
          palmDir: [0.06, 0.28, -0.96],
          handshape: 'flatB'
        },
        left: {
          pos: [0.04, 1.26, 0.27],
          elbow: [0.30, 1.16, 0.08],
          fingerDir: [-0.88, 0.08, 0.46],
          palmDir: [0, -0.98, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.5,
        right: {
          pos: [0.02, 1.35, 0.28],
          elbow: [-0.31, 1.18, 0.10],
          fingerDir: [0.22, 0.85, 0.48],
          palmDir: [0.85, -0.25, -0.45],
          handshape: 'letterF'
        },
        left: {
          pos: [0.04, 1.26, 0.27],
          elbow: [0.30, 1.16, 0.08],
          fingerDir: [-0.88, 0.08, 0.46],
          palmDir: [0, -0.98, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.10, 1.34, 0.31],
          elbow: [-0.33, 1.18, 0.10],
          fingerDir: [0.10, 0.82, 0.56],
          palmDir: [0.82, -0.28, -0.50],
          handshape: 'letterF'
        },
        left: {
          pos: [0.04, 1.26, 0.27],
          elbow: [0.30, 1.16, 0.08],
          fingerDir: [-0.88, 0.08, 0.46],
          palmDir: [0, -0.98, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  BUENAS_NOCHES: {
    id: 'BUENAS_NOCHES',
    label: 'Buenas noches',
    category: 'Saludos',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Saludo nocturno',
    description: 'Seña Bueno seguida de Noche: mano curva descendiendo desde la frente frente al rostro.',
    durationMs: 1600,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.42, 0.24],
          elbow: [-0.31, 1.19, 0.08],
          fingerDir: [0.18, 0.92, 0.32],
          palmDir: [0.06, 0.28, -0.96],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.48,
        right: {
          pos: [-0.06, 1.56, 0.25],
          elbow: [-0.34, 1.27, 0.10],
          fingerDir: [0.35, 0.55, 0.75],
          palmDir: [0.15, -0.82, 0.55],
          handshape: 'letterC'
        },
        head: { pitch: -2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 1,
        right: {
          pos: [-0.06, 1.35, 0.26],
          elbow: [-0.32, 1.17, 0.09],
          fingerDir: [0.35, -0.15, 0.92],
          palmDir: [0.10, -0.96, -0.25],
          handshape: 'letterC'
        },
        head: { pitch: 5, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      }
    ]
  },

  MUCHO_GUSTO: {
    id: 'MUCHO_GUSTO',
    label: 'Mucho gusto',
    category: 'Saludos',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Alegría / cortesía',
    description: 'Palma abierta realizando movimiento circular cordial frente al corazón con sonrisa.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.02, 1.38, 0.23],
          elbow: [-0.32, 1.18, 0.08],
          fingerDir: [0.65, 0.72, 0.24],
          palmDir: [0.06, 0.22, -0.97],
          handshape: 'open'
        },
        head: { pitch: 3, yaw: -2, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.08, 1.32, 0.24],
          elbow: [-0.34, 1.16, 0.09],
          fingerDir: [0.70, 0.67, 0.24],
          palmDir: [0.08, 0.22, -0.97],
          handshape: 'open'
        },
        head: { pitch: 6, yaw: 2, roll: 5 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.01, 1.37, 0.23],
          elbow: [-0.31, 1.18, 0.08],
          fingerDir: [0.65, 0.72, 0.24],
          palmDir: [0.06, 0.22, -0.97],
          handshape: 'open'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  GRACIAS: {
    id: 'GRACIAS',
    label: 'Gracias',
    category: 'Saludos',
    twoHands: true,
    expression: 'happy',
    expressionLabel: 'Agradecimiento',
    description: 'LSM auténtica: dedo medio derecho flexionado toca la palma izquierda abierta y sube hacia adelante.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.37, 0.28],
          elbow: [-0.32, 1.19, 0.10],
          fingerDir: [0.42, -0.26, 0.87],
          palmDir: [0.25, -0.88, -0.4],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.31, 1.14, 0.09],
          fingerDir: [-0.32, 0.04, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.12, 1.49, 0.32],
          elbow: [-0.35, 1.24, 0.10],
          fingerDir: [0.14, 0.32, 0.94],
          palmDir: [0.15, -0.88, 0.42],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.31, 1.14, 0.09],
          fingerDir: [-0.32, 0.04, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 8, yaw: 0, roll: 2 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 1,
        right: {
          pos: [-0.13, 1.47, 0.31],
          elbow: [-0.35, 1.23, 0.10],
          fingerDir: [0.14, 0.26, 0.95],
          palmDir: [0.15, -0.88, 0.42],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.31, 1.14, 0.09],
          fingerDir: [-0.32, 0.04, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  POR_FAVOR: {
    id: 'POR_FAVOR',
    label: 'Por favor',
    category: 'Saludos',
    twoHands: true,
    expression: 'warm',
    expressionLabel: 'Petición amable',
    description: 'LSM auténtica: ambas palmas enfrentadas frente al pecho frotándose suavemente en ruego cordial.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.048, 1.36, 0.27],
          elbow: [-0.31, 1.17, 0.09],
          fingerDir: [0.05, 0.86, 0.50],
          palmDir: [0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        left: {
          pos: [0.048, 1.34, 0.27],
          elbow: [0.31, 1.17, 0.09],
          fingerDir: [-0.05, 0.86, 0.50],
          palmDir: [-0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.048, 1.39, 0.29],
          elbow: [-0.31, 1.18, 0.10],
          fingerDir: [0.05, 0.82, 0.56],
          palmDir: [0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        left: {
          pos: [0.048, 1.32, 0.27],
          elbow: [0.31, 1.16, 0.09],
          fingerDir: [-0.05, 0.88, 0.46],
          palmDir: [-0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        head: { pitch: 6, yaw: 0, roll: 5 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_FF'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.048, 1.33, 0.27],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.05, 0.88, 0.46],
          palmDir: [0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        left: {
          pos: [0.048, 1.38, 0.29],
          elbow: [0.31, 1.18, 0.10],
          fingerDir: [-0.05, 0.82, 0.56],
          palmDir: [-0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.048, 1.36, 0.28],
          elbow: [-0.31, 1.17, 0.09],
          fingerDir: [0.05, 0.85, 0.52],
          palmDir: [0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        left: {
          pos: [0.048, 1.35, 0.28],
          elbow: [0.31, 1.17, 0.09],
          fingerDir: [-0.05, 0.85, 0.52],
          palmDir: [-0.98, -0.05, 0.15],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  PERDON: {
    id: 'PERDON',
    label: 'Perdón',
    category: 'Saludos',
    twoHands: false,
    expression: 'sorry',
    expressionLabel: 'Disculpa',
    description: 'LSM auténtica: configuración Y apoyándose suavemente frente al mentón con gesto apenado.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.07, 1.44, 0.24],
          elbow: [-0.32, 1.20, 0.10],
          fingerDir: [0.15, 0.86, 0.48],
          palmDir: [0.85, -0.22, -0.46],
          handshape: 'letterY'
        },
        head: { pitch: 6, yaw: 0, roll: 8 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.48,
        right: {
          pos: [-0.10, 1.43, 0.28],
          elbow: [-0.33, 1.19, 0.11],
          fingerDir: [0.10, 0.84, 0.52],
          palmDir: [0.80, -0.25, -0.52],
          handshape: 'letterY'
        },
        head: { pitch: 8, yaw: 0, roll: 10 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.07, 1.44, 0.24],
          elbow: [-0.32, 1.20, 0.10],
          fingerDir: [0.15, 0.86, 0.48],
          palmDir: [0.85, -0.22, -0.46],
          handshape: 'letterY'
        },
        head: { pitch: 5, yaw: 0, roll: 6 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  ADIOS: {
    id: 'ADIOS',
    label: 'Adiós',
    category: 'Saludos',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Despedida cordial',
    description: 'Mano derecha abierta levantada saludando suavemente de lado a lado.',
    durationMs: 1400,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.26, 1.54, 0.27],
          elbow: [-0.36, 1.25, 0.08],
          fingerDir: [-0.28, 0.94, 0.18],
          palmDir: [0.08, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: -5 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.20, 1.55, 0.28],
          elbow: [-0.35, 1.26, 0.08],
          fingerDir: [0.24, 0.95, 0.18],
          palmDir: [0.05, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: 5 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.26, 1.54, 0.27],
          elbow: [-0.36, 1.25, 0.08],
          fingerDir: [-0.26, 0.95, 0.18],
          palmDir: [0.08, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: -4 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 1,
        right: {
          pos: [-0.22, 1.54, 0.27],
          elbow: [-0.35, 1.25, 0.08],
          fingerDir: [0.16, 0.97, 0.18],
          palmDir: [0.06, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: 2 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  // ======================== PREGUNTAS CLAVE (7) ========================
  COMO_ESTAS: {
    id: 'COMO_ESTAS',
    label: '¿Cómo estás?',
    category: 'Preguntas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Pregunta (cejas arriba)',
    description: 'Ambas manos giran suavemente al frente abriendo las palmas con expresión interrogativa.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.14, 1.34, 0.27],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.28, 0.32, 0.90],
          palmDir: [0.65, -0.5, -0.55],
          handshape: 'open'
        },
        left: {
          pos: [0.14, 1.34, 0.27],
          elbow: [0.33, 1.16, 0.08],
          fingerDir: [-0.28, 0.32, 0.90],
          palmDir: [-0.65, -0.5, -0.55],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 0, roll: 5 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.22, 1.36, 0.31],
          elbow: [-0.35, 1.16, 0.08],
          fingerDir: [-0.2, 0.2, 0.96],
          palmDir: [0.1, 0.96, -0.25],
          handshape: 'open'
        },
        left: {
          pos: [0.22, 1.36, 0.31],
          elbow: [0.35, 1.16, 0.08],
          fingerDir: [0.2, 0.2, 0.96],
          palmDir: [-0.1, 0.96, -0.25],
          handshape: 'open'
        },
        head: { pitch: 7, yaw: 0, roll: 7 },
        spine: { pitch: 4, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.21, 1.35, 0.30],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [-0.18, 0.18, 0.96],
          palmDir: [0.1, 0.96, -0.25],
          handshape: 'open'
        },
        left: {
          pos: [0.21, 1.35, 0.30],
          elbow: [0.34, 1.16, 0.08],
          fingerDir: [0.18, 0.18, 0.96],
          palmDir: [-0.1, 0.96, -0.25],
          handshape: 'open'
        },
        head: { pitch: 6, yaw: 0, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  COMO: {
    id: 'COMO',
    label: '¿Cómo?',
    category: 'Preguntas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Pregunta de modo',
    description: 'LSM auténtica: ambas manos curvas frente al pecho girando hacia arriba para mostrar las palmas.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.11, 1.35, 0.28],
          elbow: [-0.32, 1.16, 0.08],
          fingerDir: [0.32, 0.42, 0.85],
          palmDir: [0.78, -0.42, -0.46],
          handshape: 'letterC'
        },
        left: {
          pos: [0.11, 1.35, 0.28],
          elbow: [0.32, 1.16, 0.08],
          fingerDir: [-0.32, 0.42, 0.85],
          palmDir: [-0.78, -0.42, -0.46],
          handshape: 'letterC'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.6,
        right: {
          pos: [-0.17, 1.37, 0.30],
          elbow: [-0.34, 1.17, 0.08],
          fingerDir: [-0.12, 0.28, 0.95],
          palmDir: [0.15, 0.94, -0.28],
          handshape: 'letterC'
        },
        left: {
          pos: [0.17, 1.37, 0.30],
          elbow: [0.34, 1.17, 0.08],
          fingerDir: [0.12, 0.28, 0.95],
          palmDir: [-0.15, 0.94, -0.28],
          handshape: 'letterC'
        },
        head: { pitch: 7, yaw: 0, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.16, 1.36, 0.30],
          elbow: [-0.34, 1.17, 0.08],
          fingerDir: [-0.10, 0.28, 0.95],
          palmDir: [0.15, 0.94, -0.28],
          handshape: 'letterC'
        },
        left: {
          pos: [0.16, 1.36, 0.30],
          elbow: [0.34, 1.17, 0.08],
          fingerDir: [0.10, 0.28, 0.95],
          palmDir: [-0.15, 0.94, -0.28],
          handshape: 'letterC'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  DONDE: {
    id: 'DONDE',
    label: '¿Dónde?',
    category: 'Preguntas',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Pregunta espacial',
    description: 'Dedo índice derecho hacia arriba oscilando de lado a lado con expresión interrogativa.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.15, 1.43, 0.29],
          elbow: [-0.33, 1.18, 0.08],
          fingerDir: [-0.18, 0.96, 0.20],
          palmDir: [0.10, -0.20, 0.97],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: -4, roll: 5 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.33,
        right: {
          pos: [-0.23, 1.43, 0.29],
          elbow: [-0.35, 1.18, 0.08],
          fingerDir: [0.20, 0.96, 0.20],
          palmDir: [0.10, -0.20, 0.97],
          handshape: 'pointIndex'
        },
        head: { pitch: 6, yaw: 4, roll: -4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.66,
        right: {
          pos: [-0.14, 1.43, 0.29],
          elbow: [-0.33, 1.18, 0.08],
          fingerDir: [-0.20, 0.96, 0.20],
          palmDir: [0.10, -0.20, 0.97],
          handshape: 'pointIndex'
        },
        head: { pitch: 6, yaw: -3, roll: 5 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.21, 1.43, 0.29],
          elbow: [-0.35, 1.18, 0.08],
          fingerDir: [0.14, 0.97, 0.20],
          palmDir: [0.10, -0.20, 0.97],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  QUE: {
    id: 'QUE',
    label: '¿Qué?',
    category: 'Preguntas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Pregunta abierta',
    description: 'Ambas manos abiertas con palmas hacia arriba desplazándose ligeramente hacia los lados.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.14, 1.32, 0.28],
          elbow: [-0.32, 1.16, 0.08],
          fingerDir: [-0.12, 0.10, 0.98],
          palmDir: [0.12, 0.98, -0.10],
          handshape: 'open'
        },
        left: {
          pos: [0.14, 1.32, 0.28],
          elbow: [0.32, 1.16, 0.08],
          fingerDir: [0.12, 0.10, 0.98],
          palmDir: [-0.12, 0.98, -0.10],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.23, 1.34, 0.30],
          elbow: [-0.35, 1.16, 0.08],
          fingerDir: [-0.28, 0.12, 0.95],
          palmDir: [0.10, 0.98, -0.12],
          handshape: 'open'
        },
        left: {
          pos: [0.23, 1.34, 0.30],
          elbow: [0.35, 1.16, 0.08],
          fingerDir: [0.28, 0.12, 0.95],
          palmDir: [-0.10, 0.98, -0.12],
          handshape: 'open'
        },
        head: { pitch: 7, yaw: 0, roll: 6 },
        spine: { pitch: 4, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.19, 1.33, 0.29],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [-0.20, 0.10, 0.97],
          palmDir: [0.10, 0.98, -0.10],
          handshape: 'open'
        },
        left: {
          pos: [0.19, 1.33, 0.29],
          elbow: [0.34, 1.16, 0.08],
          fingerDir: [0.20, 0.10, 0.97],
          palmDir: [-0.10, 0.98, -0.10],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  QUIEN: {
    id: 'QUIEN',
    label: '¿Quién?',
    category: 'Preguntas',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Pregunta personal',
    description: 'Dedo índice cerca del mentón realizando un pequeño trazo circular hacia adelante.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.08, 1.46, 0.25],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.32, 0.85, 0.42],
          palmDir: [0.90, -0.25, -0.35],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: 0, roll: 5 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.04, 1.48, 0.28],
          elbow: [-0.32, 1.21, 0.10],
          fingerDir: [0.20, 0.78, 0.58],
          palmDir: [0.92, -0.22, -0.32],
          handshape: 'pointIndex'
        },
        head: { pitch: 7, yaw: 2, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.08, 1.45, 0.26],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.28, 0.84, 0.46],
          palmDir: [0.90, -0.25, -0.35],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  CUANDO: {
    id: 'CUANDO',
    label: '¿Cuándo?',
    category: 'Preguntas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Pregunta temporal',
    description: 'Índice derecho girando alrededor del índice izquierdo levantado frente al pecho.',
    durationMs: 1400,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.07, 1.42, 0.30],
          elbow: [-0.32, 1.18, 0.09],
          fingerDir: [0.35, 0.75, 0.56],
          palmDir: [0.85, -0.35, -0.38],
          handshape: 'pointIndex'
        },
        left: {
          pos: [0.06, 1.33, 0.27],
          elbow: [0.30, 1.15, 0.08],
          fingerDir: [-0.08, 0.96, 0.26],
          palmDir: [-0.94, -0.08, 0.32],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.04, 1.37, 0.34],
          elbow: [-0.31, 1.17, 0.10],
          fingerDir: [0.38, 0.72, 0.58],
          palmDir: [0.82, -0.38, -0.42],
          handshape: 'pointIndex'
        },
        left: {
          pos: [0.06, 1.33, 0.27],
          elbow: [0.30, 1.15, 0.08],
          fingerDir: [-0.08, 0.96, 0.26],
          palmDir: [-0.94, -0.08, 0.32],
          handshape: 'pointIndex'
        },
        head: { pitch: 7, yaw: 0, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.07, 1.41, 0.30],
          elbow: [-0.32, 1.18, 0.09],
          fingerDir: [0.35, 0.75, 0.56],
          palmDir: [0.85, -0.35, -0.38],
          handshape: 'pointIndex'
        },
        left: {
          pos: [0.06, 1.33, 0.27],
          elbow: [0.30, 1.15, 0.08],
          fingerDir: [-0.08, 0.96, 0.26],
          palmDir: [-0.94, -0.08, 0.32],
          handshape: 'pointIndex'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  CUANTO: {
    id: 'CUANTO',
    label: '¿Cuánto?',
    category: 'Preguntas',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Pregunta de cantidad',
    description: 'Mano derecha abriendo los dedos hacia arriba desde capullo frente al pecho.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.16, 1.35, 0.28],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.08, 0.45, 0.89],
          palmDir: [0.12, 0.88, -0.45],
          handshape: 'capulloComer'
        },
        head: { pitch: 4, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.17, 1.40, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.04, 0.55, 0.83],
          palmDir: [0.10, 0.83, -0.55],
          handshape: 'open'
        },
        head: { pitch: 7, yaw: 0, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.17, 1.39, 0.29],
          elbow: [-0.34, 1.17, 0.08],
          fingerDir: [0.04, 0.55, 0.83],
          palmDir: [0.10, 0.83, -0.55],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  // ======================== RESPUESTAS Y COMUNICACIÓN (8) ========================
  SI: {
    id: 'SI',
    label: 'Sí',
    category: 'Respuestas',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Afirmativa (asentimiento)',
    description: 'LSM auténtica (Manos con Voz): configuración I flexionando el dedo meñique dos veces con asentimiento.',
    durationMs: 1200,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.17, 1.42, 0.29],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.05, 0.96, 0.26],
          palmDir: [0.85, -0.15, 0.50],
          handshape: 'letterI'
        },
        head: { pitch: -3, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 0.3,
        right: {
          pos: [-0.17, 1.40, 0.30],
          elbow: [-0.34, 1.17, 0.08],
          fingerDir: [0.05, 0.90, 0.42],
          palmDir: [0.85, -0.22, 0.48],
          handshape: 'letterIBent'
        },
        head: { pitch: 12, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 0.62,
        right: {
          pos: [-0.17, 1.42, 0.29],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.05, 0.96, 0.26],
          palmDir: [0.85, -0.15, 0.50],
          handshape: 'letterI'
        },
        head: { pitch: -2, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 0.88,
        right: {
          pos: [-0.17, 1.40, 0.30],
          elbow: [-0.34, 1.17, 0.08],
          fingerDir: [0.05, 0.90, 0.42],
          palmDir: [0.85, -0.22, 0.48],
          handshape: 'letterIBent'
        },
        head: { pitch: 10, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      },
      {
        t: 1,
        right: {
          pos: [-0.17, 1.41, 0.29],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.05, 0.95, 0.30],
          palmDir: [0.85, -0.18, 0.49],
          handshape: 'letterI'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  NO: {
    id: 'NO',
    label: 'No',
    category: 'Respuestas',
    twoHands: false,
    expression: 'negative',
    expressionLabel: 'Negativa (cabeza lateral)',
    description: 'Índice y medio cierran sobre el pulgar en pinza mientras la cabeza niega de lado a lado.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.18, 1.42, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.55, -0.52, 0.65],
          handshape: 'pinchNoOpen'
        },
        head: { pitch: 0, yaw: -14, roll: 0 },
        spine: { pitch: 0, yaw: -2 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.3,
        right: {
          pos: [-0.17, 1.41, 0.31],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.55, -0.56, 0.62],
          handshape: 'pinchNoClosed'
        },
        head: { pitch: 0, yaw: 14, roll: 0 },
        spine: { pitch: 0, yaw: 2 },
        viseme: 'viseme_O'
      },
      {
        t: 0.62,
        right: {
          pos: [-0.18, 1.42, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.55, -0.52, 0.65],
          handshape: 'pinchNoOpen'
        },
        head: { pitch: 0, yaw: -12, roll: 0 },
        spine: { pitch: 0, yaw: -1 },
        viseme: 'viseme_O'
      },
      {
        t: 0.88,
        right: {
          pos: [-0.17, 1.41, 0.31],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.55, -0.56, 0.62],
          handshape: 'pinchNoClosed'
        },
        head: { pitch: 0, yaw: 10, roll: 0 },
        spine: { pitch: 0, yaw: 1 },
        viseme: 'viseme_sil'
      },
      {
        t: 1,
        right: {
          pos: [-0.18, 1.41, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.55, -0.56, 0.62],
          handshape: 'pinchNoClosed'
        },
        head: { pitch: 0, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  BIEN: {
    id: 'BIEN',
    label: 'Bien',
    category: 'Respuestas',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Positiva',
    description: 'Mano derecha en B partiendo cerca de la barbilla/pecho hacia adelante con gesto afirmativo.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.41, 0.24],
          elbow: [-0.32, 1.19, 0.08],
          fingerDir: [0.22, 0.92, 0.30],
          palmDir: [0.08, 0.26, -0.96],
          handshape: 'flatB'
        },
        head: { pitch: -2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.09, 1.39, 0.34],
          elbow: [-0.34, 1.19, 0.10],
          fingerDir: [0.05, 0.86, 0.50],
          palmDir: [0.15, 0.45, -0.88],
          handshape: 'flatB'
        },
        head: { pitch: 7, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.09, 1.39, 0.33],
          elbow: [-0.34, 1.19, 0.10],
          fingerDir: [0.05, 0.86, 0.50],
          palmDir: [0.15, 0.45, -0.88],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  MAL: {
    id: 'MAL',
    label: 'Mal',
    category: 'Respuestas',
    twoHands: false,
    expression: 'negative',
    expressionLabel: 'Desagrado / negativa',
    description: 'Mano derecha sale frente a la barbilla girando la palma hacia abajo con expresión seria.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.05, 1.44, 0.24],
          elbow: [-0.32, 1.20, 0.10],
          fingerDir: [0.15, 0.85, 0.50],
          palmDir: [0.05, 0.44, -0.90],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: -4, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.18, 1.32, 0.32],
          elbow: [-0.35, 1.16, 0.09],
          fingerDir: [-0.15, -0.22, 0.96],
          palmDir: [0.05, -0.97, -0.22],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 8, roll: -4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.18, 1.32, 0.31],
          elbow: [-0.35, 1.16, 0.09],
          fingerDir: [-0.15, -0.22, 0.96],
          palmDir: [0.05, -0.97, -0.22],
          handshape: 'open'
        },
        head: { pitch: 4, yaw: 4, roll: -3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  ENTENDER: {
    id: 'ENTENDER',
    label: 'Entender',
    category: 'Respuestas',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Comprensión',
    description: 'Mano cerca de la sien levantando el índice con claridad y asentimiento.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.17, 1.56, 0.22],
          elbow: [-0.34, 1.28, 0.08],
          fingerDir: [0.15, 0.95, 0.25],
          palmDir: [0.75, -0.20, -0.62],
          handshape: 'fistS'
        },
        head: { pitch: -2, yaw: -3, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.19, 1.58, 0.25],
          elbow: [-0.35, 1.29, 0.09],
          fingerDir: [0.08, 0.97, 0.22],
          palmDir: [0.75, -0.18, -0.63],
          handshape: 'pointIndex'
        },
        head: { pitch: 8, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 1,
        right: {
          pos: [-0.19, 1.57, 0.25],
          elbow: [-0.35, 1.28, 0.09],
          fingerDir: [0.08, 0.97, 0.22],
          palmDir: [0.75, -0.18, -0.63],
          handshape: 'pointIndex'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  NO_ENTIENDO: {
    id: 'NO_ENTIENDO',
    label: 'No entiendo',
    category: 'Respuestas',
    twoHands: false,
    expression: 'negative',
    expressionLabel: 'Duda / no comprensión',
    description: 'Índice en la sien acompañado de negación lateral de cabeza y ceño fruncido.',
    durationMs: 1400,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.18, 1.56, 0.23],
          elbow: [-0.35, 1.28, 0.08],
          fingerDir: [0.12, 0.96, 0.24],
          palmDir: [0.75, -0.18, -0.63],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: -11, roll: -3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.21, 1.48, 0.28],
          elbow: [-0.35, 1.22, 0.09],
          fingerDir: [-0.15, 0.94, 0.30],
          palmDir: [0.15, -0.30, 0.94],
          handshape: 'pinchNoClosed'
        },
        head: { pitch: 3, yaw: 12, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.19, 1.46, 0.28],
          elbow: [-0.34, 1.21, 0.09],
          fingerDir: [0.12, 0.94, 0.32],
          palmDir: [0.15, -0.30, 0.94],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: -8, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  DESPACIO: {
    id: 'DESPACIO',
    label: 'Despacio',
    category: 'Respuestas',
    twoHands: true,
    expression: 'warm',
    expressionLabel: 'Calma / pausa',
    description: 'LSM auténtica: palma derecha deslizándose lentamente sobre el dorso de la mano izquierda.',
    durationMs: 1650,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [0.02, 1.34, 0.32],
          elbow: [-0.30, 1.18, 0.10],
          fingerDir: [0.32, -0.04, 0.95],
          palmDir: [0.05, -0.99, -0.06],
          handshape: 'flatB'
        },
        left: {
          pos: [0.08, 1.24, 0.28],
          elbow: [0.30, 1.14, 0.08],
          fingerDir: [-0.32, 0.04, 0.95],
          palmDir: [-0.05, -0.99, 0.06],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_DD'
      },
      {
        t: 1,
        right: {
          pos: [-0.05, 1.35, 0.26],
          elbow: [-0.32, 1.18, 0.08],
          fingerDir: [0.32, 0.04, 0.95],
          palmDir: [0.05, -0.99, 0.05],
          handshape: 'flatB'
        },
        left: {
          pos: [0.08, 1.24, 0.28],
          elbow: [0.30, 1.14, 0.08],
          fingerDir: [-0.32, 0.04, 0.95],
          palmDir: [-0.05, -0.99, 0.06],
          handshape: 'flatB'
        },
        head: { pitch: 5, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      }
    ]
  },

  REPETIR: {
    id: 'REPETIR',
    label: 'Repetir',
    category: 'Respuestas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Solicitud amable',
    description: 'Mano derecha en U girando en arco sobre la palma izquierda abierta (otra vez / repetir).',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.12, 1.40, 0.29],
          elbow: [-0.34, 1.19, 0.09],
          fingerDir: [0.25, 0.55, 0.80],
          palmDir: [0.15, 0.80, -0.58],
          handshape: 'letterU'
        },
        left: {
          pos: [0.09, 1.25, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.30, 0.05, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 3, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_RR'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.01, 1.35, 0.28],
          elbow: [-0.31, 1.17, 0.09],
          fingerDir: [0.42, -0.12, 0.90],
          palmDir: [0.10, -0.96, -0.20],
          handshape: 'letterU'
        },
        left: {
          pos: [0.09, 1.25, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.30, 0.05, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 6, yaw: 0, roll: 4 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.02, 1.35, 0.28],
          elbow: [-0.31, 1.17, 0.09],
          fingerDir: [0.42, -0.12, 0.90],
          palmDir: [0.10, -0.96, -0.20],
          handshape: 'letterU'
        },
        left: {
          pos: [0.09, 1.25, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.30, 0.05, 0.95],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'open'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  ESPERAR: {
    id: 'ESPERAR',
    label: 'Esperar',
    category: 'Respuestas',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Calma / momento',
    description: 'LSM auténtica: mano abierta con palma arriba flexionando suavemente los dedos frente al pecho.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.15, 1.35, 0.29],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.06, 0.16, 0.98],
          palmDir: [0.10, 0.98, -0.16],
          handshape: 'open'
        },
        head: { pitch: 2, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.15, 1.34, 0.30],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.06, 0.22, 0.97],
          palmDir: [0.10, 0.97, -0.22],
          handshape: 'letterC'
        },
        head: { pitch: 4, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.15, 1.35, 0.29],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.06, 0.16, 0.98],
          palmDir: [0.10, 0.98, -0.16],
          handshape: 'open'
        },
        head: { pitch: 2, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.15, 1.34, 0.30],
          elbow: [-0.33, 1.16, 0.08],
          fingerDir: [0.06, 0.22, 0.97],
          palmDir: [0.10, 0.97, -0.22],
          handshape: 'letterC'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  // ======================== PERSONAS Y PRESENTACIÓN (5) ========================
  YO: {
    id: 'YO',
    label: 'Yo',
    category: 'Personas',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Presentación',
    description: 'Dedo índice derecho señalando suavemente el centro del propio pecho.',
    durationMs: 1050,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.12, 1.36, 0.35],
          elbow: [-0.33, 1.18, 0.12],
          fingerDir: [0.42, 0.12, -0.90],
          palmDir: [0.15, -0.98, -0.12],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.07, 1.36, 0.33],
          elbow: [-0.32, 1.18, 0.12],
          fingerDir: [0.38, 0.10, -0.92],
          palmDir: [0.12, -0.98, -0.10],
          handshape: 'pointIndex'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.08, 1.36, 0.335],
          elbow: [-0.32, 1.18, 0.12],
          fingerDir: [0.38, 0.10, -0.92],
          palmDir: [0.12, -0.98, -0.10],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  TU: {
    id: 'TU',
    label: 'Tú / Usted',
    category: 'Personas',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Directa',
    description: 'Dedo índice derecho señalando con naturalidad hacia el interlocutor al frente.',
    durationMs: 1050,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.15, 1.37, 0.27],
          elbow: [-0.32, 1.17, 0.08],
          fingerDir: [0.10, 0.12, 0.99],
          palmDir: [0.96, -0.20, -0.12],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 0.6,
        right: {
          pos: [-0.12, 1.38, 0.34],
          elbow: [-0.31, 1.18, 0.10],
          fingerDir: [0.12, 0.06, 0.99],
          palmDir: [0.96, -0.20, -0.12],
          handshape: 'pointIndex'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 1,
        right: {
          pos: [-0.13, 1.38, 0.33],
          elbow: [-0.31, 1.18, 0.10],
          fingerDir: [0.12, 0.06, 0.99],
          palmDir: [0.96, -0.20, -0.12],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  NOMBRE: {
    id: 'NOMBRE',
    label: 'Nombre',
    category: 'Personas',
    twoHands: true,
    expression: 'warm',
    expressionLabel: 'Identidad',
    description: 'LSM auténtica: configuraciones H de ambas manos tocándose en cruz dos veces frente al pecho.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.10, 1.40, 0.27],
          elbow: [-0.33, 1.18, 0.09],
          fingerDir: [0.68, 0.04, 0.73],
          palmDir: [0.68, -0.25, -0.68],
          handshape: 'letterH'
        },
        left: {
          pos: [0.10, 1.31, 0.27],
          elbow: [0.32, 1.14, 0.09],
          fingerDir: [-0.68, 0.08, 0.73],
          palmDir: [-0.68, 0.25, 0.68],
          handshape: 'letterH'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.09, 1.36, 0.28],
          elbow: [-0.32, 1.16, 0.09],
          fingerDir: [0.68, -0.02, 0.73],
          palmDir: [0.68, -0.25, -0.68],
          handshape: 'letterH'
        },
        left: {
          pos: [0.10, 1.31, 0.27],
          elbow: [0.32, 1.14, 0.09],
          fingerDir: [-0.68, 0.08, 0.73],
          palmDir: [-0.68, 0.25, 0.68],
          handshape: 'letterH'
        },
        head: { pitch: 5, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.68,
        right: {
          pos: [-0.10, 1.40, 0.27],
          elbow: [-0.33, 1.18, 0.09],
          fingerDir: [0.68, 0.04, 0.73],
          palmDir: [0.68, -0.25, -0.68],
          handshape: 'letterH'
        },
        left: {
          pos: [0.10, 1.31, 0.27],
          elbow: [0.32, 1.14, 0.09],
          fingerDir: [-0.68, 0.08, 0.73],
          palmDir: [-0.68, 0.25, 0.68],
          handshape: 'letterH'
        },
        head: { pitch: 3, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 1,
        right: {
          pos: [-0.09, 1.36, 0.28],
          elbow: [-0.32, 1.16, 0.09],
          fingerDir: [0.68, -0.02, 0.73],
          palmDir: [0.68, -0.25, -0.68],
          handshape: 'letterH'
        },
        left: {
          pos: [0.10, 1.31, 0.27],
          elbow: [0.32, 1.14, 0.09],
          fingerDir: [-0.68, 0.08, 0.73],
          palmDir: [-0.68, 0.25, 0.68],
          handshape: 'letterH'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  AMIGO: {
    id: 'AMIGO',
    label: 'Amigo',
    category: 'Personas',
    twoHands: true,
    expression: 'happy',
    expressionLabel: 'Afecto / cercanía',
    description: 'Mano derecha posándose con calidez sobre la mano izquierda frente al corazón.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.10, 1.39, 0.29],
          elbow: [-0.33, 1.18, 0.09],
          fingerDir: [0.42, -0.08, 0.90],
          palmDir: [0.10, -0.96, -0.20],
          handshape: 'open'
        },
        left: {
          pos: [0.08, 1.26, 0.28],
          elbow: [0.30, 1.14, 0.08],
          fingerDir: [-0.32, 0.05, 0.94],
          palmDir: [0.08, 0.98, -0.12],
          handshape: 'open'
        },
        head: { pitch: 2, yaw: 0, roll: 3 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.6,
        right: {
          pos: [-0.02, 1.35, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.44, -0.10, 0.89],
          palmDir: [0.10, -0.96, -0.20],
          handshape: 'open'
        },
        left: {
          pos: [0.08, 1.26, 0.28],
          elbow: [0.30, 1.14, 0.08],
          fingerDir: [-0.32, 0.05, 0.94],
          palmDir: [0.08, 0.98, -0.12],
          handshape: 'open'
        },
        head: { pitch: 5, yaw: 0, roll: 5 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 1,
        right: {
          pos: [-0.02, 1.35, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.44, -0.10, 0.89],
          palmDir: [0.10, -0.96, -0.20],
          handshape: 'open'
        },
        left: {
          pos: [0.08, 1.26, 0.28],
          elbow: [0.30, 1.14, 0.08],
          fingerDir: [-0.32, 0.05, 0.94],
          palmDir: [0.08, 0.98, -0.12],
          handshape: 'open'
        },
        head: { pitch: 3, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  FAMILIA: {
    id: 'FAMILIA',
    label: 'Familia',
    category: 'Personas',
    twoHands: true,
    expression: 'happy',
    expressionLabel: 'Unión',
    description: 'Ambas manos en configuración F trazando un círculo de unión frente al pecho.',
    durationMs: 1500,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.06, 1.38, 0.26],
          elbow: [-0.32, 1.18, 0.08],
          fingerDir: [0.10, 0.95, 0.28],
          palmDir: [0.25, -0.28, 0.92],
          handshape: 'letterF'
        },
        left: {
          pos: [0.06, 1.38, 0.26],
          elbow: [0.32, 1.18, 0.08],
          fingerDir: [-0.10, 0.95, 0.28],
          palmDir: [-0.25, -0.28, 0.92],
          handshape: 'letterF'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_FF'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.19, 1.37, 0.31],
          elbow: [-0.35, 1.18, 0.09],
          fingerDir: [0.05, 0.95, 0.30],
          palmDir: [0.85, -0.15, 0.50],
          handshape: 'letterF'
        },
        left: {
          pos: [0.19, 1.37, 0.31],
          elbow: [0.35, 1.18, 0.09],
          fingerDir: [-0.05, 0.95, 0.30],
          palmDir: [-0.85, -0.15, 0.50],
          handshape: 'letterF'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.06, 1.36, 0.34],
          elbow: [-0.32, 1.17, 0.10],
          fingerDir: [0.18, 0.94, 0.28],
          palmDir: [0.55, 0.15, -0.82],
          handshape: 'letterF'
        },
        left: {
          pos: [0.06, 1.36, 0.34],
          elbow: [0.32, 1.17, 0.10],
          fingerDir: [-0.18, 0.94, 0.28],
          palmDir: [-0.55, 0.15, -0.82],
          handshape: 'letterF'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  // ======================== NECESIDADES, SALUD Y LUGARES (8) ========================
  AYUDA: {
    id: 'AYUDA',
    label: 'Ayuda',
    category: 'Necesidades',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Atenta / solicitud',
    description: 'LSM auténtica: puño derecho en A apoyado sobre palma izquierda abierta; ambas suben juntas.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.03, 1.35, 0.28],
          elbow: [-0.32, 1.17, 0.10],
          fingerDir: [0.22, 0.12, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.25, 0.29],
          elbow: [0.31, 1.12, 0.10],
          fingerDir: [-0.25, 0.05, 0.96],
          palmDir: [0.05, 0.99, -0.08],
          handshape: 'open'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.03, 1.48, 0.30],
          elbow: [-0.34, 1.24, 0.11],
          fingerDir: [0.20, 0.15, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.38, 0.31],
          elbow: [0.34, 1.20, 0.11],
          fingerDir: [-0.25, 0.08, 0.96],
          palmDir: [0.05, 0.99, -0.1],
          handshape: 'open'
        },
        head: { pitch: -2, yaw: 0, roll: 3 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 1,
        right: {
          pos: [-0.03, 1.46, 0.29],
          elbow: [-0.34, 1.23, 0.10],
          fingerDir: [0.20, 0.12, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.36, 0.30],
          elbow: [0.34, 1.19, 0.10],
          fingerDir: [-0.25, 0.06, 0.96],
          palmDir: [0.05, 0.99, -0.08],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  NECESITAR: {
    id: 'NECESITAR',
    label: 'Necesitar',
    category: 'Necesidades',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Énfasis / solicitud',
    description: 'Índice derecho en gancho (X) visible en ángulo lateral flexionándose dos veces con firmeza.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.16, 1.43, 0.29],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.92, 0.36],
          palmDir: [0.92, -0.18, 0.34],
          handshape: 'letterXRelaxed'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.33,
        right: {
          pos: [-0.16, 1.38, 0.30],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.92, -0.22, 0.32],
          handshape: 'letterX'
        },
        head: { pitch: 6, yaw: 0, roll: 0 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.66,
        right: {
          pos: [-0.16, 1.43, 0.29],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [0.15, 0.92, 0.36],
          palmDir: [0.92, -0.18, 0.34],
          handshape: 'letterXRelaxed'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 1,
        right: {
          pos: [-0.16, 1.38, 0.30],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.92, -0.22, 0.32],
          handshape: 'letterX'
        },
        head: { pitch: 5, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  AGUA: {
    id: 'AGUA',
    label: 'Agua',
    category: 'Necesidades',
    twoHands: false,
    expression: 'neutral',
    expressionLabel: 'Clara',
    description: 'LSM auténtica (Manos con Voz): configuración L frente al mentón flexionando suavemente el índice.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.08, 1.45, 0.25],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.22, 0.94, 0.26],
          palmDir: [0.94, -0.22, -0.24],
          handshape: 'letterL'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.45,
        right: {
          pos: [-0.07, 1.47, 0.24],
          elbow: [-0.33, 1.22, 0.09],
          fingerDir: [0.22, 0.92, 0.32],
          palmDir: [0.94, -0.24, -0.24],
          handshape: 'letterLBent'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 1,
        right: {
          pos: [-0.08, 1.45, 0.25],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.22, 0.94, 0.26],
          palmDir: [0.94, -0.22, -0.24],
          handshape: 'letterL'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  COMER: {
    id: 'COMER',
    label: 'Comer',
    category: 'Necesidades',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Cotidiana',
    description: 'LSM auténtica: yemas de los dedos unidas (capullo) acercándose dos veces hacia la boca.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.09, 1.44, 0.29],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.28, 0.72, -0.63],
          palmDir: [0.85, -0.45, 0.26],
          handshape: 'capulloComer'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.06, 1.48, 0.25],
          elbow: [-0.33, 1.23, 0.10],
          fingerDir: [0.30, 0.68, -0.66],
          palmDir: [0.85, -0.45, 0.26],
          handshape: 'capulloComer'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.09, 1.44, 0.29],
          elbow: [-0.33, 1.20, 0.09],
          fingerDir: [0.28, 0.72, -0.63],
          palmDir: [0.85, -0.45, 0.26],
          handshape: 'capulloComer'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 1,
        right: {
          pos: [-0.06, 1.48, 0.25],
          elbow: [-0.33, 1.23, 0.10],
          fingerDir: [0.30, 0.68, -0.66],
          palmDir: [0.85, -0.45, 0.26],
          handshape: 'capulloComer'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  BANO: {
    id: 'BANO',
    label: 'Baño',
    category: 'Necesidades',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Consulta',
    description: 'Mano derecha en configuración B frente al hombro con sacudida lateral repetida.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.16, 1.41, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [-0.12, 0.97, 0.2],
          palmDir: [0.1, -0.18, 0.98],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 3 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.32,
        right: {
          pos: [-0.22, 1.41, 0.30],
          elbow: [-0.36, 1.18, 0.08],
          fingerDir: [0.14, 0.97, 0.2],
          palmDir: [0.1, -0.18, 0.98],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 4 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.66,
        right: {
          pos: [-0.15, 1.41, 0.30],
          elbow: [-0.34, 1.18, 0.08],
          fingerDir: [-0.14, 0.97, 0.2],
          palmDir: [0.1, -0.18, 0.98],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 3 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.21, 1.41, 0.30],
          elbow: [-0.36, 1.18, 0.08],
          fingerDir: [0.1, 0.98, 0.2],
          palmDir: [0.1, -0.18, 0.98],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  CASA: {
    id: 'CASA',
    label: 'Casa',
    category: 'Necesidades',
    twoHands: true,
    expression: 'warm',
    expressionLabel: 'Lugar / hogar',
    description: 'LSM auténtica: ambas manos planas forman el tejado inclinado de una casa frente al pecho.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.09, 1.43, 0.28],
          elbow: [-0.33, 1.19, 0.08],
          fingerDir: [0.62, 0.76, 0.18],
          palmDir: [0.74, -0.64, 0.18],
          handshape: 'flatB'
        },
        left: {
          pos: [0.09, 1.43, 0.28],
          elbow: [0.33, 1.19, 0.08],
          fingerDir: [-0.62, 0.76, 0.18],
          palmDir: [-0.74, -0.64, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_kk'
      },
      {
        t: 0.65,
        right: {
          pos: [-0.15, 1.35, 0.28],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [0.22, 0.95, 0.20],
          palmDir: [0.95, -0.22, 0.18],
          handshape: 'flatB'
        },
        left: {
          pos: [0.15, 1.35, 0.28],
          elbow: [0.34, 1.16, 0.08],
          fingerDir: [-0.22, 0.95, 0.20],
          palmDir: [-0.95, -0.22, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.14, 1.36, 0.28],
          elbow: [-0.34, 1.16, 0.08],
          fingerDir: [0.25, 0.94, 0.20],
          palmDir: [0.94, -0.25, 0.18],
          handshape: 'flatB'
        },
        left: {
          pos: [0.14, 1.36, 0.28],
          elbow: [0.34, 1.16, 0.08],
          fingerDir: [-0.25, 0.94, 0.20],
          palmDir: [-0.94, -0.25, 0.18],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  DOCTOR: {
    id: 'DOCTOR',
    label: 'Doctor / Médico',
    category: 'Necesidades',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Salud',
    description: 'LSM auténtica: dedos derechos tocando dos veces el pulso en la muñeca izquierda.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.03, 1.36, 0.25],
          elbow: [-0.31, 1.17, 0.08],
          fingerDir: [0.64, -0.36, 0.68],
          palmDir: [0.15, -0.88, -0.45],
          handshape: 'letterU'
        },
        left: {
          pos: [0.12, 1.24, 0.27],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [0.04, 0.05, 0.99],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'relaxed'
        },
        head: { pitch: 4, yaw: -2, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_DD'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.01, 1.32, 0.25],
          elbow: [-0.30, 1.16, 0.08],
          fingerDir: [0.66, -0.42, 0.62],
          palmDir: [0.15, -0.85, -0.50],
          handshape: 'letterU'
        },
        left: {
          pos: [0.12, 1.24, 0.27],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [0.04, 0.05, 0.99],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'relaxed'
        },
        head: { pitch: 6, yaw: -3, roll: 3 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.03, 1.36, 0.25],
          elbow: [-0.31, 1.17, 0.08],
          fingerDir: [0.64, -0.36, 0.68],
          palmDir: [0.15, -0.88, -0.45],
          handshape: 'letterU'
        },
        left: {
          pos: [0.12, 1.24, 0.27],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [0.04, 0.05, 0.99],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'relaxed'
        },
        head: { pitch: 4, yaw: -2, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_kk'
      },
      {
        t: 1,
        right: {
          pos: [-0.01, 1.32, 0.25],
          elbow: [-0.30, 1.16, 0.08],
          fingerDir: [0.66, -0.42, 0.62],
          palmDir: [0.15, -0.85, -0.50],
          handshape: 'letterU'
        },
        left: {
          pos: [0.12, 1.24, 0.27],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [0.04, 0.05, 0.99],
          palmDir: [0.08, 0.99, -0.10],
          handshape: 'relaxed'
        },
        head: { pitch: 5, yaw: -2, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  DOLOR: {
    id: 'DOLOR',
    label: 'Dolor',
    category: 'Necesidades',
    twoHands: false,
    expression: 'sorry',
    expressionLabel: 'Molestia / dolor',
    description: 'Mano derecha en garra tensa sacudiéndose ligeramente frente al pecho con gesto de dolor.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.14, 1.39, 0.28],
          elbow: [-0.33, 1.18, 0.08],
          fingerDir: [0.22, 0.85, 0.48],
          palmDir: [0.75, -0.35, -0.55],
          handshape: 'clawDolor'
        },
        head: { pitch: 6, yaw: -4, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.11, 1.37, 0.27],
          elbow: [-0.32, 1.17, 0.08],
          fingerDir: [0.28, 0.82, 0.50],
          palmDir: [0.78, -0.32, -0.53],
          handshape: 'clawDolor'
        },
        head: { pitch: 8, yaw: 4, roll: 8 },
        spine: { pitch: 4, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.15, 1.39, 0.28],
          elbow: [-0.33, 1.18, 0.08],
          fingerDir: [0.22, 0.85, 0.48],
          palmDir: [0.75, -0.35, -0.55],
          handshape: 'clawDolor'
        },
        head: { pitch: 7, yaw: -3, roll: 6 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.12, 1.38, 0.27],
          elbow: [-0.32, 1.17, 0.08],
          fingerDir: [0.25, 0.84, 0.48],
          palmDir: [0.76, -0.34, -0.54],
          handshape: 'clawDolor'
        },
        head: { pitch: 5, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  ESCUELA: {
    id: 'ESCUELA',
    label: 'Escuela',
    category: 'Necesidades',
    twoHands: true,
    expression: 'warm',
    expressionLabel: 'Educación',
    description: 'Ambas manos aplaudiendo suavemente dos veces en diagonal frente al pecho.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.11, 1.40, 0.29],
          elbow: [-0.33, 1.18, 0.09],
          fingerDir: [0.38, 0.68, 0.62],
          palmDir: [0.65, -0.60, 0.46],
          handshape: 'flatB'
        },
        left: {
          pos: [0.09, 1.28, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.38, 0.46, 0.80],
          palmDir: [-0.45, 0.75, -0.48],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.06, 1.36, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.38, 0.58, 0.72],
          palmDir: [0.60, -0.66, 0.44],
          handshape: 'flatB'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.30, 1.15, 0.08],
          fingerDir: [-0.38, 0.46, 0.80],
          palmDir: [-0.45, 0.75, -0.48],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.11, 1.40, 0.29],
          elbow: [-0.33, 1.18, 0.09],
          fingerDir: [0.38, 0.68, 0.62],
          palmDir: [0.65, -0.60, 0.46],
          handshape: 'flatB'
        },
        left: {
          pos: [0.09, 1.28, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.38, 0.46, 0.80],
          palmDir: [-0.45, 0.75, -0.48],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 1,
        right: {
          pos: [-0.06, 1.36, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.38, 0.58, 0.72],
          palmDir: [0.60, -0.66, 0.44],
          handshape: 'flatB'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.30, 1.15, 0.08],
          fingerDir: [-0.38, 0.46, 0.80],
          palmDir: [-0.45, 0.75, -0.48],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  TRABAJO: {
    id: 'TRABAJO',
    label: 'Trabajo',
    category: 'Necesidades',
    twoHands: true,
    expression: 'neutral',
    expressionLabel: 'Actividad',
    description: 'Ambos puños cerrados en S realizando movimiento alternado firme frente al pecho.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.08, 1.38, 0.28],
          elbow: [-0.32, 1.18, 0.08],
          fingerDir: [0.35, 0.15, 0.92],
          palmDir: [0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.35, 0.15, 0.92],
          palmDir: [-0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_DD'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.05, 1.33, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.35, 0.10, 0.93],
          palmDir: [0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.35, 0.15, 0.92],
          palmDir: [-0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        head: { pitch: 4, yaw: 0, roll: 0 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.7,
        right: {
          pos: [-0.08, 1.38, 0.28],
          elbow: [-0.32, 1.18, 0.08],
          fingerDir: [0.35, 0.15, 0.92],
          palmDir: [0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.35, 0.15, 0.92],
          palmDir: [-0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 1,
        right: {
          pos: [-0.05, 1.33, 0.29],
          elbow: [-0.31, 1.16, 0.09],
          fingerDir: [0.35, 0.10, 0.93],
          palmDir: [0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        left: {
          pos: [0.08, 1.29, 0.28],
          elbow: [0.31, 1.14, 0.08],
          fingerDir: [-0.35, 0.15, 0.92],
          palmDir: [-0.15, -0.96, 0.12],
          handshape: 'fistS'
        },
        head: { pitch: 3, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  }
};

export const LSM_SIGN_LIST = Object.values(LSM_SIGNS);

export const QUICK_PHRASES = [
  'Hola, ¿cómo estás?',
  '¿Dónde está el baño?',
  'Perdón, no entiendo, más despacio por favor',
  'Mucho gusto, yo me llamo Ángel',
  'Buenas tardes, necesito un médico',
  'Bien, muchas gracias, adiós'
];

// Frases compuestas de 2 palabras evaluadas antes de dividir tokens individuales
const MULTIWORD_MAP = [
  { pattern: /\bbuenos\s+dias\b/g, token: '__SIGN_BUENOS_DIAS__2' },
  { pattern: /\bbuen\s+dia\b/g, token: '__SIGN_BUENOS_DIAS__2' },
  { pattern: /\bbuenas\s+tardes\b/g, token: '__SIGN_BUENAS_TARDES__2' },
  { pattern: /\bbuena\s+tarde\b/g, token: '__SIGN_BUENAS_TARDES__2' },
  { pattern: /\bbuenas\s+noches\b/g, token: '__SIGN_BUENAS_NOCHES__2' },
  { pattern: /\bbuena\s+noche\b/g, token: '__SIGN_BUENAS_NOCHES__2' },
  { pattern: /\bmucho\s+gusto\b/g, token: '__SIGN_MUCHO_GUSTO__2' },
  { pattern: /\bcomo\s+estas\b/g, token: '__SIGN_COMO_ESTAS__2' },
  { pattern: /\bque\s+tal\b/g, token: '__SIGN_COMO_ESTAS__2' },
  { pattern: /\bno\s+entiendo\b/g, token: '__SIGN_NO_ENTIENDO__2' },
  { pattern: /\bno\s+comprendo\b/g, token: '__SIGN_NO_ENTIENDO__2' },
  { pattern: /\bmas\s+despacio\b/g, token: '__SIGN_DESPACIO__2' },
  { pattern: /\bun\s+momento\b/g, token: '__SIGN_ESPERAR__2' },
  { pattern: /\botra\s+vez\b/g, token: '__SIGN_REPETIR__2' },
  { pattern: /\bde\s+nuevo\b/g, token: '__SIGN_REPETIR__2' },
  { pattern: /\bpor\s+favor\b/g, token: '__SIGN_POR_FAVOR__2' },
  { pattern: /\bmuchas\s+gracias\b/g, token: '__SIGN_GRACIAS__2' },
  { pattern: /\bmil\s+gracias\b/g, token: '__SIGN_GRACIAS__2' },
  { pattern: /\blo\s+siento\b/g, token: '__SIGN_PERDON__2' },
  { pattern: /\bhasta\s+luego\b/g, token: '__SIGN_ADIOS__2' },
  { pattern: /\bnos\s+vemos\b/g, token: '__SIGN_ADIOS__2' },
  { pattern: /\bme\s+duele\b/g, token: '__SIGN_DOLOR__2' }
];

// Sinónimos y flexiones verbales cotidianas -> ID de seña LSM
const WORD_SYNONYMS = {
  hola: 'HOLA',
  saludos: 'HOLA',
  gusto: 'MUCHO_GUSTO',
  encantado: 'MUCHO_GUSTO',
  encantada: 'MUCHO_GUSTO',
  gracias: 'GRACIAS',
  agradezco: 'GRACIAS',
  ayuda: 'AYUDA',
  ayudame: 'AYUDA',
  ayudar: 'AYUDA',
  auxilio: 'AYUDA',
  si: 'SI',
  claro: 'SI',
  vale: 'SI',
  no: 'NO',
  nunca: 'NO',
  tampoco: 'NO',
  perdon: 'PERDON',
  perdoname: 'PERDON',
  disculpa: 'PERDON',
  disculpe: 'PERDON',
  adios: 'ADIOS',
  chao: 'ADIOS',
  bye: 'ADIOS',
  bien: 'BIEN',
  bueno: 'BIEN',
  genial: 'BIEN',
  excelente: 'BIEN',
  perfecto: 'BIEN',
  mal: 'MAL',
  malo: 'MAL',
  horrible: 'MAL',
  entender: 'ENTENDER',
  entiendo: 'ENTENDER',
  entiendes: 'ENTENDER',
  entendi: 'ENTENDER',
  comprendo: 'ENTENDER',
  despacio: 'DESPACIO',
  lento: 'DESPACIO',
  repetir: 'REPETIR',
  repite: 'REPETIR',
  repita: 'REPETIR',
  esperar: 'ESPERAR',
  espera: 'ESPERAR',
  espere: 'ESPERAR',
  esperame: 'ESPERAR',
  momento: 'ESPERAR',
  como: 'COMO',
  donde: 'DONDE',
  adonde: 'DONDE',
  que: 'QUE',
  cual: 'QUE',
  cuales: 'QUE',
  quien: 'QUIEN',
  quienes: 'QUIEN',
  cuando: 'CUANDO',
  cuanto: 'CUANTO',
  cuantos: 'CUANTO',
  cuanta: 'CUANTO',
  precio: 'CUANTO',
  cuesta: 'CUANTO',
  yo: 'YO',
  soy: 'YO',
  tu: 'TU',
  usted: 'TU',
  contigo: 'TU',
  nombre: 'NOMBRE',
  llamo: 'NOMBRE',
  llamas: 'NOMBRE',
  llama: 'NOMBRE',
  amigo: 'AMIGO',
  amiga: 'AMIGO',
  amigos: 'AMIGO',
  familia: 'FAMILIA',
  agua: 'AGUA',
  sed: 'AGUA',
  comer: 'COMER',
  comida: 'COMER',
  hambre: 'COMER',
  alimento: 'COMER',
  bano: 'BANO',
  baño: 'BANO',
  sanitario: 'BANO',
  wc: 'BANO',
  casa: 'CASA',
  hogar: 'CASA',
  doctor: 'DOCTOR',
  doctora: 'DOCTOR',
  medico: 'DOCTOR',
  medica: 'DOCTOR',
  hospital: 'DOCTOR',
  dolor: 'DOLOR',
  duele: 'DOLOR',
  enfermo: 'DOLOR',
  enferma: 'DOLOR',
  escuela: 'ESCUELA',
  colegio: 'ESCUELA',
  clase: 'ESCUELA',
  trabajo: 'TRABAJO',
  trabajar: 'TRABAJO',
  empleo: 'TRABAJO',
  necesitar: 'NECESITAR',
  necesito: 'NECESITAR',
  necesitas: 'NECESITAR',
  necesita: 'NECESITAR',
  necesitamos: 'NECESITAR',
  requiero: 'NECESITAR'
};

// Conectores y artículos del español que la gramática LSM omite naturalmente
const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'de', 'del', 'al', 'a', 'en', 'es', 'esta', 'estan',
  'son', 'muy', 'mas', 'y', 'o', 'pero', 'con', 'para', 'por', 'mi', 'me', 'te', 'se'
]);

const QUESTION_WORDS = new Set([
  'donde', 'como', 'que', 'quien', 'cuando', 'cual', 'cuales', 'cuanto', 'cuantos', 'cuesta'
]);

// Signos interrogativos que en gramática LSM suelen colocarse al final de la oración (ej. "¿Dónde está el baño?" -> BAÑO ¿DÓNDE?)
const INTERROGATIVE_SIGN_IDS = new Set(['DONDE', 'QUE', 'QUIEN', 'CUANDO', 'CUANTO', 'COMO']);

function stripAccentsKeepN(str) {
  let out = '';
  for (const ch of str.toLowerCase()) {
    if (ch === 'ñ') {
      out += 'ñ';
    } else {
      out += ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
  }
  return out;
}

function normalizeForLookup(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Convierte una frase en español a Glosa LSM estructurada, explicando qué palabras
 * se adaptaron a su concepto raíz, qué conectores se omiten en LSM y reordenando
 * preguntas simples (ej. "¿Dónde está el baño?" -> BAÑO ¿DÓNDE?).
 */
export function translateSpanishToLsmQueue(rawText) {
  const input = String(rawText || '').trim();
  if (!input) {
    return {
      items: [],
      wordBlocks: [],
      summaryTokens: [],
      omittedWords: [],
      reorderedQuestion: false,
      isQuestion: false,
      hasNegation: false
    };
  }

  const hasQuestionMark = /[¿?]/.test(input);
  const cleanedRaw = input
    .replace(/[.,;:¡!¿?"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const originalWords = cleanedRaw.split(/\s+/).filter(Boolean);
  let working = normalizeForLookup(cleanedRaw);
  for (const rule of MULTIWORD_MAP) {
    working = working.replace(rule.pattern, rule.token);
  }

  const tokens = working.split(/\s+/).filter(Boolean);
  const isQuestion = hasQuestionMark || tokens.some(t => QUESTION_WORDS.has(t) || t === '__SIGN_COMO_ESTAS__2');
  const hasNegation = tokens.some(
    t => t === 'no' || t === 'nunca' || t === 'tampoco' || t === '__SIGN_NO_ENTIENDO__2'
  );

  const rawBlocks = [];
  const omittedWords = [];
  let origCursor = 0;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const nextToken = tokens[i + 1] || '';

    const multiMatch = token.match(/^__SIGN_([A-Z_]+)__(\d+)$/);
    if (multiMatch) {
      const signId = multiMatch[1];
      const consumed = Number(multiMatch[2]) || 2;
      const sign = LSM_SIGNS[signId];
      const sourceText = originalWords.slice(origCursor, origCursor + consumed).join(' ') || sign?.label || token;
      origCursor += consumed;
      if (sign) {
        const prev = rawBlocks[rawBlocks.length - 1];
        if (prev?.kind === 'sign' && prev.sign.id === sign.id) {
          prev.sourceWord = `${prev.sourceWord} ${sourceText}`;
        } else {
          rawBlocks.push({
            kind: 'sign',
            sign,
            sourceWord: sourceText
          });
        }
      }
      continue;
    }

    const originalWord = originalWords[origCursor] || token;
    origCursor++;

    // "que" sin signo de pregunta y en medio de frase funciona como conector ("que necesito") -> omitir en LSM
    if (token === 'que' && !hasQuestionMark && origCursor > 1 && tokens.length > 2) {
      omittedWords.push(originalWord);
      continue;
    }

    // Pronombres reflexivos con carga de sujeto en presentaciones ("me llamo" -> YO NOMBRE, "te llamas" -> TÚ NOMBRE)
    let contextualSignId = WORD_SYNONYMS[token];
    if (!contextualSignId && token === 'me' && nextToken === 'llamo') {
      const prev = rawBlocks[rawBlocks.length - 1];
      if (!prev || prev.kind !== 'sign' || prev.sign.id !== 'YO') {
        contextualSignId = 'YO';
      }
    } else if (!contextualSignId && (token === 'te' || token === 'tu') && (nextToken === 'llamas' || nextToken === 'nombre')) {
      contextualSignId = 'TU';
    }

    if (contextualSignId && LSM_SIGNS[contextualSignId]) {
      const sign = LSM_SIGNS[contextualSignId];
      const prev = rawBlocks[rawBlocks.length - 1];
      if (prev?.kind === 'sign' && prev.sign.id === sign.id) {
        prev.sourceWord = `${prev.sourceWord} ${originalWord}`;
        continue;
      }
      rawBlocks.push({
        kind: 'sign',
        sign,
        sourceWord: originalWord
      });
      continue;
    }

    if (STOP_WORDS.has(token) && tokens.length > 1) {
      omittedWords.push(originalWord);
      continue;
    }

    // Respaldo dactilológico 3D para nombres propios o palabras fuera del diccionario
    const preserved = stripAccentsKeepN(originalWord).toUpperCase();
    const letters = [...preserved].filter(ch => Boolean(LETTERS_BY_CODE[ch]));
    if (!letters.length) continue;

    rawBlocks.push({
      kind: 'spell',
      sourceWord: originalWord,
      letters
    });
  }

  // En gramática LSM auténtica, si una pregunta inicia con ¿Dónde/Qué/Quién/Cuándo/Cuánto? + sustantivo,
  // el interrogativo pasa al final de la oración (ej. "¿Dónde está el baño?" -> BAÑO ¿DÓNDE?).
  let reorderedQuestion = false;
  if (
    isQuestion &&
    rawBlocks.length >= 2 &&
    rawBlocks[0].kind === 'sign' &&
    INTERROGATIVE_SIGN_IDS.has(rawBlocks[0].sign.id)
  ) {
    const firstInterrogative = rawBlocks.shift();
    rawBlocks.push(firstInterrogative);
    reorderedQuestion = true;
  }

  const items = [];
  const wordBlocks = [];
  const summaryTokens = [];

  rawBlocks.forEach((block, blockIdx) => {
    if (block.kind === 'sign') {
      const sign = block.sign;
      const startItemIndex = items.length;
      const effectiveExpression = isQuestion && sign.expression === 'neutral' ? 'question' : sign.expression;
      const effectiveExpLabel =
        isQuestion && sign.expression === 'neutral' ? 'Pregunta' : sign.expressionLabel;

      const sourceNorm = normalizeForLookup(block.sourceWord).trim();
      const labelNorm = normalizeForLookup(sign.label.replace(/[¿?/]/g, ' ')).replace(/\s+/g, ' ').trim();
      const labelWords = labelNorm.split(' ').filter(Boolean);
      const showSourceHint = sourceNorm !== labelNorm && !labelWords.includes(sourceNorm);

      items.push({
        id: `${sign.id}-${items.length}`,
        blockIndex: blockIdx,
        type: 'sign',
        signId: sign.id,
        label: sign.label,
        sourceWord: block.sourceWord,
        showSourceHint,
        category: sign.category,
        description: sign.description,
        twoHands: sign.twoHands,
        expression: effectiveExpression,
        expressionLabel: effectiveExpLabel,
        durationMs: sign.durationMs
      });

      wordBlocks.push({
        id: `block-${blockIdx}-${sign.id}`,
        type: 'sign',
        label: sign.label,
        sourceWord: block.sourceWord,
        showSourceHint,
        startItemIndex,
        endItemIndex: startItemIndex
      });

      summaryTokens.push({
        type: 'sign',
        label: sign.label,
        sourceWord: block.sourceWord,
        showSourceHint,
        signId: sign.id
      });
    } else {
      const startItemIndex = items.length;
      const upperWord = block.sourceWord.toUpperCase();

      block.letters.forEach((ch, idx) => {
        const letterData = LETTERS_BY_CODE[ch];
        items.push({
          id: `SPELL-${upperWord}-${idx}-${items.length}`,
          blockIndex: blockIdx,
          type: 'letter',
          letter: ch,
          letterData,
          parentWord: upperWord,
          sourceWord: block.sourceWord,
          letterIndex: idx,
          letterTotal: block.letters.length,
          label: `${upperWord} (${ch})`,
          category: 'Deletreo 3D',
          description: letterData.summary,
          twoHands: false,
          expression: isQuestion ? 'question' : hasNegation ? 'negative' : 'neutral',
          expressionLabel: isQuestion ? 'Pregunta' : hasNegation ? 'Negativa' : 'Deletreo claro',
          durationMs: letterData.type === 'dynamic' ? 1100 : 850
        });
      });

      wordBlocks.push({
        id: `block-${blockIdx}-${upperWord}`,
        type: 'spell',
        label: block.letters.join('·'),
        word: upperWord,
        letters: block.letters,
        sourceWord: block.sourceWord,
        startItemIndex,
        endItemIndex: items.length - 1
      });

      summaryTokens.push({
        type: 'spell',
        label: block.letters.join('-'),
        word: upperWord,
        sourceWord: block.sourceWord
      });
    }
  });

  return {
    items,
    wordBlocks,
    summaryTokens,
    omittedWords,
    reorderedQuestion,
    isQuestion,
    hasNegation
  };
}

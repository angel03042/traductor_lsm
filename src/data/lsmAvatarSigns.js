import alphabetData from './abecedario-lsm.json';

const LETTERS_BY_CODE = Object.fromEntries(
  (alphabetData.letters || []).map(item => [item.letter, item])
);

/**
 * Configuraciones anatómicas de mano para el esqueleto Ready Player Me / Mixamo.
 * En ambos lados (Right y Left), +rx flexiona los dedos hacia la palma (+Y -> +Z).
 * thumb: [flex1, abductZ1, flex2, flex3] en grados.
 * index/middle/ring/pinky: [proximal, intermediate, distal, spread] en grados.
 */
export const HANDSHAPES = {
  relaxed: {
    thumb: [14, -10, 12, 8],
    index: [16, 18, 12, 0],
    middle: [20, 22, 14, 0],
    ring: [24, 26, 16, 0],
    pinky: [28, 28, 18, 0]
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
    index: [8, 8, 6, 0],
    middle: [32, 24, 14, 0],
    ring: [8, 8, 6, 0],
    pinky: [8, 8, 6, 0]
  },
  fistA: {
    thumb: [10, -24, 6, 4],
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
  letterH: {
    thumb: [40, 22, 28, 16],
    index: [4, 4, 2, 0],
    middle: [4, 4, 2, 0],
    ring: [82, 92, 70, 0],
    pinky: [82, 92, 70, 0]
  },
  letterD: {
    thumb: [38, 18, 28, 20],
    index: [2, 2, 2, 0],
    middle: [64, 70, 52, 0],
    ring: [72, 78, 56, 0],
    pinky: [76, 82, 60, 0]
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
    index: [34, 68, 64, 0],
    middle: [84, 94, 70, 0],
    ring: [84, 94, 70, 0],
    pinky: [82, 92, 68, 0]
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

  // Mapeo calibrado desde el rig WebXR de la mano individual al pulgar Mixamo del avatar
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

  // Posición cómoda de deletreo frente al hombro derecho del avatar (sin rozar torso/hombro)
  let x = -0.19 + horizontalShift;
  let y = 1.40;
  let z = 0.30;

  // Base: dedos arriba (+Y) y palma hacia el espectador (+Z)
  let fingerDir = [0, 1, 0];
  let palmDir = [0, 0, 1];

  const wy = wrist[1] || 0;
  const wx = wrist[0] || 0;
  const wz = wrist[2] || 0;

  // Ajustar orientación de palma según la rotación de muñeca de cada letra en LSM
  if (Math.abs(wy) >= 70 && Math.abs(wy) <= 120) {
    // Letras de perfil (G, H, C, L perfil, etc.)
    palmDir = wy > 0 ? [0.95, 0, 0.3] : [-0.95, 0, 0.3];
  } else if (Math.abs(wy) > 120) {
    // Palma hacia el cuerpo
    palmDir = [0, 0, -1];
  }

  if (wx >= 45) {
    // Letras inclinadas hacia adelante o abajo (P, Q)
    fingerDir = [0, -0.35, 0.94];
    palmDir = [0, -0.94, -0.35];
  } else if (wx <= -40) {
    fingerDir = [0, 0.75, -0.66];
  }

  if (Math.abs(wz) >= 40) {
    // Letras horizontales (G, H, Ñ)
    fingerDir = [wz > 0 ? 0.96 : -0.96, 0.22, 0.16];
    palmDir = [0, -0.25, 0.97];
  }

  // Movimiento dinámico para letras con trayectoria en LSM (J, K, Ñ, Q, X, Z)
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
    elbow: [-0.36, 1.15, 0.08],
    fingerDir,
    palmDir
  };
}

// Postura de reposo natural de los brazos (frente a la cintura, libre de colisión con torso)
export const REST_RIGHT_ARM = {
  pos: [-0.23, 1.13, 0.19],
  elbow: [-0.36, 1.19, 0.02],
  fingerDir: [0.16, -0.92, 0.36],
  palmDir: [0.92, 0.22, 0.32],
  handshape: 'relaxed'
};

export const REST_LEFT_ARM = {
  pos: [0.23, 1.13, 0.19],
  elbow: [0.36, 1.19, 0.02],
  fingerDir: [-0.16, -0.92, 0.36],
  palmDir: [-0.92, 0.22, 0.32],
  handshape: 'relaxed'
};

/**
 * Diccionario inicial de 16 señas cotidianas en Lengua de Señas Mexicana (LSM).
 * Calibrado contra la superficie real de avatar-lsm.glb (pecho maxZ=0.157, cabeza/cabello maxZ=0.152)
 * contemplando el largo real de palma y dedos (~16 cm) para evitar auto-colisiones.
 */
export const LSM_SIGNS = {
  HOLA: {
    id: 'HOLA',
    label: 'Hola',
    category: 'Saludos',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Saludo cordial',
    description: 'Mano derecha en configuración H cerca de la sien derecha saliendo hacia adelante en saludo.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.18, 1.56, 0.21],
          elbow: [-0.38, 1.30, 0.08],
          fingerDir: [0.12, 0.96, 0.24],
          palmDir: [0.28, -0.08, 0.96],
          handshape: 'letterH'
        },
        head: { pitch: -3, yaw: -4, roll: 5 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.48,
        right: {
          pos: [-0.27, 1.55, 0.30],
          elbow: [-0.40, 1.28, 0.10],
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
          elbow: [-0.39, 1.27, 0.09],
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
    description: 'Mano derecha en B desde el pecho saliendo hacia arriba en configuración D.',
    durationMs: 1650,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.35, 0.23],
          elbow: [-0.35, 1.18, 0.08],
          fingerDir: [0.18, 0.94, 0.28],
          palmDir: [0.05, 0.24, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 2 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.45,
        right: {
          pos: [-0.11, 1.39, 0.32],
          elbow: [-0.36, 1.19, 0.10],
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
          pos: [-0.21, 1.52, 0.29],
          elbow: [-0.39, 1.25, 0.09],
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

  COMO_ESTAS: {
    id: 'COMO_ESTAS',
    label: '¿Cómo estás?',
    category: 'Preguntas',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Pregunta (cejas arriba)',
    description: 'Ambas manos giran suavemente al frente abriendo las palmas con expresión interrogativa.',
    durationMs: 1500,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.14, 1.34, 0.27],
          elbow: [-0.35, 1.16, 0.08],
          fingerDir: [0.28, 0.32, 0.90],
          palmDir: [0.65, -0.5, -0.55],
          handshape: 'open'
        },
        left: {
          pos: [0.14, 1.34, 0.27],
          elbow: [0.35, 1.16, 0.08],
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
          elbow: [-0.38, 1.16, 0.08],
          fingerDir: [-0.2, 0.2, 0.96],
          palmDir: [0.1, 0.96, -0.25],
          handshape: 'open'
        },
        left: {
          pos: [0.22, 1.36, 0.31],
          elbow: [0.38, 1.16, 0.08],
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
          elbow: [-0.37, 1.16, 0.08],
          fingerDir: [-0.18, 0.18, 0.96],
          palmDir: [0.1, 0.96, -0.25],
          handshape: 'open'
        },
        left: {
          pos: [0.21, 1.35, 0.30],
          elbow: [0.37, 1.16, 0.08],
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

  GRACIAS: {
    id: 'GRACIAS',
    label: 'Gracias',
    category: 'Cortesía',
    twoHands: true,
    expression: 'happy',
    expressionLabel: 'Agradecimiento',
    description: 'Dedo medio de la mano derecha toca suavemente sobre la palma izquierda abierta y sube hacia el frente.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.04, 1.37, 0.28],
          elbow: [-0.34, 1.19, 0.10],
          fingerDir: [0.42, -0.26, 0.87],
          palmDir: [0.25, -0.88, -0.4],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.34, 1.14, 0.09],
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
          elbow: [-0.37, 1.24, 0.10],
          fingerDir: [0.14, 0.32, 0.94],
          palmDir: [0.15, -0.88, 0.42],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.34, 1.14, 0.09],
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
          elbow: [-0.37, 1.23, 0.10],
          fingerDir: [0.14, 0.26, 0.95],
          palmDir: [0.15, -0.88, 0.42],
          handshape: 'cuppedGracias'
        },
        left: {
          pos: [0.09, 1.26, 0.28],
          elbow: [0.34, 1.14, 0.09],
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
    category: 'Cortesía',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Amable',
    description: 'Palma derecha abierta frente al pecho realizando círculos suaves.',
    durationMs: 1550,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.03, 1.37, 0.225],
          elbow: [-0.35, 1.18, 0.09],
          fingerDir: [0.58, 0.78, 0.22],
          palmDir: [0.08, 0.2, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.25,
        right: {
          pos: [-0.08, 1.33, 0.235],
          elbow: [-0.36, 1.16, 0.09],
          fingerDir: [0.62, 0.75, 0.22],
          palmDir: [0.1, 0.2, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 5 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_FF'
      },
      {
        t: 0.5,
        right: {
          pos: [-0.01, 1.30, 0.235],
          elbow: [-0.34, 1.15, 0.10],
          fingerDir: [0.66, 0.71, 0.24],
          palmDir: [0.05, 0.22, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 4, yaw: 0, roll: 3 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.75,
        right: {
          pos: [0.01, 1.37, 0.23],
          elbow: [-0.34, 1.19, 0.10],
          fingerDir: [0.56, 0.79, 0.24],
          palmDir: [0.05, 0.22, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 3, yaw: 0, roll: 4 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_RR'
      },
      {
        t: 1,
        right: {
          pos: [-0.03, 1.35, 0.225],
          elbow: [-0.35, 1.18, 0.09],
          fingerDir: [0.6, 0.77, 0.22],
          palmDir: [0.08, 0.2, -0.97],
          handshape: 'flatB'
        },
        head: { pitch: 2, yaw: 0, roll: 2 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  AYUDA: {
    id: 'AYUDA',
    label: 'Ayuda',
    category: 'Necesidades',
    twoHands: true,
    expression: 'question',
    expressionLabel: 'Atenta / solicitud',
    description: 'Puño derecho en A apoyado sobre la palma izquierda abierta; ambas manos suben juntas.',
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.03, 1.35, 0.28],
          elbow: [-0.34, 1.17, 0.10],
          fingerDir: [0.22, 0.12, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.25, 0.29],
          elbow: [0.34, 1.12, 0.10],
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
          elbow: [-0.36, 1.24, 0.11],
          fingerDir: [0.20, 0.15, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.38, 0.31],
          elbow: [0.36, 1.20, 0.11],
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
          elbow: [-0.36, 1.23, 0.10],
          fingerDir: [0.20, 0.12, 0.97],
          palmDir: [0.95, 0.12, -0.25],
          handshape: 'fistA'
        },
        left: {
          pos: [0.07, 1.36, 0.30],
          elbow: [0.36, 1.19, 0.10],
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

  SI: {
    id: 'SI',
    label: 'Sí',
    category: 'Respuestas',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Afirmativa (asentimiento)',
    description: 'Puño cerrado en S balanceando la muñeca arriba y abajo junto con un asentimiento de cabeza.',
    durationMs: 1200,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.18, 1.42, 0.29],
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0, 0.94, 0.34],
          palmDir: [0.1, -0.34, 0.93],
          handshape: 'fistS'
        },
        head: { pitch: -4, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 0.3,
        right: {
          pos: [-0.18, 1.39, 0.30],
          elbow: [-0.37, 1.16, 0.08],
          fingerDir: [0, 0.45, 0.89],
          palmDir: [0.1, -0.89, 0.44],
          handshape: 'fistS'
        },
        head: { pitch: 12, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 0.6,
        right: {
          pos: [-0.18, 1.42, 0.29],
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0, 0.92, 0.38],
          palmDir: [0.1, -0.38, 0.92],
          handshape: 'fistS'
        },
        head: { pitch: -3, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_I'
      },
      {
        t: 0.88,
        right: {
          pos: [-0.18, 1.39, 0.30],
          elbow: [-0.37, 1.16, 0.08],
          fingerDir: [0, 0.48, 0.87],
          palmDir: [0.1, -0.87, 0.48],
          handshape: 'fistS'
        },
        head: { pitch: 11, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      },
      {
        t: 1,
        right: {
          pos: [-0.18, 1.41, 0.29],
          elbow: [-0.37, 1.17, 0.08],
          fingerDir: [0, 0.78, 0.62],
          palmDir: [0.1, -0.62, 0.78],
          handshape: 'fistS'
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
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.35, -0.62, 0.7],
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
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.35, -0.66, 0.66],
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
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.15, 0.72, 0.68],
          palmDir: [0.35, -0.62, 0.7],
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
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.35, -0.66, 0.66],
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
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.15, 0.68, 0.72],
          palmDir: [0.35, -0.66, 0.66],
          handshape: 'pinchNoClosed'
        },
        head: { pitch: 0, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  PERDON: {
    id: 'PERDON',
    label: 'Perdón',
    category: 'Cortesía',
    twoHands: false,
    expression: 'sorry',
    expressionLabel: 'Disculpa',
    description: 'Mano derecha en configuración Y frente a la barbilla con expresión apenada.',
    durationMs: 1400,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.07, 1.44, 0.24],
          elbow: [-0.35, 1.21, 0.10],
          fingerDir: [0.15, 0.86, 0.48],
          palmDir: [0.85, -0.22, -0.46],
          handshape: 'letterY'
        },
        head: { pitch: 6, yaw: 0, roll: 8 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_PP'
      },
      {
        t: 0.45,
        right: {
          pos: [-0.10, 1.43, 0.28],
          elbow: [-0.36, 1.20, 0.11],
          fingerDir: [0.10, 0.84, 0.52],
          palmDir: [0.80, -0.25, -0.52],
          handshape: 'letterY'
        },
        head: { pitch: 8, yaw: 0, roll: 10 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.8,
        right: {
          pos: [-0.07, 1.44, 0.24],
          elbow: [-0.35, 1.21, 0.10],
          fingerDir: [0.15, 0.86, 0.48],
          palmDir: [0.85, -0.22, -0.46],
          handshape: 'letterY'
        },
        head: { pitch: 6, yaw: 0, roll: 8 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 1,
        right: {
          pos: [-0.09, 1.43, 0.26],
          elbow: [-0.36, 1.20, 0.10],
          fingerDir: [0.12, 0.85, 0.50],
          palmDir: [0.82, -0.24, -0.50],
          handshape: 'letterY'
        },
        head: { pitch: 4, yaw: 0, roll: 6 },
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
    durationMs: 1450,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.26, 1.54, 0.27],
          elbow: [-0.39, 1.26, 0.08],
          fingerDir: [-0.28, 0.94, 0.18],
          palmDir: [0.08, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: -5 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.33,
        right: {
          pos: [-0.21, 1.55, 0.28],
          elbow: [-0.38, 1.27, 0.08],
          fingerDir: [0.24, 0.95, 0.18],
          palmDir: [0.05, -0.1, 0.99],
          handshape: 'open'
        },
        head: { pitch: 0, yaw: 0, roll: 5 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_O'
      },
      {
        t: 0.66,
        right: {
          pos: [-0.26, 1.54, 0.27],
          elbow: [-0.39, 1.26, 0.08],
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
          elbow: [-0.38, 1.26, 0.08],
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

  BIEN: {
    id: 'BIEN',
    label: 'Bien',
    category: 'Respuestas',
    twoHands: false,
    expression: 'happy',
    expressionLabel: 'Positiva',
    description: 'Mano derecha en B partiendo frente al pecho hacia adelante con gesto afirmativo.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.03, 1.36, 0.23],
          elbow: [-0.35, 1.18, 0.08],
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
          elbow: [-0.36, 1.19, 0.10],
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
          elbow: [-0.36, 1.19, 0.10],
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
          elbow: [-0.35, 1.21, 0.10],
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
          elbow: [-0.38, 1.16, 0.09],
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
          elbow: [-0.38, 1.16, 0.09],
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

  AGUA: {
    id: 'AGUA',
    label: 'Agua',
    category: 'Necesidades',
    twoHands: false,
    expression: 'neutral',
    expressionLabel: 'Neutra',
    description: 'Mano derecha en forma de C (vaso) acercándose a los labios e inclinándose suavemente.',
    durationMs: 1350,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.10, 1.44, 0.27],
          elbow: [-0.36, 1.21, 0.10],
          fingerDir: [0.30, 0.22, 0.93],
          palmDir: [0.92, 0.06, -0.38],
          handshape: 'letterC'
        },
        head: { pitch: 0, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_aa'
      },
      {
        t: 0.55,
        right: {
          pos: [-0.07, 1.48, 0.24],
          elbow: [-0.37, 1.27, 0.11],
          fingerDir: [0.38, 0.55, 0.74],
          palmDir: [0.85, -0.40, -0.33],
          handshape: 'letterC'
        },
        head: { pitch: -6, yaw: 0, roll: 0 },
        spine: { pitch: 0, yaw: 0 },
        viseme: 'viseme_U'
      },
      {
        t: 1,
        right: {
          pos: [-0.10, 1.45, 0.26],
          elbow: [-0.36, 1.22, 0.10],
          fingerDir: [0.30, 0.25, 0.92],
          palmDir: [0.92, 0.06, -0.38],
          handshape: 'letterC'
        },
        head: { pitch: 0, yaw: 0, roll: 0 },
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
    description: 'Mano derecha en configuración B frente al hombro con movimiento lateral corto repetido.',
    durationMs: 1300,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.16, 1.41, 0.30],
          elbow: [-0.37, 1.18, 0.08],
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
          elbow: [-0.39, 1.18, 0.08],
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
          elbow: [-0.37, 1.18, 0.08],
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
          elbow: [-0.39, 1.18, 0.08],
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

  NECESITAR: {
    id: 'NECESITAR',
    label: 'Necesitar',
    category: 'Necesidades',
    twoHands: false,
    expression: 'question',
    expressionLabel: 'Énfasis / solicitud',
    description: 'Índice derecho doblado en gancho (X) bajando dos veces con firmeza al frente.',
    durationMs: 1250,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.16, 1.42, 0.30],
          elbow: [-0.37, 1.19, 0.08],
          fingerDir: [0.05, 0.85, 0.52],
          palmDir: [0.3, -0.5, 0.81],
          handshape: 'letterX'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_nn'
      },
      {
        t: 0.35,
        right: {
          pos: [-0.16, 1.35, 0.31],
          elbow: [-0.37, 1.15, 0.09],
          fingerDir: [0.05, 0.35, 0.93],
          palmDir: [0.25, -0.9, 0.35],
          handshape: 'letterX'
        },
        head: { pitch: 6, yaw: 0, roll: 0 },
        spine: { pitch: 3, yaw: 0 },
        viseme: 'viseme_E'
      },
      {
        t: 0.68,
        right: {
          pos: [-0.16, 1.41, 0.30],
          elbow: [-0.37, 1.18, 0.08],
          fingerDir: [0.05, 0.82, 0.57],
          palmDir: [0.3, -0.55, 0.78],
          handshape: 'letterX'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_SS'
      },
      {
        t: 1,
        right: {
          pos: [-0.16, 1.35, 0.31],
          elbow: [-0.37, 1.15, 0.09],
          fingerDir: [0.05, 0.38, 0.92],
          palmDir: [0.25, -0.88, 0.38],
          handshape: 'letterX'
        },
        head: { pitch: 5, yaw: 0, roll: 0 },
        spine: { pitch: 2, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  },

  YO: {
    id: 'YO',
    label: 'Yo',
    category: 'Personas',
    twoHands: false,
    expression: 'warm',
    expressionLabel: 'Presentación',
    description: 'Dedo índice derecho señalando suavemente el centro del propio pecho sin atravesarlo.',
    durationMs: 1050,
    keyframes: [
      {
        t: 0,
        right: {
          pos: [-0.12, 1.36, 0.35],
          elbow: [-0.36, 1.18, 0.12],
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
          elbow: [-0.35, 1.18, 0.12],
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
          elbow: [-0.35, 1.18, 0.12],
          fingerDir: [0.38, 0.10, -0.92],
          palmDir: [0.12, -0.98, -0.10],
          handshape: 'pointIndex'
        },
        head: { pitch: 2, yaw: 0, roll: 0 },
        spine: { pitch: 1, yaw: 0 },
        viseme: 'viseme_sil'
      }
    ]
  }
};

export const LSM_SIGN_LIST = Object.values(LSM_SIGNS);

export const QUICK_PHRASES = [
  'Hola, ¿cómo estás?',
  'Buenos días, necesito ayuda por favor',
  '¿Dónde está el baño?',
  'Hola, yo soy Ángel',
  'Perdón, necesito agua',
  'Bien, muchas gracias, adiós'
];

// Frases compuestas prioritarias antes de dividir en palabras sueltas
const MULTIWORD_MAP = [
  { pattern: /\bbuenos\s+dias\b/g, token: '__SIGN_BUENOS_DIAS__' },
  { pattern: /\bbuen\s+dia\b/g, token: '__SIGN_BUENOS_DIAS__' },
  { pattern: /\bcomo\s+estas\b/g, token: '__SIGN_COMO_ESTAS__' },
  { pattern: /\bque\s+tal\b/g, token: '__SIGN_COMO_ESTAS__' },
  { pattern: /\bpor\s+favor\b/g, token: '__SIGN_POR_FAVOR__' },
  { pattern: /\bmuchas\s+gracias\b/g, token: '__SIGN_GRACIAS__' },
  { pattern: /\bmil\s+gracias\b/g, token: '__SIGN_GRACIAS__' },
  { pattern: /\blo\s+siento\b/g, token: '__SIGN_PERDON__' },
  { pattern: /\bhasta\s+luego\b/g, token: '__SIGN_ADIOS__' },
  { pattern: /\bnos\s+vemos\b/g, token: '__SIGN_ADIOS__' },
  { pattern: /\bme\s+llamo\b/g, token: '__SIGN_YO__' }
];

// Sinónimos y flexiones verbales cotidianas -> ID de seña LSM
const WORD_SYNONYMS = {
  hola: 'HOLA',
  saludos: 'HOLA',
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
  agua: 'AGUA',
  sed: 'AGUA',
  bano: 'BANO',
  baño: 'BANO',
  sanitario: 'BANO',
  wc: 'BANO',
  necesitar: 'NECESITAR',
  necesito: 'NECESITAR',
  necesitas: 'NECESITAR',
  necesita: 'NECESITAR',
  necesitamos: 'NECESITAR',
  requiero: 'NECESITAR',
  yo: 'YO',
  soy: 'YO'
};

// Palabras funcionales del español que suelen omitirse al pasar a glosa LSM básica
const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'de', 'del', 'al', 'a', 'en', 'que', 'es', 'esta', 'estas', 'estan',
  'son', 'muy', 'y', 'o', 'pero', 'con', 'para', 'por', 'mi', 'me', 'te', 'se'
]);

const QUESTION_WORDS = new Set(['donde', 'como', 'que', 'quien', 'cuando', 'cual', 'cuanto']);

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
 * Convierte una palabra o frase en español en una cola reproducible
 * combinando señas LSM completas + deletreo automático 3D letra por letra.
 */
export function translateSpanishToLsmQueue(rawText) {
  const input = String(rawText || '').trim();
  if (!input) {
    return { items: [], summaryTokens: [], isQuestion: false, hasNegation: false };
  }

  const hasQuestionMark = /[¿?]/.test(input);
  const cleanedRaw = input
    .replace(/[.,;:¡!¿?"'()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Detectar frases compuestas antes de dividir
  let working = normalizeForLookup(cleanedRaw);
  for (const rule of MULTIWORD_MAP) {
    working = working.replace(rule.pattern, rule.token);
  }

  // Conservar también la Ñ para palabras que se vayan a deletrear
  const originalWordsMap = cleanedRaw.split(/\s+/);
  const tokens = working.split(/\s+/).filter(Boolean);

  const isQuestion = hasQuestionMark || tokens.some(t => QUESTION_WORDS.has(t));
  const hasNegation = tokens.some(t => t === 'no' || t === 'nunca' || t === 'tampoco');

  const items = [];
  const summaryTokens = [];
  let origCursor = 0;

  for (const token of tokens) {
    if (token.startsWith('__SIGN_') && token.endsWith('__')) {
      const signId = token.slice(7, -2);
      const sign = LSM_SIGNS[signId];
      if (sign) {
        items.push({
          id: `${sign.id}-${items.length}`,
          type: 'sign',
          signId: sign.id,
          label: sign.label,
          category: sign.category,
          description: sign.description,
          twoHands: sign.twoHands,
          expression: isQuestion && sign.expression === 'neutral' ? 'question' : sign.expression,
          expressionLabel: isQuestion && sign.expression === 'neutral' ? 'Pregunta' : sign.expressionLabel,
          durationMs: sign.durationMs
        });
        summaryTokens.push({ type: 'sign', label: sign.label, signId: sign.id });
      }
      origCursor += 2;
      continue;
    }

    const originalWord = originalWordsMap[origCursor] || token;
    origCursor++;

    const signId = WORD_SYNONYMS[token];
    if (signId && LSM_SIGNS[signId]) {
      const sign = LSM_SIGNS[signId];
      // Evitar duplicar YO cuando el usuario escribe "yo soy Ángel"
      const prev = items[items.length - 1];
      if (sign.id === 'YO' && prev?.type === 'sign' && prev.signId === 'YO') {
        continue;
      }
      items.push({
        id: `${sign.id}-${items.length}`,
        type: 'sign',
        signId: sign.id,
        label: sign.label,
        category: sign.category,
        description: sign.description,
        twoHands: sign.twoHands,
        expression: isQuestion && sign.expression === 'neutral' ? 'question' : sign.expression,
        expressionLabel: isQuestion && sign.expression === 'neutral' ? 'Pregunta' : sign.expressionLabel,
        durationMs: sign.durationMs
      });
      summaryTokens.push({ type: 'sign', label: sign.label, signId: sign.id });
      continue;
    }

    if (STOP_WORDS.has(token) && tokens.length > 1) {
      continue;
    }

    // Respaldo automático: deletreo dactilológico 3D letra por letra
    const preserved = stripAccentsKeepN(originalWord).toUpperCase();
    const letters = [...preserved].filter(ch => Boolean(LETTERS_BY_CODE[ch]));
    if (!letters.length) continue;

    summaryTokens.push({
      type: 'spell',
      label: letters.join('-'),
      word: originalWord.toUpperCase()
    });

    letters.forEach((ch, idx) => {
      const letterData = LETTERS_BY_CODE[ch];
      items.push({
        id: `SPELL-${originalWord}-${idx}-${items.length}`,
        type: 'letter',
        letter: ch,
        letterData,
        parentWord: originalWord.toUpperCase(),
        letterIndex: idx,
        letterTotal: letters.length,
        label: `${originalWord.toUpperCase()} (${ch})`,
        category: 'Deletreo 3D',
        description: letterData.summary,
        twoHands: false,
        expression: isQuestion ? 'question' : hasNegation ? 'negative' : 'neutral',
        expressionLabel: isQuestion ? 'Pregunta' : hasNegation ? 'Negativa' : 'Deletreo claro',
        durationMs: letterData.type === 'dynamic' ? 1150 : 880
      });
    });
  }

  return { items, summaryTokens, isQuestion, hasNegation };
}

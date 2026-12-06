<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  HANDSHAPES,
  LSM_SIGNS,
  REST_RIGHT_ARM,
  REST_LEFT_ARM,
  letterPoseToAvatarHandshape,
  letterPoseToArmTarget
} from '@/data/lsmAvatarSigns.js';
import { useStageFullscreen } from '@/utils/useStageFullscreen.js';

const props = defineProps({
  currentItem: {
    type: Object,
    default: null
  },
  playbackStatus: {
    type: String,
    default: 'idle' // 'idle' | 'playing' | 'paused' | 'finished'
  },
  playbackSpeed: {
    type: Number,
    default: 1
  },
  itemStepKey: {
    type: Number,
    default: 0
  },
  canPlay: {
    type: Boolean,
    default: false
  },
  hasQueue: {
    type: Boolean,
    default: false
  },
  playLabel: {
    type: String,
    default: 'Reproducir señas'
  },
  ttsSupported: {
    type: Boolean,
    default: false
  },
  voiceEnabled: {
    type: Boolean,
    default: false
  },
  voiceSpeaking: {
    type: Boolean,
    default: false
  },
  voiceLevel: {
    type: Number,
    default: 0
  },
  voiceStatusLabel: {
    type: String,
    default: 'Voz'
  }
});

const emit = defineEmits(['item-finished', 'progress', 'toggle-play', 'replay', 'toggle-voice']);

const stageRef = ref(null);
const containerRef = ref(null);
const modelLoading = ref(true);
const modelReady = ref(false);
const modelError = ref('');
const isEntering = ref(false);
const activeCameraPreset = ref('front');

function syncRendererSize() {
  const container = containerRef.value;
  if (!container || !renderer || !camera) return;
  const w = container.clientWidth || 460;
  const h = container.clientHeight || 400;
  canvasAspect = w / Math.max(1, h);
  camera.aspect = canvasAspect;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

const { isFullscreen, isPseudoFullscreen, toggleFullscreen } = useStageFullscreen(
  stageRef,
  syncRendererSize
);
const showFsPanel = ref(true);

function toggleFsPanel() {
  showFsPanel.value = !showFsPanel.value;
  requestAnimationFrame(syncRendererSize);
}

const CAMERA_PRESETS = {
  front: { azimuth: 0, polar: 0.04, distance: 1.24, targetX: 0, targetY: 1.43, label: 'Frente' },
  iso: { azimuth: -0.36, polar: 0.08, distance: 1.28, targetX: -0.02, targetY: 1.43, label: 'Diagonal 3D' },
  hands: { azimuth: -0.1, polar: 0.03, distance: 0.96, targetX: -0.05, targetY: 1.40, label: 'Acercar manos' },
  profile: { azimuth: -0.85, polar: 0.06, distance: 1.32, targetX: -0.02, targetY: 1.43, label: 'Perfil' }
};

// Expresiones faciales ARKit para gramática no manual de la LSM
const EXPRESSION_PRESETS = {
  neutral: {
    mouthSmileLeft: 0.14,
    mouthSmileRight: 0.14,
    browInnerUp: 0.04
  },
  welcome: {
    mouthSmileLeft: 0.62,
    mouthSmileRight: 0.62,
    cheekSquintLeft: 0.28,
    cheekSquintRight: 0.28,
    browInnerUp: 0.22,
    browOuterUpLeft: 0.18,
    browOuterUpRight: 0.18
  },
  happy: {
    mouthSmileLeft: 0.58,
    mouthSmileRight: 0.58,
    cheekSquintLeft: 0.26,
    cheekSquintRight: 0.26,
    browInnerUp: 0.15,
    browOuterUpLeft: 0.12,
    browOuterUpRight: 0.12
  },
  warm: {
    mouthSmileLeft: 0.36,
    mouthSmileRight: 0.36,
    cheekSquintLeft: 0.14,
    cheekSquintRight: 0.14,
    browInnerUp: 0.12
  },
  question: {
    browInnerUp: 0.72,
    browOuterUpLeft: 0.58,
    browOuterUpRight: 0.58,
    eyeWideLeft: 0.32,
    eyeWideRight: 0.32,
    mouthSmileLeft: 0.08,
    mouthSmileRight: 0.08
  },
  negative: {
    browDownLeft: 0.62,
    browDownRight: 0.62,
    mouthFrownLeft: 0.46,
    mouthFrownRight: 0.46,
    mouthPressLeft: 0.30,
    mouthPressRight: 0.30
  },
  sorry: {
    browInnerUp: 0.76,
    mouthFrownLeft: 0.40,
    mouthFrownRight: 0.40,
    eyeSquintLeft: 0.16,
    eyeSquintRight: 0.16
  }
};

// Coreografía de bienvenida al entrar al módulo Español -> LSM
const ENTRANCE_GREETING = {
  durationMs: 1850,
  twoHands: false,
  keyframes: [
    {
      t: 0,
      right: REST_RIGHT_ARM,
      head: { pitch: 4, yaw: -8, roll: 0 },
      spine: { pitch: 1, yaw: -4 },
      viseme: 'viseme_sil'
    },
    {
      t: 0.28,
      right: {
        pos: [-0.24, 1.53, 0.25],
        elbow: [-0.38, 1.25, 0.06],
        fingerDir: [-0.24, 0.95, 0.18],
        palmDir: [0.08, -0.1, 0.99],
        handshape: 'open'
      },
      head: { pitch: -2, yaw: 2, roll: -4 },
      spine: { pitch: 1, yaw: 0 },
      viseme: 'viseme_O'
    },
    {
      t: 0.52,
      right: {
        pos: [-0.19, 1.54, 0.26],
        elbow: [-0.37, 1.26, 0.07],
        fingerDir: [0.22, 0.96, 0.18],
        palmDir: [0.06, -0.1, 0.99],
        handshape: 'open'
      },
      head: { pitch: 2, yaw: 0, roll: 4 },
      spine: { pitch: 2, yaw: 0 },
      viseme: 'viseme_aa'
    },
    {
      t: 0.74,
      right: {
        pos: [-0.24, 1.52, 0.25],
        elbow: [-0.38, 1.25, 0.06],
        fingerDir: [-0.16, 0.97, 0.18],
        palmDir: [0.08, -0.1, 0.99],
        handshape: 'open'
      },
      head: { pitch: 1, yaw: 0, roll: -2 },
      spine: { pitch: 1, yaw: 0 },
      viseme: 'viseme_sil'
    },
    {
      t: 1,
      right: REST_RIGHT_ARM,
      head: { pitch: 0, yaw: 0, roll: 0 },
      spine: { pitch: 0, yaw: 0 },
      viseme: 'viseme_sil'
    }
  ]
};

const ALL_MORPH_KEYS = [
  'mouthSmileLeft', 'mouthSmileRight', 'cheekSquintLeft', 'cheekSquintRight',
  'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight',
  'eyeWideLeft', 'eyeWideRight', 'eyeSquintLeft', 'eyeSquintRight',
  'mouthFrownLeft', 'mouthFrownRight', 'mouthPressLeft', 'mouthPressRight',
  'eyeBlinkLeft', 'eyeBlinkRight',
  'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookOutRight',
  'viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk',
  'viseme_CH', 'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E',
  'viseme_I', 'viseme_O', 'viseme_U'
];

const degToRad = deg => (deg * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smootherstep = t => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

// Amortiguación crítica (spring) para movimiento orgánico sin rebotes ni saltos bruscos
function smoothDamp(current, target, velObj, key, smoothTime, dt) {
  const st = Math.max(0.015, smoothTime);
  const omega = 2 / st;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velObj[key] + omega * change) * dt;
  velObj[key] = (velObj[key] - omega * temp) * exp;
  return target + (change + temp) * exp;
}

const activeBadge = computed(() => {
  if (isEntering.value) {
    return {
      mode: 'Bienvenida',
      title: '¡Hola! Intérprete listo',
      detail: 'Escribe o dicta una frase en español para comenzar',
      expression: 'Saludo cordial'
    };
  }
  if (props.playbackStatus === 'idle' || !props.currentItem) {
    return {
      mode: 'En espera',
      title: 'Avatar listo en LSM',
      detail: 'Pulsa Reproducir señas para iniciar la frase desde el principio',
      expression: 'Atenta'
    };
  }
  if (props.playbackStatus === 'finished') {
    return {
      mode: 'Secuencia completada',
      title: 'Frase finalizada',
      detail: 'Pulsa Reproducir señas para verla de nuevo desde el inicio',
      expression: 'Cordial'
    };
  }
  const pausedPrefix = props.playbackStatus === 'paused' ? 'Pausado · ' : '';
  if (props.currentItem.type === 'letter') {
    return {
      mode: `${pausedPrefix}Deletreo 3D · ${props.currentItem.letterIndex + 1}/${props.currentItem.letterTotal}`,
      title: `Letra ${props.currentItem.letter}`,
      detail: `Deletreando “${props.currentItem.parentWord}”`,
      expression: props.currentItem.expressionLabel || 'Deletreo claro'
    };
  }
  return {
    mode: `${pausedPrefix}${props.currentItem.twoHands ? 'Seña LSM · 2 manos' : 'Seña LSM'}`,
    title: props.currentItem.label,
    detail: props.currentItem.description,
    expression: props.currentItem.expressionLabel || 'Neutra'
  };
});

// La cámara arranca ligeramente abierta para la animación de entrada
const targetCamera = { ...CAMERA_PRESETS.front };
const currentCamera = {
  azimuth: -0.22,
  polar: 0.07,
  distance: 1.54,
  targetX: 0,
  targetY: 1.40
};

let scene = null;
let camera = null;
let renderer = null;
let envRenderTarget = null;
let studioRingMesh = null;
let resizeObserver = null;
let animationFrameId = 0;
let avatarRoot = null;
const bonesByName = {};
const restLocalQuats = {};
const morphMeshes = [];

let armLengths = {
  Right: { L1: 0.2688, L2: 0.2574 },
  Left: { L1: 0.2688, L2: 0.2574 }
};

let isDragging = false;
let previousPointer = { x: 0, y: 0 };
let canvasAspect = 1.25;

// Vectores temporales reutilizables
const _vS = new THREE.Vector3();
const _vT = new THREE.Vector3();
const _vP = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vBend = new THREE.Vector3();
const _vElbow = new THREE.Vector3();
const _vU1 = new THREE.Vector3();
const _vU2 = new THREE.Vector3();
const _vAxisX = new THREE.Vector3();
const _vAxisY = new THREE.Vector3();
const _vAxisZ = new THREE.Vector3();
const _vHinge = new THREE.Vector3();
const _vPalm = new THREE.Vector3();
const _vFinger = new THREE.Vector3();
const _vFallback = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _qParentWorld = new THREE.Quaternion();
const _qTargetWorld = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _qTmpA = new THREE.Quaternion();
const _qTmpB = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _colBonePos = new THREE.Vector3();
const _colBoneQuat = new THREE.Quaternion();
const _colBoneQuatInv = new THREE.Quaternion();
const _colCenterW = new THREE.Vector3();
const _colSampleW = new THREE.Vector3();
const _colLocal = new THREE.Vector3();
const _colNormalL = new THREE.Vector3();
const _colPushW = new THREE.Vector3();
const _colTotalPush = new THREE.Vector3();
const _colFingerW = new THREE.Vector3();
const _colPalmW = new THREE.Vector3();
const _colSideW = new THREE.Vector3();
const _colRightPalm = new THREE.Vector3();
const _colLeftPalm = new THREE.Vector3();
const _colSep = new THREE.Vector3();

/**
 * Volúmenes anatómicos elipsoidales anclados al esqueleto real de avatar-lsm.glb
 * (medidos contra la malla real: pecho maxZ=0.157, abdomen maxZ=0.151, cabeza/cabello maxZ=0.152)
 * más margen de seguridad de ~2.2 cm para evitar cualquier penetración (clipping).
 */
const BODY_COLLIDERS = [
  { bone: 'Spine1', offset: [0, -0.04, 0.032], radii: [0.158, 0.165, 0.142] },
  { bone: 'Spine2', offset: [0, -0.01, 0.034], radii: [0.205, 0.145, 0.146] },
  { bone: 'Neck', offset: [0, 0.02, 0.018], radii: [0.110, 0.072, 0.095] },
  { bone: 'Head', offset: [0, 0.072, 0.018], radii: [0.142, 0.148, 0.148] }
];

function computeActiveBodyColliders() {
  const active = [];
  for (const spec of BODY_COLLIDERS) {
    const bone = bonesByName[spec.bone];
    if (!bone) continue;
    bone.getWorldPosition(_colBonePos);
    bone.getWorldQuaternion(_colBoneQuat);
    const center = new THREE.Vector3(...spec.offset).applyQuaternion(_colBoneQuat).add(_colBonePos);
    active.push({
      center,
      quat: _colBoneQuat.clone(),
      quatInv: _colBoneQuat.clone().invert(),
      radii: spec.radii
    });
  }
  return active;
}

function estimateFingerReachMeters(hs) {
  if (!hs) return 0.14;
  // Si al menos un dedo (ej. índice en YO / D / H) está extendido, contemplar su alcance completo (~16.8 cm)
  const fingerKeys = ['index', 'middle', 'ring', 'pinky'];
  let minCurl = 180;
  for (const k of fingerKeys) {
    const f = hs[k] || [20, 20, 15];
    const sum = (f[0] || 0) + (f[1] || 0);
    if (sum < minCurl) minCurl = sum;
  }
  // 0° -> 0.168 m (dedo recto extendido), 170° -> 0.098 m (puño cerrado)
  const extRatio = 1 - clamp(minCurl / 170, 0, 1);
  return 0.098 + extRatio * 0.070;
}

function computePushOutFromEllipsoid(pointW, sampleRadius, collider, outPush) {
  _colLocal.copy(pointW).sub(collider.center).applyQuaternion(collider.quatInv);
  const rx = collider.radii[0] + sampleRadius;
  const ry = collider.radii[1] + sampleRadius;
  const rz = collider.radii[2] + sampleRadius;

  const nx = _colLocal.x / rx;
  const ny = _colLocal.y / ry;
  const nz = _colLocal.z / rz;
  const k2 = nx * nx + ny * ny + nz * nz;
  if (k2 >= 1) {
    outPush.set(0, 0, 0);
    return 0;
  }

  const k = Math.sqrt(Math.max(1e-6, k2));
  // Empuje perpendicular a la superficie elipsoidal hacia afuera, priorizando el frente (+Z)
  _colNormalL.set(nx / rx, ny / ry, nz / rz);
  if (_colLocal.z >= -0.025 && _colNormalL.z < 0.35) {
    _colNormalL.z = Math.max(_colNormalL.z, 0.55);
  }
  if (_colNormalL.lengthSq() < 1e-6) {
    _colNormalL.set(0, 0, 1);
  } else {
    _colNormalL.normalize();
  }

  // Profundidad exacta en dirección radial proyectada
  const radialScale = (1 - k) / Math.max(1e-4, Math.hypot(_colNormalL.x / rx, _colNormalL.y / ry, _colNormalL.z / rz));
  outPush.copy(_colNormalL).multiplyScalar(radialScale + 0.002).applyQuaternion(collider.quat);
  return radialScale;
}

/**
 * Resuelve en tiempo real colisiones de muñeca, palma, yemas de dedos, pulgar y antebrazo
 * contra el torso, cuello y cabeza del avatar, más separación mutua entre ambas manos.
 */
function resolveAllCollisions(rightArm, leftArm) {
  const colliders = computeActiveBodyColliders();
  if (!colliders.length) return;

  const resolveSingleArm = (side, arm) => {
    const ext = estimateFingerReachMeters(arm.handshape);
    _colFingerW.set(0, 1, 0).applyQuaternion(arm.handQuat).normalize();
    _colPalmW.set(0, 0, 1).applyQuaternion(arm.handQuat).normalize();
    _colSideW.set(1, 0, 0).applyQuaternion(arm.handQuat).normalize();
    const thumbSideSign = side === 'Right' ? 1 : -1;

    // 3 iteraciones rápidas para que la mano deslice suavemente alrededor de pecho, barbilla o cabeza
    for (let iter = 0; iter < 3; iter++) {
      _colTotalPush.set(0, 0, 0);
      let maxPen = 0;

      const samples = [
        { ox: 0, oy: 0, oz: 0, r: 0.032 }, // muñeca
        { f: 0.072, p: 0.004, s: 0, r: 0.036 }, // centro palma
        { f: 0.072 + 0.45 * (ext - 0.072), p: 0.005, s: 0, r: 0.030 }, // nudillos/falanges
        { f: ext, p: 0.006, s: 0, r: 0.024 }, // yemas de los dedos
        { f: 0.065, p: 0.015, s: 0.042 * thumbSideSign, r: 0.024 }, // zona del pulgar
        { f: 0.078, p: -0.018, s: 0, r: 0.024 } // dorso de la mano
      ];

      for (const sp of samples) {
        _colSampleW.set(arm.pos[0], arm.pos[1], arm.pos[2]);
        if (sp.f) _colSampleW.addScaledVector(_colFingerW, sp.f);
        if (sp.p) _colSampleW.addScaledVector(_colPalmW, sp.p);
        if (sp.s) _colSampleW.addScaledVector(_colSideW, sp.s);

        for (const col of colliders) {
          const pen = computePushOutFromEllipsoid(_colSampleW, sp.r, col, _colPushW);
          if (pen > maxPen) {
            maxPen = pen;
            _colTotalPush.copy(_colPushW);
          }
        }
      }

      if (maxPen <= 0.0005) break;
      arm.pos[0] += _colTotalPush.x;
      arm.pos[1] += _colTotalPush.y;
      arm.pos[2] += _colTotalPush.z;
    }

    // Proteger también el punto medio del antebrazo y el codo contra el torso (pecho/abdomen)
    const torsoColliders = colliders.slice(0, 2);
    for (const frac of [0.55, 0.85]) {
      _colSampleW.set(
        lerp(arm.pos[0], arm.elbow[0], frac),
        lerp(arm.pos[1], arm.elbow[1], frac),
        lerp(arm.pos[2], arm.elbow[2], frac)
      );
      for (const col of torsoColliders) {
        const pen = computePushOutFromEllipsoid(_colSampleW, 0.042, col, _colPushW);
        if (pen > 0.001) {
          arm.elbow[0] += _colPushW.x * 1.15;
          arm.elbow[1] += _colPushW.y * 0.6;
          arm.elbow[2] += Math.max(0, _colPushW.z) * 1.15;
        }
      }
    }
  };

  resolveSingleArm('Right', rightArm);
  resolveSingleArm('Left', leftArm);

  // Separación mutua suave entre mano derecha e izquierda para señas a 2 manos (Gracias, Ayuda)
  _colFingerW.set(0, 1, 0).applyQuaternion(rightArm.handQuat).normalize();
  _colRightPalm.set(rightArm.pos[0], rightArm.pos[1], rightArm.pos[2]).addScaledVector(_colFingerW, 0.075);

  _colFingerW.set(0, 1, 0).applyQuaternion(leftArm.handQuat).normalize();
  _colLeftPalm.set(leftArm.pos[0], leftArm.pos[1], leftArm.pos[2]).addScaledVector(_colFingerW, 0.075);

  _colSep.subVectors(_colRightPalm, _colLeftPalm);
  const handDist = _colSep.length();
  const minPalmSeparation = 0.082;
  if (handDist < minPalmSeparation) {
    if (handDist < 1e-4) {
      _colSep.set(-0.3, 0.9, 0.2).normalize();
    } else {
      _colSep.divideScalar(handDist);
    }
    const push = (minPalmSeparation - handDist) * 0.55;
    rightArm.pos[0] += _colSep.x * push;
    rightArm.pos[1] += Math.max(0, _colSep.y) * push + push * 0.25;
    rightArm.pos[2] += Math.max(0, _colSep.z) * push;

    leftArm.pos[0] -= _colSep.x * push;
    leftArm.pos[1] -= Math.max(0, _colSep.y) * push * 0.7;
  }
}

function buildBasisQuaternion(yDir, zHint, outQuat) {
  _vAxisY.copy(yDir).normalize();
  _vAxisZ.copy(zHint).addScaledVector(_vAxisY, -zHint.dot(_vAxisY));
  if (_vAxisZ.lengthSq() < 1e-6) {
    _vFallback.set(Math.abs(_vAxisY.z) < 0.9 ? 0 : 1, 0, Math.abs(_vAxisY.z) < 0.9 ? 1 : 0);
    _vAxisZ.copy(_vFallback).addScaledVector(_vAxisY, -_vFallback.dot(_vAxisY));
  }
  _vAxisZ.normalize();
  _vAxisX.crossVectors(_vAxisY, _vAxisZ).normalize();
  _mat4.makeBasis(_vAxisX, _vAxisY, _vAxisZ);
  outQuat.setFromRotationMatrix(_mat4);
  return outQuat;
}

function armSpecToHandQuat(armSpec, outQuat = new THREE.Quaternion()) {
  const f = _vFinger.set(armSpec.fingerDir[0], armSpec.fingerDir[1], armSpec.fingerDir[2]);
  const p = _vPalm.set(armSpec.palmDir[0], armSpec.palmDir[1], armSpec.palmDir[2]);
  return buildBasisQuaternion(f, p, outQuat);
}

function resolveHandshape(hs) {
  if (!hs) return HANDSHAPES.relaxed;
  return typeof hs === 'string' ? HANDSHAPES[hs] || HANDSHAPES.relaxed : hs;
}

function cloneHandshape(hs) {
  const src = resolveHandshape(hs);
  return {
    thumb: [...src.thumb],
    index: [...src.index],
    middle: [...src.middle],
    ring: [...src.ring],
    pinky: [...src.pinky]
  };
}

function createArmState(src) {
  return {
    pos: [...src.pos],
    elbow: [...src.elbow],
    handQuat: armSpecToHandQuat(src, new THREE.Quaternion()),
    handshape: cloneHandshape(src.handshape)
  };
}

function snapshotArmState(src) {
  return {
    pos: [...src.pos],
    elbow: [...src.elbow],
    handQuat: src.handQuat.clone(),
    handshape: cloneHandshape(src.handshape)
  };
}

const REST_RIGHT_STATE = createArmState(REST_RIGHT_ARM);
const REST_LEFT_STATE = createArmState(REST_LEFT_ARM);

let currentRightArm = snapshotArmState(REST_RIGHT_STATE);
let currentLeftArm = snapshotArmState(REST_LEFT_STATE);
let currentHead = { pitch: 0, yaw: 0, roll: 0 };
const headVel = { pitch: 0, yaw: 0, roll: 0 };
let currentSpine = { pitch: 0, yaw: 0 };
const spineVel = { pitch: 0, yaw: 0 };

const currentMorphs = Object.fromEntries(ALL_MORPH_KEYS.map(k => [k, 0]));
const morphVel = Object.fromEntries(ALL_MORPH_KEYS.map(k => [k, 0]));

// Estado de puente suave (preparación) entre la postura previa y la nueva seña/letra
let bridgeStart = null;
let bridgeDurationMs = 280;
let itemElapsedMs = 0;
let itemCompleted = false;
let lastFrameTime = 0;
let lastLetterCode = '';
let doubleLetterOffset = 0;

// Entrada del modelo 3D al montar el módulo
let entranceElapsedMs = 0;
let entranceActive = false;

// Parpadeo natural
let nextBlinkAt = 2.4;
let blinkPhase = 0;
let idleClock = 0;

function setCameraPreset(presetKey) {
  const preset = CAMERA_PRESETS[presetKey];
  if (!preset) return;
  activeCameraPreset.value = presetKey;
  targetCamera.azimuth = preset.azimuth;
  targetCamera.polar = preset.polar;
  targetCamera.distance = preset.distance;
  targetCamera.targetX = preset.targetX;
  targetCamera.targetY = preset.targetY;
}

// Interpolación Catmull-Rom 1D para trayectorias orgánicas en curvas (Por favor, Adiós, Hola)
function catmullRom1D(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function blendHandshape(hsA, hsB, alpha) {
  const a = resolveHandshape(hsA);
  const b = resolveHandshape(hsB);
  const out = {};
  for (const key of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    out[key] = [
      lerp(a[key][0], b[key][0], alpha),
      lerp(a[key][1], b[key][1], alpha),
      lerp(a[key][2], b[key][2], alpha),
      lerp(a[key][3], b[key][3], alpha)
    ];
  }
  return out;
}

function interpolateArmState(armA, armB, alpha, arcLiftZ = 0) {
  const u = smootherstep(alpha);
  const q = armA.handQuat.clone().slerp(armB.handQuat, u);
  const arc = arcLiftZ * Math.sin(u * Math.PI);
  return {
    pos: [
      lerp(armA.pos[0], armB.pos[0], u),
      lerp(armA.pos[1], armB.pos[1], u),
      lerp(armA.pos[2], armB.pos[2], u) + arc
    ],
    elbow: [
      lerp(armA.elbow[0], armB.elbow[0], u),
      lerp(armA.elbow[1], armB.elbow[1], u),
      lerp(armA.elbow[2], armB.elbow[2], u)
    ],
    handQuat: q,
    handshape: blendHandshape(armA.handshape, armB.handshape, u)
  };
}

function smoothFollowArmState(cur, tgt, dt, posRate, rotRate, fingerRate) {
  const pF = 1 - Math.exp(-posRate * dt);
  const rF = 1 - Math.exp(-rotRate * dt);
  const fF = 1 - Math.exp(-fingerRate * dt);

  for (let i = 0; i < 3; i++) {
    cur.pos[i] = lerp(cur.pos[i], tgt.pos[i], pF);
    cur.elbow[i] = lerp(cur.elbow[i], tgt.elbow[i], pF);
  }
  cur.handQuat.slerp(tgt.handQuat, rF);
  for (const key of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    for (let i = 0; i < 4; i++) {
      cur.handshape[key][i] = lerp(cur.handshape[key][i], tgt.handshape[key][i], fF);
    }
  }
}

function sampleSignKeyframes(sign, progress) {
  const kfs = sign.keyframes;
  if (!kfs || !kfs.length) {
    return {
      right: snapshotArmState(REST_RIGHT_STATE),
      left: snapshotArmState(REST_LEFT_STATE),
      head: { pitch: 0, yaw: 0, roll: 0 },
      spine: { pitch: 0, yaw: 0 },
      visemeWeights: {}
    };
  }
  const t = clamp(progress, 0, 1);
  let idx = 0;
  while (idx < kfs.length - 2 && t > kfs[idx + 1].t) {
    idx++;
  }
  const iPrev = Math.max(0, idx - 1);
  const i0 = idx;
  const i1 = Math.min(kfs.length - 1, idx + 1);
  const iNext = Math.min(kfs.length - 1, idx + 2);

  const kPrev = kfs[iPrev];
  const k0 = kfs[i0];
  const k1 = kfs[i1];
  const kNext = kfs[iNext];

  const span = Math.max(0.0001, k1.t - k0.t);
  const rawAlpha = clamp((t - k0.t) / span, 0, 1);
  const smoothAlpha = smootherstep(rawAlpha);

  const sampleArm = (sideKey, fallbackSpec) => {
    const aPrev = kPrev[sideKey] || fallbackSpec;
    const a0 = k0[sideKey] || fallbackSpec;
    const a1 = k1[sideKey] || fallbackSpec;
    const aNext = kNext[sideKey] || fallbackSpec;

    const useSpline = kfs.length >= 3;
    const pos = useSpline
      ? [
          catmullRom1D(aPrev.pos[0], a0.pos[0], a1.pos[0], aNext.pos[0], rawAlpha),
          catmullRom1D(aPrev.pos[1], a0.pos[1], a1.pos[1], aNext.pos[1], rawAlpha),
          catmullRom1D(aPrev.pos[2], a0.pos[2], a1.pos[2], aNext.pos[2], rawAlpha)
        ]
      : [
          lerp(a0.pos[0], a1.pos[0], smoothAlpha),
          lerp(a0.pos[1], a1.pos[1], smoothAlpha),
          lerp(a0.pos[2], a1.pos[2], smoothAlpha)
        ];

    const elbow = [
      lerp(a0.elbow[0], a1.elbow[0], smoothAlpha),
      lerp(a0.elbow[1], a1.elbow[1], smoothAlpha),
      lerp(a0.elbow[2], a1.elbow[2], smoothAlpha)
    ];

    armSpecToHandQuat(a0, _qTmpA);
    armSpecToHandQuat(a1, _qTmpB);
    const handQuat = _qTmpA.clone().slerp(_qTmpB, smoothAlpha);

    return {
      pos,
      elbow,
      handQuat,
      handshape: blendHandshape(a0.handshape, a1.handshape, smoothAlpha)
    };
  };

  const right = sampleArm('right', REST_RIGHT_ARM);
  const left = sign.twoHands ? sampleArm('left', REST_LEFT_ARM) : snapshotArmState(REST_LEFT_STATE);

  const h0 = k0.head || { pitch: 0, yaw: 0, roll: 0 };
  const h1 = k1.head || { pitch: 0, yaw: 0, roll: 0 };
  const s0 = k0.spine || { pitch: 0, yaw: 0 };
  const s1 = k1.spine || { pitch: 0, yaw: 0 };

  // Mezcla continua de visemas para que los labios se muevan con suavidad orgánica
  const visemeWeights = {};
  const v0 = k0.viseme && k0.viseme !== 'viseme_sil' ? k0.viseme : null;
  const v1 = k1.viseme && k1.viseme !== 'viseme_sil' ? k1.viseme : null;
  const envelope = Math.sin(clamp(t, 0, 1) * Math.PI);
  if (v0) visemeWeights[v0] = (visemeWeights[v0] || 0) + (1 - smoothAlpha) * 0.32 * (0.4 + 0.6 * envelope);
  if (v1) visemeWeights[v1] = (visemeWeights[v1] || 0) + smoothAlpha * 0.32 * (0.4 + 0.6 * envelope);

  return {
    right,
    left,
    head: {
      pitch: lerp(h0.pitch, h1.pitch, smoothAlpha),
      yaw: lerp(h0.yaw, h1.yaw, smoothAlpha),
      roll: lerp(h0.roll, h1.roll, smoothAlpha)
    },
    spine: {
      pitch: lerp(s0.pitch, s1.pitch, smoothAlpha),
      yaw: lerp(s0.yaw, s1.yaw, smoothAlpha)
    },
    visemeWeights
  };
}

function sampleItemPoseAt(item, progress) {
  if (!item) {
    return {
      right: snapshotArmState(REST_RIGHT_STATE),
      left: snapshotArmState(REST_LEFT_STATE),
      head: { pitch: 0, yaw: 0, roll: 0 },
      spine: { pitch: 0, yaw: 0 },
      visemeWeights: {}
    };
  }
  if (item.type === 'sign' && LSM_SIGNS[item.signId]) {
    return sampleSignKeyframes(LSM_SIGNS[item.signId], progress);
  }
  if (item.type === 'letter' && item.letterData) {
    const arm = letterPoseToArmTarget(item.letterData, progress, doubleLetterOffset);
    const armState = createArmState({
      ...arm,
      handshape: letterPoseToAvatarHandshape(item.letterData)
    });
    const isQuestion = item.expression === 'question';
    return {
      right: armState,
      left: snapshotArmState(REST_LEFT_STATE),
      head: {
        pitch: isQuestion ? 4 : 1.5,
        yaw: -3,
        roll: isQuestion ? 4 : 0
      },
      spine: { pitch: 1, yaw: 0 },
      visemeWeights: {}
    };
  }
  return {
    right: snapshotArmState(REST_RIGHT_STATE),
    left: snapshotArmState(REST_LEFT_STATE),
    head: { pitch: 0, yaw: 0, roll: 0 },
    spine: { pitch: 0, yaw: 0 },
    visemeWeights: {}
  };
}

/**
 * Cinemática inversa analítica de 2 huesos (brazo + antebrazo) usando cuaternión
 * suavizado en la muñeca para evitar giros bruscos al voltear la palma.
 */
function solveTwoBoneArmIK(side, armState) {
  const shoulderBone = bonesByName[`${side}Shoulder`];
  const armBone = bonesByName[`${side}Arm`];
  const foreArmBone = bonesByName[`${side}ForeArm`];
  const handBone = bonesByName[`${side}Hand`];
  if (!armBone || !foreArmBone || !handBone) return;

  if (shoulderBone && restLocalQuats[`${side}Shoulder`]) {
    const liftFactor = clamp((armState.pos[1] - 1.38) / 0.28, 0, 1);
    const liftAngle = degToRad(liftFactor * 11) * (side === 'Right' ? -1 : 1);
    _euler.set(0, 0, liftAngle, 'XYZ');
    _qLocal.setFromEuler(_euler);
    shoulderBone.quaternion.copy(restLocalQuats[`${side}Shoulder`]).multiply(_qLocal);
    shoulderBone.updateMatrixWorld(true);
  }

  armBone.parent.updateMatrixWorld(true);
  armBone.getWorldPosition(_vS);
  _vT.set(armState.pos[0], armState.pos[1], armState.pos[2]);
  _vP.set(armState.elbow[0], armState.elbow[1], armState.elbow[2]);

  const { L1, L2 } = armLengths[side];
  _vDir.subVectors(_vT, _vS);
  let dist = _vDir.length();
  const minDist = Math.abs(L1 - L2) + 0.03;
  const maxDist = L1 + L2 - 0.008;
  dist = clamp(dist, minDist, maxDist);
  if (_vDir.lengthSq() < 1e-8) {
    _vDir.set(0, -1, 0);
  } else {
    _vDir.normalize();
  }

  _vBend.subVectors(_vP, _vS);
  _vBend.addScaledVector(_vDir, -_vBend.dot(_vDir));
  if (_vBend.lengthSq() < 1e-6) {
    _vBend.set(side === 'Right' ? -1 : 1, -1, -0.3).normalize();
    _vBend.addScaledVector(_vDir, -_vBend.dot(_vDir));
  }
  _vBend.normalize();

  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _vElbow
    .copy(_vS)
    .addScaledVector(_vDir, L1 * cosA)
    .addScaledVector(_vBend, L1 * sinA);

  _vU1.subVectors(_vElbow, _vS).normalize();
  _vU2.subVectors(_vT, _vElbow).normalize();

  if (side === 'Right') {
    _vHinge.crossVectors(_vU2, _vU1);
  } else {
    _vHinge.crossVectors(_vU1, _vU2);
  }
  if (_vHinge.lengthSq() < 0.01) {
    _vHinge.set(side === 'Right' ? 1 : -1, 0, 0);
  } else {
    _vHinge.normalize();
  }

  // 1. Brazo superior
  buildBasisQuaternion(_vU1, _vHinge, _qTargetWorld);
  armBone.parent.getWorldQuaternion(_qParentWorld);
  armBone.quaternion.copy(_qParentWorld.invert()).multiply(_qTargetWorld);
  armBone.updateMatrixWorld(true);

  // 2. Antebrazo con pronación suave derivada del cuaternión real de la mano
  _vPalm.set(0, 0, 1).applyQuaternion(armState.handQuat).normalize();
  _vFallback.copy(_vHinge).multiplyScalar(0.56).addScaledVector(_vPalm, 0.44);
  if (_vFallback.lengthSq() < 0.01) _vFallback.copy(_vHinge);
  buildBasisQuaternion(_vU2, _vFallback, _qTargetWorld);
  armBone.getWorldQuaternion(_qParentWorld);
  foreArmBone.quaternion.copy(_qParentWorld.invert()).multiply(_qTargetWorld);
  foreArmBone.updateMatrixWorld(true);

  // 3. Mano orientada directamente con su cuaternión suavizado por SLERP
  foreArmBone.getWorldQuaternion(_qParentWorld);
  handBone.quaternion.copy(_qParentWorld.invert()).multiply(armState.handQuat);
  handBone.updateMatrixWorld(true);

  // 4. Dedos articulados
  applyHandshapeToBones(side, armState.handshape);
}

function applyHandshapeToBones(side, hs) {
  const spreadSign = side === 'Right' ? 1 : -1;

  const setLocalDelta = (boneName, rxDeg, ryDeg, rzDeg) => {
    const bone = bonesByName[boneName];
    const rest = restLocalQuats[boneName];
    if (!bone || !rest) return;
    _euler.set(degToRad(rxDeg), degToRad(ryDeg), degToRad(rzDeg), 'XYZ');
    _qLocal.setFromEuler(_euler);
    bone.quaternion.copy(rest).multiply(_qLocal);
  };

  const th = hs.thumb || [10, -10, 10, 8];
  setLocalDelta(`${side}HandThumb1`, th[0], 0, th[1] * spreadSign);
  setLocalDelta(`${side}HandThumb2`, th[2], 0, 0);
  setLocalDelta(`${side}HandThumb3`, th[3], 0, 0);

  const fingerMap = [
    ['Index', hs.index],
    ['Middle', hs.middle],
    ['Ring', hs.ring],
    ['Pinky', hs.pinky]
  ];
  for (const [fName, vals] of fingerMap) {
    const f = vals || [12, 14, 10, 0];
    setLocalDelta(`${side}Hand${fName}1`, f[0], 0, (f[3] || 0) * spreadSign);
    setLocalDelta(`${side}Hand${fName}2`, f[1], 0, 0);
    setLocalDelta(`${side}Hand${fName}3`, f[2], 0, 0);
  }
}

function applyTorsoAndHead(headTarget, spineTarget, breathWave) {
  const setDelta = (name, rx, ry, rz) => {
    const bone = bonesByName[name];
    const rest = restLocalQuats[name];
    if (!bone || !rest) return;
    _euler.set(degToRad(rx), degToRad(ry), degToRad(rz), 'YXZ');
    _qLocal.setFromEuler(_euler);
    bone.quaternion.copy(rest).multiply(_qLocal);
  };

  setDelta('Spine1', spineTarget.pitch * 0.4 + breathWave * 1.0, spineTarget.yaw * 0.4, 0);
  setDelta('Spine2', spineTarget.pitch * 0.6 - breathWave * 0.7, spineTarget.yaw * 0.6, 0);
  setDelta('Neck', headTarget.pitch * 0.36, headTarget.yaw * 0.36, headTarget.roll * 0.36);
  setDelta('Head', headTarget.pitch * 0.64, headTarget.yaw * 0.64, headTarget.roll * 0.64);
}

function applyFacialExpression(expressionKey, visemeWeights, gazeDownWeight, dt) {
  const preset = EXPRESSION_PRESETS[expressionKey] || EXPRESSION_PRESETS.neutral;

  // Parpadeo orgánico cada 3.0 - 5.2 s
  idleClock += dt;
  if (idleClock >= nextBlinkAt) {
    blinkPhase += dt * 8.2;
    if (blinkPhase >= Math.PI) {
      blinkPhase = 0;
      nextBlinkAt = idleClock + 3.0 + Math.random() * 2.2;
    }
  }
  const blinkVal = blinkPhase > 0 ? Math.sin(blinkPhase) : 0;

  for (const key of ALL_MORPH_KEYS) {
    let targetVal = preset[key] || 0;
    let smoothTime = 0.24; // transición facial suave y expresiva

    if (key === 'eyeBlinkLeft' || key === 'eyeBlinkRight') {
      targetVal = blinkVal;
      smoothTime = 0.045;
    } else if (key === 'eyeLookDownLeft' || key === 'eyeLookDownRight') {
      targetVal = gazeDownWeight;
      smoothTime = 0.28;
    } else if (key.startsWith('viseme_')) {
      targetVal = visemeWeights?.[key] || 0;
      smoothTime = 0.11;
    }

    currentMorphs[key] = smoothDamp(currentMorphs[key], targetVal, morphVel, key, smoothTime, dt);
  }

  for (const mesh of morphMeshes) {
    const dict = mesh.morphTargetDictionary;
    const infl = mesh.morphTargetInfluences;
    if (!dict || !infl) continue;
    for (const [key, val] of Object.entries(currentMorphs)) {
      const idx = dict[key];
      if (idx !== undefined) {
        infl[idx] = clamp(val, 0, 1);
      }
    }
  }
}

function addStudioBackdrop() {
  const ringGeo = new THREE.RingGeometry(0.46, 0.488, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide
  });
  studioRingMesh = new THREE.Mesh(ringGeo, ringMat);
  studioRingMesh.rotation.x = -Math.PI / 2;
  studioRingMesh.position.y = 0.01;
  studioRingMesh.scale.setScalar(0.6);
  scene.add(studioRingMesh);
}

function initThreeScene() {
  const container = containerRef.value;
  if (!container) return;

  scene = new THREE.Scene();

  const width = container.clientWidth || 460;
  const height = container.clientHeight || 400;
  canvasAspect = width / Math.max(1, height);

  camera = new THREE.PerspectiveCamera(32, canvasAspect, 0.1, 40);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRenderTarget.texture;
  pmrem.dispose();

  const hemiLight = new THREE.HemisphereLight(0xfff8f2, 0x09090d, 0.78);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.98);
  keyLight.position.set(1.8, 2.8, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 8;
  keyLight.shadow.camera.left = -1.2;
  keyLight.shadow.camera.right = 1.2;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = 0.4;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xddd6fe, 0.62);
  fillLight.position.set(-2.4, 1.8, 1.6);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xc4b5fd, 1.25);
  rimLight.position.set(-1.1, 2.4, -2.6);
  scene.add(rimLight);

  addStudioBackdrop();

  const loader = new GLTFLoader();
  const modelUrl = `${import.meta.env.BASE_URL}models/avatar-lsm.glb`;

  loader.load(
    modelUrl,
    gltf => {
      avatarRoot = gltf.scene;
      avatarRoot.traverse(obj => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
          if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
            morphMeshes.push(obj);
          }
          if (obj.material) {
            obj.material.envMapIntensity = 0.45;
          }
        }
        if (obj.isBone) {
          bonesByName[obj.name] = obj;
          restLocalQuats[obj.name] = obj.quaternion.clone();
        }
      });

      // Posición inicial sutil para la animación de entrada al módulo
      avatarRoot.position.y = -0.14;
      avatarRoot.rotation.y = -0.26;

      scene.add(avatarRoot);
      avatarRoot.updateMatrixWorld(true);

      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      for (const side of ['Right', 'Left']) {
        const arm = bonesByName[`${side}Arm`];
        const fore = bonesByName[`${side}ForeArm`];
        const hand = bonesByName[`${side}Hand`];
        if (arm && fore && hand) {
          arm.getWorldPosition(pA);
          fore.getWorldPosition(pB);
          const L1 = pA.distanceTo(pB);
          hand.getWorldPosition(pA);
          const L2 = pB.distanceTo(pA);
          armLengths[side] = { L1, L2 };
        }
      }

      solveTwoBoneArmIK('Right', currentRightArm);
      solveTwoBoneArmIK('Left', currentLeftArm);

      modelLoading.value = false;
      modelReady.value = true;

      // Iniciar animación de entrada y saludo cordial si aún no hay reproducción activa
      if (props.playbackStatus === 'idle') {
        entranceElapsedMs = 0;
        entranceActive = true;
        isEntering.value = true;
      }
    },
    undefined,
    () => {
      modelLoading.value = false;
      modelError.value = 'No se pudo cargar el modelo 3D del avatar humano.';
    }
  );

  resizeObserver = new ResizeObserver(() => {
    syncRendererSize();
  });
  resizeObserver.observe(container);

  lastFrameTime = performance.now();
  animate(lastFrameTime);
}

function animate(now) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
  lastFrameTime = now;

  // Cámara suave con entrada cinematográfica
  const camRate = entranceActive ? 3.2 : 6.5;
  const camFactor = 1 - Math.exp(-camRate * dt);
  currentCamera.azimuth = lerp(currentCamera.azimuth, targetCamera.azimuth, camFactor);
  currentCamera.polar = lerp(currentCamera.polar, targetCamera.polar, camFactor);
  currentCamera.distance = lerp(currentCamera.distance, targetCamera.distance, camFactor);
  currentCamera.targetX = lerp(currentCamera.targetX, targetCamera.targetX, camFactor);
  currentCamera.targetY = lerp(currentCamera.targetY, targetCamera.targetY, camFactor);

  // Compensar distancia en pantallas estrechas y alejar ligeramente en pantalla completa para no verse demasiado encima
  const aspectBoost = canvasAspect < 1.12 ? Math.min(1.62, 1.12 / Math.max(0.56, canvasAspect)) : 1;
  const fsZoomBoost = isFullscreen.value ? 1.08 : 1;
  const effectiveDist = currentCamera.distance * aspectBoost * fsZoomBoost;

  const cosP = Math.cos(currentCamera.polar);
  camera.position.set(
    currentCamera.targetX + effectiveDist * Math.sin(currentCamera.azimuth) * cosP,
    currentCamera.targetY + effectiveDist * Math.sin(currentCamera.polar),
    0.12 + effectiveDist * Math.cos(currentCamera.azimuth) * cosP
  );
  camera.lookAt(currentCamera.targetX, currentCamera.targetY, 0.04);

  if (avatarRoot) {
    // 1. Transformación de entrada al escenario (ascenso suave + giro natural al frente)
    if (entranceActive) {
      entranceElapsedMs += dt * 1000;
      const bodyEnterProgress = easeOutCubic(entranceElapsedMs / 950);
      avatarRoot.position.y = lerp(-0.14, 0, bodyEnterProgress);
      avatarRoot.rotation.y = lerp(-0.26, 0, bodyEnterProgress);
      if (studioRingMesh) {
        studioRingMesh.scale.setScalar(lerp(0.6, 1.0, bodyEnterProgress));
      }
      if (entranceElapsedMs >= ENTRANCE_GREETING.durationMs) {
        entranceActive = false;
        isEntering.value = false;
        avatarRoot.position.y = 0;
        avatarRoot.rotation.y = 0;
      }
    } else {
      avatarRoot.position.y = lerp(avatarRoot.position.y, 0, 1 - Math.exp(-8 * dt));
      avatarRoot.rotation.y = lerp(avatarRoot.rotation.y, 0, 1 - Math.exp(-8 * dt));
      if (studioRingMesh) {
        studioRingMesh.scale.setScalar(lerp(studioRingMesh.scale.x, 1.0, 1 - Math.exp(-6 * dt)));
      }
    }

    let desiredRight = REST_RIGHT_STATE;
    let desiredLeft = REST_LEFT_STATE;
    let desiredHead = {
      pitch: Math.sin(now * 0.00085) * 1.4,
      yaw: Math.sin(now * 0.00055) * 2.1,
      roll: Math.sin(now * 0.0007) * 0.8
    };
    let desiredSpine = { pitch: 0, yaw: 0 };
    let expressionKey = props.playbackStatus === 'finished' ? 'warm' : 'neutral';
    let visemeWeights = {};
    let gazeDownWeight = 0;
    let posFollowRate = 8.5;
    let rotFollowRate = 9.5;
    let fingerFollowRate = 11;

    if (entranceActive) {
      const waveT = clamp(entranceElapsedMs / ENTRANCE_GREETING.durationMs, 0, 1);
      const sampled = sampleSignKeyframes(ENTRANCE_GREETING, waveT);
      desiredRight = sampled.right;
      desiredLeft = sampled.left;
      desiredHead = sampled.head;
      desiredSpine = sampled.spine;
      visemeWeights = sampled.visemeWeights;
      expressionKey = waveT < 0.82 ? 'welcome' : 'warm';
      posFollowRate = 10;
      rotFollowRate = 11;
      fingerFollowRate = 12;
    } else if (
      (props.playbackStatus === 'playing' || props.playbackStatus === 'paused') &&
      props.currentItem
    ) {
      const item = props.currentItem;
      const speed = Math.max(0.4, props.playbackSpeed);
      const effectiveBridgeMs = bridgeDurationMs / speed;
      const effectiveSignMs = (item.durationMs || 1200) / speed;
      const totalItemMs = effectiveBridgeMs + effectiveSignMs;

      if (props.playbackStatus === 'playing') {
        itemElapsedMs += dt * 1000;
      }

      const overallItemProgress = clamp(itemElapsedMs / totalItemMs, 0, 1);
      emit('progress', overallItemProgress);

      expressionKey = item.expression || 'neutral';

      if (itemElapsedMs < effectiveBridgeMs && bridgeStart) {
        // Fase A: puente suave desde la postura actual hasta el inicio (t=0) de la nueva seña
        const bridgeU = clamp(itemElapsedMs / Math.max(1, effectiveBridgeMs), 0, 1);
        const startPose = sampleItemPoseAt(item, 0);
        const rightTravel = Math.hypot(
          startPose.right.pos[0] - bridgeStart.right.pos[0],
          startPose.right.pos[1] - bridgeStart.right.pos[1],
          startPose.right.pos[2] - bridgeStart.right.pos[2]
        );
        const leftTravel = Math.hypot(
          startPose.left.pos[0] - bridgeStart.left.pos[0],
          startPose.left.pos[1] - bridgeStart.left.pos[1],
          startPose.left.pos[2] - bridgeStart.left.pos[2]
        );
        desiredRight = interpolateArmState(bridgeStart.right, startPose.right, bridgeU, Math.min(0.045, rightTravel * 0.14));
        desiredLeft = interpolateArmState(bridgeStart.left, startPose.left, bridgeU, Math.min(0.045, leftTravel * 0.14));
        const headU = smootherstep(bridgeU);
        desiredHead = {
          pitch: lerp(bridgeStart.head.pitch, startPose.head.pitch, headU),
          yaw: lerp(bridgeStart.head.yaw, startPose.head.yaw, headU),
          roll: lerp(bridgeStart.head.roll, startPose.head.roll, headU)
        };
        desiredSpine = {
          pitch: lerp(bridgeStart.spine.pitch, startPose.spine.pitch, headU),
          yaw: lerp(bridgeStart.spine.yaw, startPose.spine.yaw, headU)
        };
        posFollowRate = 18;
        rotFollowRate = 18;
        fingerFollowRate = 18;
      } else {
        // Fase B: ejecución completa de la seña o letra desde t=0 hasta t=1
        const signProgress = clamp((itemElapsedMs - effectiveBridgeMs) / Math.max(1, effectiveSignMs), 0, 1);
        const sampled = sampleItemPoseAt(item, signProgress);
        desiredRight = sampled.right;
        desiredLeft = sampled.left;
        desiredHead = sampled.head;
        desiredSpine = sampled.spine;
        visemeWeights = sampled.visemeWeights;
        posFollowRate = 14;
        rotFollowRate = 15;
        fingerFollowRate = 15;
      }

      // Micro-mirada natural hacia las manos cuando la seña ocurre a altura media/baja
      if (desiredRight.pos[1] < 1.38 && item.type === 'sign') {
        gazeDownWeight = 0.22;
      }

      if (props.playbackStatus === 'playing' && !itemCompleted && itemElapsedMs >= totalItemMs) {
        itemCompleted = true;
        emit('item-finished');
      }
    }

    // Seguimiento continuo de extremidades con SLERP en muñecas
    smoothFollowArmState(currentRightArm, desiredRight, dt, posFollowRate, rotFollowRate, fingerFollowRate);
    smoothFollowArmState(currentLeftArm, desiredLeft, dt, posFollowRate, rotFollowRate, fingerFollowRate);

    // Seguimiento orgánico con resorte amortiguado para cabeza y torso
    currentHead.pitch = smoothDamp(currentHead.pitch, desiredHead.pitch, headVel, 'pitch', 0.17, dt);
    currentHead.yaw = smoothDamp(currentHead.yaw, desiredHead.yaw, headVel, 'yaw', 0.17, dt);
    currentHead.roll = smoothDamp(currentHead.roll, desiredHead.roll, headVel, 'roll', 0.19, dt);
    currentSpine.pitch = smoothDamp(currentSpine.pitch, desiredSpine.pitch, spineVel, 'pitch', 0.24, dt);
    currentSpine.yaw = smoothDamp(currentSpine.yaw, desiredSpine.yaw, spineVel, 'yaw', 0.24, dt);

    // Sincronización labial acústica real guiada por la envolvente de la voz neuronal femenina
    if (props.voiceEnabled) {
      if (props.voiceSpeaking) {
        const lvl = clamp(props.voiceLevel || 0, 0, 1);
        const cadence = 0.5 + 0.5 * Math.sin(now * 0.019);
        visemeWeights = {
          viseme_aa: lvl * (0.44 + 0.22 * cadence),
          viseme_O: lvl * (0.34 - 0.14 * cadence),
          viseme_E: lvl * 0.22
        };
      } else {
        visemeWeights = {};
      }
    }

    const breathWave = Math.sin(now * 0.0021);
    applyTorsoAndHead(currentHead, currentSpine, breathWave);
    avatarRoot.updateMatrixWorld(true);

    // Copias temporales resueltas contra colisiones del cuerpo y entre ambas manos (sin alterar el smoothing base)
    const safeRightArm = snapshotArmState(currentRightArm);
    const safeLeftArm = snapshotArmState(currentLeftArm);
    resolveAllCollisions(safeRightArm, safeLeftArm);

    solveTwoBoneArmIK('Right', safeRightArm);
    solveTwoBoneArmIK('Left', safeLeftArm);
    applyFacialExpression(expressionKey, visemeWeights, gazeDownWeight, dt);
  }

  renderer.render(scene, camera);
}

function captureBridgeSnapshot(item) {
  bridgeStart = {
    right: snapshotArmState(currentRightArm),
    left: snapshotArmState(currentLeftArm),
    head: { ...currentHead },
    spine: { ...currentSpine }
  };
  // Puentes ligeramente más ágiles entre letras consecutivas del deletreo
  bridgeDurationMs = item?.type === 'letter' ? 210 : 300;
}

function onPointerDown(e) {
  isDragging = true;
  previousPointer = { x: e.clientX, y: e.clientY };
  e.currentTarget.setPointerCapture?.(e.pointerId);
}

function onPointerMove(e) {
  if (!isDragging) return;
  const dx = e.clientX - previousPointer.x;
  const dy = e.clientY - previousPointer.y;
  previousPointer = { x: e.clientX, y: e.clientY };
  activeCameraPreset.value = 'custom';
  targetCamera.azimuth = clamp(targetCamera.azimuth - dx * 0.008, -1.25, 1.25);
  targetCamera.polar = clamp(targetCamera.polar + dy * 0.006, -0.22, 0.45);
}

function onPointerUp(e) {
  isDragging = false;
  e.currentTarget.releasePointerCapture?.(e.pointerId);
}

function onWheel(e) {
  e.preventDefault();
  activeCameraPreset.value = 'custom';
  targetCamera.distance = clamp(targetCamera.distance + e.deltaY * 0.0012, 0.78, 1.85);
}

function onDoubleClick() {
  setCameraPreset('front');
}

// Al iniciar un paso nuevo (o reiniciar desde cero), capturamos puente suave y arrancamos en 0 ms
watch(
  [() => props.currentItem, () => props.itemStepKey],
  ([item]) => {
    itemElapsedMs = 0;
    itemCompleted = false;

    if (item && props.playbackStatus === 'playing') {
      // Si el usuario inicia reproducción durante la bienvenida, enlazamos sin corte
      if (entranceActive) {
        entranceActive = false;
        isEntering.value = false;
      }
      captureBridgeSnapshot(item);
    } else {
      bridgeStart = null;
    }

    if (item?.type === 'letter') {
      if (item.letter === lastLetterCode) {
        doubleLetterOffset = doubleLetterOffset === 0 ? -0.045 : 0;
      } else {
        doubleLetterOffset = 0;
      }
      lastLetterCode = item.letter;
    } else {
      lastLetterCode = '';
      doubleLetterOffset = 0;
    }
  }
);

watch(
  () => props.playbackStatus,
  (nextStatus, prevStatus) => {
    if (nextStatus === 'playing') {
      if (entranceActive) {
        entranceActive = false;
        isEntering.value = false;
      }
      // Si arranca desde idle o finished, asegurar puente limpio y reloj en 0
      if (prevStatus === 'idle' || prevStatus === 'finished') {
        itemElapsedMs = 0;
        itemCompleted = false;
        if (props.currentItem) {
          captureBridgeSnapshot(props.currentItem);
        }
      }
    }
  }
);

onMounted(() => {
  initThreeScene();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId);
  resizeObserver?.disconnect();
  envRenderTarget?.dispose();
  if (renderer) {
    renderer.dispose();
    renderer.domElement?.remove();
  }
});
</script>

<template>
  <div
    ref="stageRef"
    class="avatar-3d-stage"
    :class="{
      'avatar-ready': modelReady,
      'avatar-entering': isEntering,
      'is-fullscreen': isFullscreen,
      'is-pseudo-fullscreen': isPseudoFullscreen
    }"
  >
    <aside
      v-if="isFullscreen && $slots['fullscreen-panel'] && showFsPanel"
      class="fs-side-panel"
      aria-label="Controles de frase y señas en pantalla completa"
    >
      <div class="fs-side-panel-header">
        <span>// MENSAJE Y SEÑAS LSM</span>
        <button
          type="button"
          class="fs-panel-close"
          title="Ocultar panel lateral"
          aria-label="Ocultar panel lateral"
          @click="toggleFsPanel"
        >
          <svg><use href="#i-close"/></svg>
        </button>
      </div>
      <div class="fs-side-panel-body">
        <slot name="fullscreen-panel" />
      </div>
    </aside>

    <div class="fs-stage-main avatar-stage-main">
      <div
        ref="containerRef"
        class="avatar-3d-canvas-host"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @dblclick="onDoubleClick"
        @wheel="onWheel"
      ></div>

      <div v-if="modelLoading" class="avatar-3d-loader">
        <span class="status-dot"></span> Cargando avatar humano 3D…
      </div>
      <div v-else-if="modelError" class="avatar-3d-loader error">
        {{ modelError }}
      </div>

      <div class="avatar-3d-top-hud">
        <div class="stage-top-left">
          <button
            v-if="isFullscreen && $slots['fullscreen-panel']"
            type="button"
            class="cam-pill fs-panel-toggle-btn"
            :class="{ active: showFsPanel }"
            @click="toggleFsPanel"
          >
            <svg><use href="#i-panel"/></svg>
            <span>{{ showFsPanel ? 'Ocultar panel' : 'Escribir frase / Opciones' }}</span>
          </button>
          <span class="avatar-mode-pill">
            <span class="status-dot" :class="{ muted: playbackStatus !== 'playing' && !isEntering }"></span>
            {{ activeBadge.mode }}
          </span>
        </div>
        <div class="avatar-cam-presets" role="group" aria-label="Ángulo de cámara y pantalla completa 3D">
          <button
            v-for="(preset, key) in CAMERA_PRESETS"
            :key="key"
            type="button"
            class="cam-pill"
            :class="{ active: activeCameraPreset === key }"
            @click="setCameraPreset(key)"
          >
            {{ preset.label }}
          </button>
          <button
            v-if="ttsSupported"
            type="button"
            class="cam-pill voice-hud-btn"
            :class="{ active: voiceEnabled, speaking: voiceEnabled && voiceSpeaking }"
            :aria-pressed="voiceEnabled ? 'true' : 'false'"
            :title="voiceEnabled ? 'Voz neuronal activada (pulsa para silenciar)' : 'Activar voz neuronal femenina'"
            @click="emit('toggle-voice')"
          >
            <svg><use :href="voiceEnabled ? '#i-volume' : '#i-volume-off'"/></svg>
            <span>{{ voiceEnabled ? voiceStatusLabel : 'Sin voz' }}</span>
          </button>
          <button
            type="button"
            class="cam-pill fullscreen-3d-btn"
            :class="{ active: isFullscreen }"
            :aria-label="isFullscreen ? 'Salir de pantalla completa' : 'Ver avatar 3D en pantalla completa'"
            :title="isFullscreen ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa (F)'"
            @click="toggleFullscreen"
          >
            <svg><use :href="isFullscreen ? '#i-minimize' : '#i-maximize'"/></svg>
            <span>{{ isFullscreen ? 'Salir' : 'Pantalla completa' }}</span>
          </button>
        </div>
      </div>

      <div class="avatar-3d-bottom-hud">
        <div class="avatar-sign-caption">
          <strong>{{ activeBadge.title }}</strong>
          <span>{{ activeBadge.detail }}</span>
        </div>
        <div class="avatar-hud-right-group">
          <div v-if="isFullscreen" class="fullscreen-stage-actions">
            <button
              type="button"
              class="fs-hud-btn primary-fs"
              :disabled="!canPlay"
              @click="emit('toggle-play')"
            >
              <svg><use :href="playbackStatus === 'playing' ? '#i-pause' : '#i-play'"/></svg>
              {{ playLabel }}
            </button>
            <button
              type="button"
              class="fs-hud-btn"
              :disabled="!hasQueue"
              title="Repetir frase desde el inicio"
              @click="emit('replay')"
            >
              <svg><use href="#i-refresh"/></svg> Repetir
            </button>
          </div>
          <span class="avatar-expression-pill">
            Expresión: {{ activeBadge.expression }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

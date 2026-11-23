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

const props = defineProps({
  currentItem: {
    type: Object,
    default: null
  },
  isPlaying: {
    type: Boolean,
    default: false
  },
  playbackSpeed: {
    type: Number,
    default: 1
  },
  itemStepKey: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['item-finished', 'progress']);

const containerRef = ref(null);
const modelLoading = ref(true);
const modelError = ref('');
const activeCameraPreset = ref('front');

const CAMERA_PRESETS = {
  front: { azimuth: 0, polar: 0.04, distance: 1.24, targetX: 0, targetY: 1.43, label: 'Frente' },
  iso: { azimuth: -0.36, polar: 0.08, distance: 1.28, targetX: -0.02, targetY: 1.43, label: 'Diagonal 3D' },
  hands: { azimuth: -0.1, polar: 0.03, distance: 0.96, targetX: -0.05, targetY: 1.40, label: 'Acercar manos' },
  profile: { azimuth: -0.85, polar: 0.06, distance: 1.32, targetX: -0.02, targetY: 1.43, label: 'Perfil' }
};

// Recetas de expresiones faciales ARKit para gramática no manual de la LSM
const EXPRESSION_PRESETS = {
  neutral: {
    mouthSmileLeft: 0.14,
    mouthSmileRight: 0.14,
    browInnerUp: 0.05
  },
  happy: {
    mouthSmileLeft: 0.56,
    mouthSmileRight: 0.56,
    cheekSquintLeft: 0.25,
    cheekSquintRight: 0.25,
    browInnerUp: 0.14,
    browOuterUpLeft: 0.12,
    browOuterUpRight: 0.12
  },
  warm: {
    mouthSmileLeft: 0.34,
    mouthSmileRight: 0.34,
    cheekSquintLeft: 0.12,
    cheekSquintRight: 0.12,
    browInnerUp: 0.12
  },
  question: {
    browInnerUp: 0.68,
    browOuterUpLeft: 0.56,
    browOuterUpRight: 0.56,
    eyeWideLeft: 0.34,
    eyeWideRight: 0.34,
    mouthSmileLeft: 0.08,
    mouthSmileRight: 0.08
  },
  negative: {
    browDownLeft: 0.58,
    browDownRight: 0.58,
    mouthFrownLeft: 0.44,
    mouthFrownRight: 0.44,
    mouthPressLeft: 0.28,
    mouthPressRight: 0.28
  },
  sorry: {
    browInnerUp: 0.72,
    mouthFrownLeft: 0.38,
    mouthFrownRight: 0.38,
    eyeSquintLeft: 0.15,
    eyeSquintRight: 0.15
  }
};

const ALL_EXPRESSION_KEYS = [
  'mouthSmileLeft', 'mouthSmileRight', 'cheekSquintLeft', 'cheekSquintRight',
  'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'browDownLeft', 'browDownRight',
  'eyeWideLeft', 'eyeWideRight', 'eyeSquintLeft', 'eyeSquintRight',
  'mouthFrownLeft', 'mouthFrownRight', 'mouthPressLeft', 'mouthPressRight',
  'eyeBlinkLeft', 'eyeBlinkRight',
  'viseme_sil', 'viseme_PP', 'viseme_FF', 'viseme_TH', 'viseme_DD', 'viseme_kk',
  'viseme_CH', 'viseme_SS', 'viseme_nn', 'viseme_RR', 'viseme_aa', 'viseme_E',
  'viseme_I', 'viseme_O', 'viseme_U'
];

const degToRad = deg => (deg * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const activeBadge = computed(() => {
  if (!props.currentItem) {
    return {
      mode: 'En espera',
      title: 'Avatar listo en LSM',
      detail: 'Escribe o dicta una frase para verla animada en 3D',
      expression: 'Neutra'
    };
  }
  if (props.currentItem.type === 'letter') {
    return {
      mode: `Deletreo 3D · ${props.currentItem.letterIndex + 1}/${props.currentItem.letterTotal}`,
      title: `Letra ${props.currentItem.letter}`,
      detail: `Deletreando “${props.currentItem.parentWord}”`,
      expression: props.currentItem.expressionLabel || 'Deletreo claro'
    };
  }
  return {
    mode: props.currentItem.twoHands ? 'Seña LSM · 2 manos' : 'Seña LSM',
    title: props.currentItem.label,
    detail: props.currentItem.description,
    expression: props.currentItem.expressionLabel || 'Neutra'
  };
});

const targetCamera = { ...CAMERA_PRESETS.front };
const currentCamera = { ...CAMERA_PRESETS.front };

let scene = null;
let camera = null;
let renderer = null;
let envRenderTarget = null;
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

// Estado interpolado continuo de brazos, manos, cabeza, torso y rostro
function cloneArmPose(src) {
  const hs = typeof src.handshape === 'string' ? HANDSHAPES[src.handshape] || HANDSHAPES.relaxed : src.handshape;
  return {
    pos: [...src.pos],
    elbow: [...src.elbow],
    fingerDir: [...src.fingerDir],
    palmDir: [...src.palmDir],
    handshape: {
      thumb: [...hs.thumb],
      index: [...hs.index],
      middle: [...hs.middle],
      ring: [...hs.ring],
      pinky: [...hs.pinky]
    }
  };
}

let currentRightArm = cloneArmPose(REST_RIGHT_ARM);
let currentLeftArm = cloneArmPose(REST_LEFT_ARM);
let currentHead = { pitch: 0, yaw: 0, roll: 0 };
let currentSpine = { pitch: 0, yaw: 0 };
const currentMorphs = Object.fromEntries(ALL_EXPRESSION_KEYS.map(k => [k, 0]));

// Control de tiempos del elemento actual
let itemElapsedMs = 0;
let itemCompleted = false;
let lastFrameTime = 0;
let lastLetterCode = '';
let doubleLetterOffset = 0;

// Parpadeo natural automático
let nextBlinkAt = 2.6;
let blinkPhase = 0;
let idleClock = 0;

// Vectores temporales reutilizables para evitar allocaciones por frame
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
const _euler = new THREE.Euler();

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

function lerpVec3Array(cur, tgt, factor) {
  cur[0] = lerp(cur[0], tgt[0], factor);
  cur[1] = lerp(cur[1], tgt[1], factor);
  cur[2] = lerp(cur[2], tgt[2], factor);
}

function lerpHandshape(cur, tgt, factor) {
  for (const key of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    for (let i = 0; i < 4; i++) {
      cur[key][i] = lerp(cur[key][i], tgt[key][i], factor);
    }
  }
}

function lerpArmPose(cur, tgt, factor) {
  lerpVec3Array(cur.pos, tgt.pos, factor);
  lerpVec3Array(cur.elbow, tgt.elbow, factor);
  lerpVec3Array(cur.fingerDir, tgt.fingerDir, factor);
  lerpVec3Array(cur.palmDir, tgt.palmDir, factor);
  lerpHandshape(cur.handshape, tgt.handshape, factor);
}

function resolveHandshape(hs) {
  if (!hs) return HANDSHAPES.relaxed;
  return typeof hs === 'string' ? HANDSHAPES[hs] || HANDSHAPES.relaxed : hs;
}

function sampleArmBetween(armA, armB, alpha) {
  const a = armA || REST_LEFT_ARM;
  const b = armB || REST_LEFT_ARM;
  const hsA = resolveHandshape(a.handshape);
  const hsB = resolveHandshape(b.handshape);
  const hs = {};
  for (const key of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
    hs[key] = [
      lerp(hsA[key][0], hsB[key][0], alpha),
      lerp(hsA[key][1], hsB[key][1], alpha),
      lerp(hsA[key][2], hsB[key][2], alpha),
      lerp(hsA[key][3], hsB[key][3], alpha)
    ];
  }
  return {
    pos: [lerp(a.pos[0], b.pos[0], alpha), lerp(a.pos[1], b.pos[1], alpha), lerp(a.pos[2], b.pos[2], alpha)],
    elbow: [lerp(a.elbow[0], b.elbow[0], alpha), lerp(a.elbow[1], b.elbow[1], alpha), lerp(a.elbow[2], b.elbow[2], alpha)],
    fingerDir: [
      lerp(a.fingerDir[0], b.fingerDir[0], alpha),
      lerp(a.fingerDir[1], b.fingerDir[1], alpha),
      lerp(a.fingerDir[2], b.fingerDir[2], alpha)
    ],
    palmDir: [
      lerp(a.palmDir[0], b.palmDir[0], alpha),
      lerp(a.palmDir[1], b.palmDir[1], alpha),
      lerp(a.palmDir[2], b.palmDir[2], alpha)
    ],
    handshape: hs
  };
}

function sampleSignKeyframes(sign, progress) {
  const kfs = sign.keyframes;
  if (!kfs || !kfs.length) {
    return {
      right: cloneArmPose(REST_RIGHT_ARM),
      left: cloneArmPose(REST_LEFT_ARM),
      head: { pitch: 0, yaw: 0, roll: 0 },
      spine: { pitch: 0, yaw: 0 },
      viseme: 'viseme_sil'
    };
  }
  const t = clamp(progress, 0, 1);
  let idx = 0;
  while (idx < kfs.length - 2 && t > kfs[idx + 1].t) {
    idx++;
  }
  const k0 = kfs[idx];
  const k1 = kfs[Math.min(idx + 1, kfs.length - 1)];
  const span = Math.max(0.0001, k1.t - k0.t);
  const localAlpha = easeInOutCubic(clamp((t - k0.t) / span, 0, 1));

  const right = sampleArmBetween(k0.right || REST_RIGHT_ARM, k1.right || REST_RIGHT_ARM, localAlpha);
  const left = sign.twoHands
    ? sampleArmBetween(k0.left || REST_LEFT_ARM, k1.left || REST_LEFT_ARM, localAlpha)
    : cloneArmPose(REST_LEFT_ARM);

  const h0 = k0.head || { pitch: 0, yaw: 0, roll: 0 };
  const h1 = k1.head || { pitch: 0, yaw: 0, roll: 0 };
  const s0 = k0.spine || { pitch: 0, yaw: 0 };
  const s1 = k1.spine || { pitch: 0, yaw: 0 };

  return {
    right,
    left,
    head: {
      pitch: lerp(h0.pitch, h1.pitch, localAlpha),
      yaw: lerp(h0.yaw, h1.yaw, localAlpha),
      roll: lerp(h0.roll, h1.roll, localAlpha)
    },
    spine: {
      pitch: lerp(s0.pitch, s1.pitch, localAlpha),
      yaw: lerp(s0.yaw, s1.yaw, localAlpha)
    },
    viseme: localAlpha < 0.5 ? k0.viseme || 'viseme_sil' : k1.viseme || 'viseme_sil'
  };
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

/**
 * Cinemática inversa analítica de 2 huesos (brazo + antebrazo) en espacio mundo
 * con pronación natural del antebrazo y orientación exacta de la palma.
 */
function solveTwoBoneArmIK(side, armPose) {
  const shoulderBone = bonesByName[`${side}Shoulder`];
  const armBone = bonesByName[`${side}Arm`];
  const foreArmBone = bonesByName[`${side}ForeArm`];
  const handBone = bonesByName[`${side}Hand`];
  if (!armBone || !foreArmBone || !handBone) return;

  // Elevación sutil y natural de clavícula cuando la mano sube por encima del pecho
  if (shoulderBone && restLocalQuats[`${side}Shoulder`]) {
    const liftFactor = clamp((armPose.pos[1] - 1.38) / 0.28, 0, 1);
    const liftAngle = degToRad(liftFactor * 11) * (side === 'Right' ? -1 : 1);
    _euler.set(0, 0, liftAngle, 'XYZ');
    _qLocal.setFromEuler(_euler);
    shoulderBone.quaternion.copy(restLocalQuats[`${side}Shoulder`]).multiply(_qLocal);
    shoulderBone.updateMatrixWorld(true);
  }

  armBone.parent.updateMatrixWorld(true);
  armBone.getWorldPosition(_vS);
  _vT.set(armPose.pos[0], armPose.pos[1], armPose.pos[2]);
  _vP.set(armPose.elbow[0], armPose.elbow[1], armPose.elbow[2]);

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

  // Plano de flexión definido por el vector guía del codo (pole vector)
  _vBend.subVectors(_vP, _vS);
  _vBend.addScaledVector(_vDir, -_vBend.dot(_vDir));
  if (_vBend.lengthSq() < 1e-6) {
    _vBend.set(side === 'Right' ? -1 : 1, -1, -0.3).normalize();
    _vBend.addScaledVector(_vDir, -_vBend.dot(_vDir));
  }
  _vBend.normalize();

  // Ley de cosenos para ubicar el codo anatómico
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _vElbow
    .copy(_vS)
    .addScaledVector(_vDir, L1 * cosA)
    .addScaledVector(_vBend, L1 * sinA);

  _vU1.subVectors(_vElbow, _vS).normalize();
  _vU2.subVectors(_vT, _vElbow).normalize();

  // Eje +Z natural hacia adentro de la articulación (verificado en glTF Ready Player Me)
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

  // 1. Orientar brazo superior (Arm)
  buildBasisQuaternion(_vU1, _vHinge, _qTargetWorld);
  armBone.parent.getWorldQuaternion(_qParentWorld);
  armBone.quaternion.copy(_qParentWorld.invert()).multiply(_qTargetWorld);
  armBone.updateMatrixWorld(true);

  // 2. Orientar antebrazo (ForeArm) con pronación suave hacia la palma objetivo
  _vPalm.set(armPose.palmDir[0], armPose.palmDir[1], armPose.palmDir[2]).normalize();
  _vFallback.copy(_vHinge).multiplyScalar(0.58).addScaledVector(_vPalm, 0.42);
  if (_vFallback.lengthSq() < 0.01) _vFallback.copy(_vHinge);
  buildBasisQuaternion(_vU2, _vFallback, _qTargetWorld);
  armBone.getWorldQuaternion(_qParentWorld);
  foreArmBone.quaternion.copy(_qParentWorld.invert()).multiply(_qTargetWorld);
  foreArmBone.updateMatrixWorld(true);

  // 3. Orientar mano (Hand) exactamente a fingerDir (+Y) y palmDir (+Z)
  _vFinger.set(armPose.fingerDir[0], armPose.fingerDir[1], armPose.fingerDir[2]).normalize();
  buildBasisQuaternion(_vFinger, _vPalm, _qTargetWorld);
  foreArmBone.getWorldQuaternion(_qParentWorld);
  handBone.quaternion.copy(_qParentWorld.invert()).multiply(_qTargetWorld);
  handBone.updateMatrixWorld(true);

  // 4. Articular los 5 dedos de esa mano
  applyHandshapeToBones(side, armPose.handshape);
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

  // Pulgar: [flex1, abductZ1, flex2, flex3]
  const th = hs.thumb || [10, -10, 10, 8];
  setLocalDelta(`${side}HandThumb1`, th[0], 0, th[1] * spreadSign);
  setLocalDelta(`${side}HandThumb2`, th[2], 0, 0);
  setLocalDelta(`${side}HandThumb3`, th[3], 0, 0);

  // Índice, Medio, Anular, Meñique: [curl1, curl2, curl3, spread]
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

  setDelta('Spine1', spineTarget.pitch * 0.4 + breathWave * 1.1, spineTarget.yaw * 0.4, 0);
  setDelta('Spine2', spineTarget.pitch * 0.6 - breathWave * 0.8, spineTarget.yaw * 0.6, 0);
  setDelta('Neck', headTarget.pitch * 0.35, headTarget.yaw * 0.35, headTarget.roll * 0.35);
  setDelta('Head', headTarget.pitch * 0.65, headTarget.yaw * 0.65, headTarget.roll * 0.65);
}

function applyFacialExpression(expressionKey, visemeKey, dt, isActive) {
  const preset = EXPRESSION_PRESETS[expressionKey] || EXPRESSION_PRESETS.neutral;

  // Parpadeo natural cada 3.2 - 5.4 s
  idleClock += dt;
  if (idleClock >= nextBlinkAt) {
    blinkPhase += dt * 7.5;
    if (blinkPhase >= Math.PI) {
      blinkPhase = 0;
      nextBlinkAt = idleClock + 3.2 + Math.random() * 2.2;
    }
  }
  const blinkVal = blinkPhase > 0 ? Math.sin(blinkPhase) : 0;

  const morphFactor = Math.min(1, dt * 8.5);
  for (const key of ALL_EXPRESSION_KEYS) {
    let targetVal = preset[key] || 0;
    if (key === 'eyeBlinkLeft' || key === 'eyeBlinkRight') {
      targetVal = blinkVal;
    } else if (key.startsWith('viseme_')) {
      targetVal = isActive && key === visemeKey && key !== 'viseme_sil' ? 0.34 : 0;
    }
    currentMorphs[key] = lerp(currentMorphs[key], targetVal, morphFactor);
  }

  for (const mesh of morphMeshes) {
    const dict = mesh.morphTargetDictionary;
    const infl = mesh.morphTargetInfluences;
    if (!dict || !infl) continue;
    for (const [key, val] of Object.entries(currentMorphs)) {
      const idx = dict[key];
      if (idx !== undefined) {
        infl[idx] = val;
      }
    }
  }
}

function addStudioBackdrop() {
  const ringGeo = new THREE.RingGeometry(0.46, 0.485, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x9bc7a8,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  scene.add(ring);
}

function initThreeScene() {
  const container = containerRef.value;
  if (!container) return;

  scene = new THREE.Scene();

  const width = container.clientWidth || 460;
  const height = container.clientHeight || 400;

  camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);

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

  // Iluminación suave de estudio tipo retrato para destacar manos y expresiones faciales
  const hemiLight = new THREE.HemisphereLight(0xfff7f0, 0x163128, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.95);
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

  const fillLight = new THREE.DirectionalLight(0xbbe3cc, 0.65);
  fillLight.position.set(-2.4, 1.8, 1.6);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xd9f7df, 1.15);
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

      scene.add(avatarRoot);
      avatarRoot.updateMatrixWorld(true);

      // Medir longitudes exactas de ambos brazos en el modelo cargado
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

      // Aplicar postura inicial de reposo de inmediato (sin T-pose)
      solveTwoBoneArmIK('Right', currentRightArm);
      solveTwoBoneArmIK('Left', currentLeftArm);

      modelLoading.value = false;
    },
    undefined,
    () => {
      modelLoading.value = false;
      modelError.value = 'No se pudo cargar el modelo 3D del avatar humano.';
    }
  );

  resizeObserver = new ResizeObserver(() => {
    if (!container || !renderer || !camera) return;
    const w = container.clientWidth || 460;
    const h = container.clientHeight || 400;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  lastFrameTime = performance.now();
  animate(lastFrameTime);
}

function animate(now) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
  lastFrameTime = now;

  // Cámara suave
  const camFactor = Math.min(1, dt * 7);
  currentCamera.azimuth = lerp(currentCamera.azimuth, targetCamera.azimuth, camFactor);
  currentCamera.polar = lerp(currentCamera.polar, targetCamera.polar, camFactor);
  currentCamera.distance = lerp(currentCamera.distance, targetCamera.distance, camFactor);
  currentCamera.targetX = lerp(currentCamera.targetX, targetCamera.targetX, camFactor);
  currentCamera.targetY = lerp(currentCamera.targetY, targetCamera.targetY, camFactor);

  const cosP = Math.cos(currentCamera.polar);
  camera.position.set(
    currentCamera.targetX + currentCamera.distance * Math.sin(currentCamera.azimuth) * cosP,
    currentCamera.targetY + currentCamera.distance * Math.sin(currentCamera.polar),
    0.12 + currentCamera.distance * Math.cos(currentCamera.azimuth) * cosP
  );
  camera.lookAt(currentCamera.targetX, currentCamera.targetY, 0.04);

  if (avatarRoot) {
    let targetRight = REST_RIGHT_ARM;
    let targetLeft = REST_LEFT_ARM;
    let targetHead = { pitch: Math.sin(now * 0.0009) * 1.4, yaw: Math.sin(now * 0.0006) * 2.2, roll: 0 };
    let targetSpine = { pitch: 0, yaw: 0 };
    let expressionKey = 'neutral';
    let visemeKey = 'viseme_sil';
    let isActiveItem = false;

    const item = props.currentItem;
    if (item) {
      isActiveItem = true;
      const baseDuration = item.durationMs || 1200;
      const effectiveDuration = baseDuration / Math.max(0.4, props.playbackSpeed);

      if (props.isPlaying) {
        itemElapsedMs += dt * 1000;
      } else {
        // En pausa o vista previa individual, mantiene el punto central expresivo
        itemElapsedMs = Math.min(effectiveDuration * 0.58, itemElapsedMs + dt * 1000);
      }

      const progress = clamp(itemElapsedMs / effectiveDuration, 0, 1);
      emit('progress', progress);

      expressionKey = item.expression || 'neutral';

      if (item.type === 'sign' && LSM_SIGNS[item.signId]) {
        const sampled = sampleSignKeyframes(LSM_SIGNS[item.signId], progress);
        targetRight = sampled.right;
        targetLeft = sampled.left;
        targetHead = sampled.head;
        targetSpine = sampled.spine;
        visemeKey = sampled.viseme;
      } else if (item.type === 'letter' && item.letterData) {
        const motionPhase = props.isPlaying ? progress : (now * 0.0009) % 1;
        const arm = letterPoseToArmTarget(item.letterData, motionPhase, doubleLetterOffset);
        targetRight = {
          ...arm,
          handshape: letterPoseToAvatarHandshape(item.letterData)
        };
        targetLeft = REST_LEFT_ARM;
        targetHead = {
          pitch: expressionKey === 'question' ? 4 : 1,
          yaw: -3,
          roll: expressionKey === 'question' ? 4 : 0
        };
        targetSpine = { pitch: 1, yaw: 0 };
      }

      if (props.isPlaying && !itemCompleted && itemElapsedMs >= effectiveDuration) {
        itemCompleted = true;
        emit('item-finished');
      }
    }

    // Suavizado continuo (evita saltos al pasar de una seña a otra o al deletreo 3D)
    const poseFactor = Math.min(1, dt * (props.isPlaying ? 10.5 : 8.5));
    lerpArmPose(currentRightArm, { ...targetRight, handshape: resolveHandshape(targetRight.handshape) }, poseFactor);
    lerpArmPose(currentLeftArm, { ...targetLeft, handshape: resolveHandshape(targetLeft.handshape) }, poseFactor);

    currentHead.pitch = lerp(currentHead.pitch, targetHead.pitch, poseFactor);
    currentHead.yaw = lerp(currentHead.yaw, targetHead.yaw, poseFactor);
    currentHead.roll = lerp(currentHead.roll, targetHead.roll, poseFactor);
    currentSpine.pitch = lerp(currentSpine.pitch, targetSpine.pitch, poseFactor);
    currentSpine.yaw = lerp(currentSpine.yaw, targetSpine.yaw, poseFactor);

    const breathWave = Math.sin(now * 0.0021);
    applyTorsoAndHead(currentHead, currentSpine, breathWave);
    avatarRoot.updateMatrixWorld(true);

    solveTwoBoneArmIK('Right', currentRightArm);
    solveTwoBoneArmIK('Left', currentLeftArm);
    applyFacialExpression(expressionKey, visemeKey, dt, isActiveItem && props.isPlaying);
  }

  renderer.render(scene, camera);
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

watch(
  [() => props.currentItem, () => props.itemStepKey],
  ([item]) => {
    itemElapsedMs = 0;
    itemCompleted = false;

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
  <div class="avatar-3d-stage">
    <div
      ref="containerRef"
      class="avatar-3d-canvas-host"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    ></div>

    <div v-if="modelLoading" class="avatar-3d-loader">
      <span class="status-dot"></span> Cargando avatar humano 3D…
    </div>
    <div v-else-if="modelError" class="avatar-3d-loader error">
      {{ modelError }}
    </div>

    <div class="avatar-3d-top-hud">
      <span class="avatar-mode-pill">
        <span class="status-dot" :class="{ muted: !isPlaying }"></span>
        {{ activeBadge.mode }}
      </span>
      <div class="avatar-cam-presets" role="group" aria-label="Ángulo de cámara 3D">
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
      </div>
    </div>

    <div class="avatar-3d-bottom-hud">
      <div class="avatar-sign-caption">
        <strong>{{ activeBadge.title }}</strong>
        <span>{{ activeBadge.detail }}</span>
      </div>
      <span class="avatar-expression-pill">
        Expresión: {{ activeBadge.expression }}
      </span>
    </div>
  </div>
</template>

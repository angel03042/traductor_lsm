<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const props = defineProps({
  letterData: {
    type: Object,
    required: true
  },
  activeFinger: {
    type: String,
    default: ''
  },
  hideLetterBadge: {
    type: Boolean,
    default: false
  },
  lockCamera: {
    type: Boolean,
    default: false
  },
  transitionMs: {
    type: Number,
    default: 460
  },
  stepKey: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['select-finger']);

const containerRef = ref(null);
const activeCameraPreset = ref('front');
const autoRotate = ref(false);
const finishMode = ref('skin'); // 'skin' (piel humana sombreada) | 'sculpt' (arcilla de estudio)
const modelLoading = ref(true);

const CAMERA_PRESETS = {
  front: { azimuth: 0, polar: 0.08, distance: 4.45, label: 'Frente' },
  iso: { azimuth: -0.52, polar: 0.18, distance: 4.5, label: 'Diagonal 3D' },
  profile: { azimuth: -1.25, polar: 0.08, distance: 4.55, label: 'Perfil' },
  top: { azimuth: -0.25, polar: 0.85, distance: 4.75, label: 'Superior' },
  back: { azimuth: Math.PI, polar: 0.12, distance: 4.45, label: 'Dorso' }
};

const BONE_HIERARCHY = [
  ['wrist', 'thumb-metacarpal'],
  ['thumb-metacarpal', 'thumb-phalanx-proximal'],
  ['thumb-phalanx-proximal', 'thumb-phalanx-distal'],
  ['thumb-phalanx-distal', 'thumb-tip'],
  ['wrist', 'index-finger-metacarpal'],
  ['index-finger-metacarpal', 'index-finger-phalanx-proximal'],
  ['index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate'],
  ['index-finger-phalanx-intermediate', 'index-finger-phalanx-distal'],
  ['index-finger-phalanx-distal', 'index-finger-tip'],
  ['wrist', 'middle-finger-metacarpal'],
  ['middle-finger-metacarpal', 'middle-finger-phalanx-proximal'],
  ['middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate'],
  ['middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal'],
  ['middle-finger-phalanx-distal', 'middle-finger-tip'],
  ['wrist', 'ring-finger-metacarpal'],
  ['ring-finger-metacarpal', 'ring-finger-phalanx-proximal'],
  ['ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate'],
  ['ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal'],
  ['ring-finger-phalanx-distal', 'ring-finger-tip'],
  ['wrist', 'pinky-finger-metacarpal'],
  ['pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal'],
  ['pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate'],
  ['pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal'],
  ['pinky-finger-phalanx-distal', 'pinky-finger-tip']
];

const FINGER_BONE_INDICES = {
  thumb: [1, 2, 3, 4],
  index: [6, 7, 8, 9],
  middle: [11, 12, 13, 14],
  ring: [16, 17, 18, 19],
  pinky: [21, 22, 23, 24]
};

const DISTAL_TIP_BONE_INDICES = [3, 4, 8, 9, 13, 14, 18, 19, 23, 24];

const degToRad = deg => (deg * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;

const targetCamera = {
  azimuth: CAMERA_PRESETS.front.azimuth,
  polar: CAMERA_PRESETS.front.polar,
  distance: CAMERA_PRESETS.front.distance
};
const currentCamera = {
  azimuth: CAMERA_PRESETS.front.azimuth,
  polar: CAMERA_PRESETS.front.polar,
  distance: CAMERA_PRESETS.front.distance
};

let scene = null;
let camera = null;
let renderer = null;
let envRenderTarget = null;
let bumpTexture = null;
let animationFrameId = 0;
let resizeObserver = null;
let rigPivotGroup = null;
let motionTrailGroup = null;
let motionCurve = null;
let motionPulseBead = null;
let handSkinnedMesh = null;
let handMaterial = null;
let nailMaterial = null;
let wristCapMaterial = null;
let bakedVertexAO = null;
let bakedPalmFactor = null;
const bonesByName = {};
const restQuaternions = {};
const startBoneQuats = {};
const targetBoneQuats = {};

let isDragging = false;
let pointerDownPos = { x: 0, y: 0 };
let previousPointerPos = { x: 0, y: 0 };

const startWrist = [0, 0, 0];
const currentWrist = [0, 0, 0];
let poseTransitionProgress = 1;
let isDoubleLetterPulse = false;
let lastLetterCode = '';
let lastFrameTimestamp = 0;

// Curva cúbica suave (easeInOutCubic) para transiciones humanas sin tirones entre letras
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const pose3d = computed(() => {
  return (
    props.letterData?.pose3d || {
      wrist: [0, 0, 0],
      thumb: { mX: 0, mY: 0, mZ: 0, pX: 0, dX: 0 },
      index: { curl: [0, 0, 0], spread: 0 },
      middle: { curl: [0, 0, 0], spread: 0 },
      ring: { curl: [0, 0, 0], spread: 0 },
      pinky: { curl: [0, 0, 0], spread: 0 },
      motion: 'none'
    }
  );
});

function setCameraPreset(presetKey) {
  const preset = CAMERA_PRESETS[presetKey];
  if (!preset) return;
  autoRotate.value = false;
  activeCameraPreset.value = presetKey;
  targetCamera.azimuth = preset.azimuth;
  targetCamera.polar = preset.polar;
  targetCamera.distance = preset.distance;
}

function toggleAutoRotate() {
  autoRotate.value = !autoRotate.value;
  if (autoRotate.value) {
    activeCameraPreset.value = 'custom';
  }
}

function toggleFinishMode() {
  finishMode.value = finishMode.value === 'skin' ? 'sculpt' : 'skin';
  updateMeshAppearance();
}

function createMicroGrainTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const d = imgData.data;

  for (let i = 0; i < d.length; i += 4) {
    const noise = 122 + Math.floor((Math.random() - 0.5) * 28);
    d[i] = noise;
    d[i + 1] = noise;
    d[i + 2] = noise;
    d[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/**
 * Calcula Oclusión Ambiental geométrica real (AO) por vértice sobre la malla de reposo:
 * oscurece automáticamente los pliegues entre dedos, el hueco de la palma y el surco del pulgar
 * para que cada volumen 3D se distinga con claridad profesional.
 */
function bakeGeometricVertexShading(geometry) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const count = pos.count;

  const ao = new Float32Array(count);
  const palmFactor = new Float32Array(count);
  const radius = 0.026;
  const radiusSq = radius * radius;

  for (let i = 0; i < count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    // En el GLB en reposo, -X es la cara palmar y +X es el dorso de la mano
    palmFactor[i] = Math.max(0, Math.min(1, (-nx + 0.35) / 1.35));

    let occlusion = 0;
    for (let j = 0; j < count; j++) {
      if (i === j) continue;
      const dx = pos.getX(j) - px;
      const dy = pos.getY(j) - py;
      const dz = pos.getZ(j) - pz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > radiusSq || dSq < 1e-8) continue;

      const dist = Math.sqrt(dSq);
      const dot = (dx * nx + dy * ny + dz * nz) / dist;
      if (dot > 0.14) {
        occlusion += dot * (1 - dist / radius);
      }
    }
    ao[i] = Math.min(1, occlusion / 14.5);
  }

  bakedVertexAO = ao;
  bakedPalmFactor = palmFactor;
}

function attachAnatomicalDetails() {
  nailMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf7dfd4,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.15
  });

  const nailSpecs = [
    { bone: 'thumb-phalanx-distal', pos: [0, 0.0056, -0.0095], scale: [0.0052, 0.0012, 0.0062], rotX: 6 },
    { bone: 'index-finger-phalanx-distal', pos: [0, 0.0062, -0.0074], scale: [0.0042, 0.001, 0.0052], rotX: 6 },
    { bone: 'middle-finger-phalanx-distal', pos: [0, 0.0062, -0.0078], scale: [0.0044, 0.001, 0.0055], rotX: 6 },
    { bone: 'ring-finger-phalanx-distal', pos: [0, 0.006, -0.0075], scale: [0.0041, 0.001, 0.0052], rotX: 6 },
    { bone: 'pinky-finger-phalanx-distal', pos: [0, 0.0056, -0.007], scale: [0.0036, 0.0009, 0.0046], rotX: 6 }
  ];

  const nailUnitGeo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);

  for (const spec of nailSpecs) {
    const bone = bonesByName[spec.bone];
    if (!bone) continue;
    const nail = new THREE.Mesh(nailUnitGeo, nailMaterial);
    nail.position.set(...spec.pos);
    nail.scale.set(...spec.scale);
    nail.rotation.x = degToRad(spec.rotX);
    nail.castShadow = true;
    nail.receiveShadow = true;
    bone.add(nail);
  }

  const wristBone = bonesByName.wrist;
  if (wristBone) {
    wristCapMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e4437,
      roughness: 0.65,
      metalness: 0.08
    });
    const capGeo = new THREE.CylinderGeometry(1, 0.94, 0.007, 28);
    const wristCap = new THREE.Mesh(capGeo, wristCapMaterial);
    wristCap.rotation.x = Math.PI / 2;
    wristCap.scale.set(0.0252, 1, 0.0102);
    wristCap.position.set(0.001, -0.0087, 0.021);
    wristCap.receiveShadow = true;
    wristBone.add(wristCap);
  }
}

/**
 * Aplica color orgánico rico con sombreado anatómico (palma vs dorso, oclusión en pliegues
 * y separación visual clara entre dedos) tanto en modo Piel como en modo Escultura.
 */
function updateMeshAppearance() {
  if (!handSkinnedMesh || !handMaterial) return;

  const isSkin = finishMode.value === 'skin';

  // Paleta rica con contraste real entre dorso, palma, pliegues y yemas
  const dorsalColor = new THREE.Color(isSkin ? 0xd99b78 : 0xc1cbc5);
  const palmColor = new THREE.Color(isSkin ? 0xecbba0 : 0xdbe3de);
  const creviceShadowColor = new THREE.Color(isSkin ? 0x8f4e37 : 0x5d6e65);
  const tipBlushColor = new THREE.Color(isSkin ? 0xd8886e : 0xb2bfb7);
  const wristShadeColor = new THREE.Color(isSkin ? 0xb57557 : 0x8d9b93);
  const highlightColor = new THREE.Color(isSkin ? 0x7be0a2 : 0x8be6ae);

  handMaterial.roughness = isSkin ? 0.54 : 0.46;
  handMaterial.metalness = isSkin ? 0.02 : 0.06;
  handMaterial.bumpScale = isSkin ? 0.00065 : 0.0008;
  handMaterial.sheen = isSkin ? 0.45 : 0.18;
  handMaterial.sheenColor.setHex(isSkin ? 0xffc6aa : 0xeff7f2);
  handMaterial.envMapIntensity = isSkin ? 0.36 : 0.45;

  if (nailMaterial) {
    nailMaterial.color.setHex(isSkin ? 0xf8e2d8 : 0xe6eeea);
    nailMaterial.roughness = isSkin ? 0.16 : 0.25;
    nailMaterial.clearcoat = isSkin ? 0.95 : 0.7;
  }
  if (wristCapMaterial) {
    wristCapMaterial.color.setHex(isSkin ? 0x1d4336 : 0x264b3e);
  }

  const geo = handSkinnedMesh.geometry;
  const posAttr = geo.attributes.position;
  const skinIndexAttr = geo.attributes.skinIndex;
  const skinWeightAttr = geo.attributes.skinWeight;

  let colorAttr = geo.attributes.color;
  if (!colorAttr) {
    colorAttr = new THREE.BufferAttribute(new Float32Array(posAttr.count * 3), 3);
    geo.setAttribute('color', colorAttr);
  }

  const activeIndices = props.activeFinger ? FINGER_BONE_INDICES[props.activeFinger] || [] : [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    let highlightWeight = 0;
    let tipWeight = 0;
    let wristWeight = 0;

    if (skinIndexAttr && skinWeightAttr) {
      for (let k = 0; k < 4; k++) {
        const boneIdx = skinIndexAttr.getComponent(i, k);
        const w = skinWeightAttr.getComponent(i, k);
        if (w <= 0) continue;
        if (activeIndices.length && activeIndices.includes(boneIdx)) {
          highlightWeight += w;
        }
        if (DISTAL_TIP_BONE_INDICES.includes(boneIdx)) {
          tipWeight += w;
        }
        if (boneIdx === 0) {
          wristWeight += w;
        }
      }
    }

    // 1. Mezcla entre tono dorsal y tono palmar más cálido/claro
    const pFactor = bakedPalmFactor ? bakedPalmFactor[i] : 0.5;
    tmpColor.copy(dorsalColor).lerp(palmColor, pFactor);

    // 2. Rubor natural en las yemas de los dedos
    if (tipWeight > 0) {
      tmpColor.lerp(tipBlushColor, Math.min(1, tipWeight) * (isSkin ? 0.36 : 0.16));
    }

    // 3. Sombreado por oclusión ambiental geométrica (pliegues entre dedos, surco del pulgar y hueco palmar)
    const aoVal = bakedVertexAO ? bakedVertexAO[i] : 0;
    if (aoVal > 0.02) {
      tmpColor.lerp(creviceShadowColor, Math.min(0.62, aoVal * (isSkin ? 0.62 : 0.56)));
    }

    // 4. Gradiente suave de sombra hacia la base de la muñeca
    if (wristWeight > 0.35) {
      tmpColor.lerp(wristShadeColor, Math.min(1, (wristWeight - 0.35) * 1.4) * 0.42);
    }

    // 5. Resaltado interactivo del dedo seleccionado
    if (highlightWeight > 0) {
      tmpColor.lerp(highlightColor, Math.min(1, highlightWeight * 1.15) * 0.65);
    }

    colorAttr.setXYZ(i, tmpColor.r, tmpColor.g, tmpColor.b);
  }
  colorAttr.needsUpdate = true;
  handMaterial.needsUpdate = true;
}

function computeTargetBoneQuaternions(instant = false) {
  if (!Object.keys(restQuaternions).length) return;
  const target = pose3d.value;

  // Capturar el estado exacto actual de cada hueso y muñeca antes de iniciar la transición suave
  for (const [name, bone] of Object.entries(bonesByName)) {
    if (!startBoneQuats[name]) {
      startBoneQuats[name] = bone.quaternion.clone();
    } else {
      startBoneQuats[name].copy(bone.quaternion);
    }
  }
  startWrist[0] = currentWrist[0];
  startWrist[1] = currentWrist[1];
  startWrist[2] = currentWrist[2];

  const nextCode = props.letterData?.letter || '';
  isDoubleLetterPulse = !instant && nextCode !== '' && nextCode === lastLetterCode;
  lastLetterCode = nextCode;
  poseTransitionProgress = instant ? 1 : 0;

  const euler = new THREE.Euler();
  const deltaQ = new THREE.Quaternion();

  const setBoneDelta = (boneName, rxDeg, ryDeg, rzDeg, order = 'YXZ') => {
    const rest = restQuaternions[boneName];
    if (!rest) return;
    euler.set(degToRad(rxDeg), degToRad(ryDeg), degToRad(rzDeg), order);
    deltaQ.setFromEuler(euler);
    if (!targetBoneQuats[boneName]) {
      targetBoneQuats[boneName] = rest.clone();
    }
    targetBoneQuats[boneName].copy(rest).multiply(deltaQ);
  };

  for (const name of [
    'wrist',
    'index-finger-metacarpal',
    'middle-finger-metacarpal',
    'ring-finger-metacarpal',
    'pinky-finger-metacarpal'
  ]) {
    setBoneDelta(name, 0, 0, 0);
  }

  const th = target.thumb || { mX: 0, mY: 0, mZ: 0, pX: 0, dX: 0 };
  setBoneDelta('thumb-metacarpal', th.mX || 0, th.mY || 0, th.mZ || 0, 'YXZ');
  setBoneDelta('thumb-phalanx-proximal', th.pX || 0, 0, 0, 'XYZ');
  setBoneDelta('thumb-phalanx-distal', th.dX || 0, 0, 0, 'XYZ');

  for (const fId of ['index', 'middle', 'ring', 'pinky']) {
    const f = target[fId] || { curl: [0, 0, 0], spread: 0 };
    const curl = f.curl || [0, 0, 0];
    const spread = f.spread || 0;
    setBoneDelta(`${fId}-finger-phalanx-proximal`, -curl[0], spread, 0, 'YXZ');
    setBoneDelta(`${fId}-finger-phalanx-intermediate`, -curl[1], 0, 0, 'XYZ');
    setBoneDelta(`${fId}-finger-phalanx-distal`, -curl[2], 0, 0, 'XYZ');
  }
}

function buildMotionTrail(motionType) {
  if (!motionTrailGroup) return;
  while (motionTrailGroup.children.length) {
    const child = motionTrailGroup.children.pop();
    child.geometry?.dispose();
    child.material?.dispose();
  }
  motionCurve = null;
  motionPulseBead = null;

  if (!motionType || motionType === 'none') return;

  if (motionType === 'arc-j') {
    motionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 1.05, 0.25),
      new THREE.Vector3(-0.78, 0.35, 0.52),
      new THREE.Vector3(-0.48, 0.16, 0.66),
      new THREE.Vector3(-0.18, 0.42, 0.72)
    ]);
  } else if (motionType === 'up-down-k') {
    motionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.02, -0.15, 0.2),
      new THREE.Vector3(1.02, 0.92, 0.2)
    ]);
  } else if (motionType === 'sway-n' || motionType === 'shake-q') {
    motionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, -1.08, 0.38),
      new THREE.Vector3(0, -1.2, 0.5),
      new THREE.Vector3(0.75, -1.08, 0.38)
    ]);
  } else if (motionType === 'pull-x') {
    motionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.72, 1.05),
      new THREE.Vector3(0.28, 0.72, 0.32)
    ]);
  } else if (motionType === 'trace-z') {
    motionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, 1.38, 0.48),
      new THREE.Vector3(0.58, 1.38, 0.48),
      new THREE.Vector3(-0.5, 0.62, 0.48),
      new THREE.Vector3(0.62, 0.62, 0.48)
    ]);
  }

  if (!motionCurve) return;

  const tubeGeo = new THREE.TubeGeometry(motionCurve, 36, 0.018, 10, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0xc5edaa,
    transparent: true,
    opacity: 0.72
  });
  motionTrailGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

  const endPoint = motionCurve.getPoint(1);
  const endTangent = motionCurve.getTangent(1).normalize();
  const coneGeo = new THREE.ConeGeometry(0.055, 0.14, 14);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xe6f8d5 });
  const arrowHead = new THREE.Mesh(coneGeo, coneMat);
  arrowHead.position.copy(endPoint);
  arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTangent);
  motionTrailGroup.add(arrowHead);

  const beadGeo = new THREE.SphereGeometry(0.044, 16, 14);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xf4fde8 });
  motionPulseBead = new THREE.Mesh(beadGeo, beadMat);
  motionTrailGroup.add(motionPulseBead);
}

function addStudioPedestal() {
  const outerRingGeo = new THREE.RingGeometry(0.95, 0.985, 64);
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x9bc7a8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide
  });
  const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = -1.24;
  scene.add(outerRing);

  const innerDiscGeo = new THREE.CircleGeometry(0.92, 48);
  const innerDiscMat = new THREE.ShadowMaterial({ opacity: 0.34 });
  const shadowDisc = new THREE.Mesh(innerDiscGeo, innerDiscMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -1.245;
  shadowDisc.receiveShadow = true;
  scene.add(shadowDisc);
}

function initThreeScene() {
  const container = containerRef.value;
  if (!container) return;

  scene = new THREE.Scene();

  const width = container.clientWidth || 420;
  const height = container.clientHeight || 320;

  camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRenderTarget.texture;
  pmrem.dispose();

  bumpTexture = createMicroGrainTexture();

  // Iluminación dramática con contraste claro-oscuro 3D para definir cada dedo y pliegue
  const hemiLight = new THREE.HemisphereLight(0xfff5ec, 0x0a1c15, 0.36);
  scene.add(hemiLight);

  // Luz principal cálida (Key Light) proyectando sombras nítidas 2048x2048 entre dedos y palma
  const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.25);
  keyLight.position.set(2.9, 4.4, 4.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 12.0;
  keyLight.shadow.camera.left = -1.65;
  keyLight.shadow.camera.right = 1.65;
  keyLight.shadow.camera.top = 1.65;
  keyLight.shadow.camera.bottom = -1.65;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.018;
  scene.add(keyLight);

  // Luz de relleno lateral fría/suave para dar contraste cromático en la zona de sombra
  const fillLight = new THREE.DirectionalLight(0x98cbb2, 0.38);
  fillLight.position.set(-4.5, 0.8, 1.8);
  scene.add(fillLight);

  // Contraluz de borde (Rim Light) que recorta la silueta 3D de los dedos sobre el fondo oscuro
  const rimLight = new THREE.DirectionalLight(0xd9f7df, 1.45);
  rimLight.position.set(-1.8, 3.2, -4.6);
  scene.add(rimLight);

  addStudioPedestal();

  motionTrailGroup = new THREE.Group();
  scene.add(motionTrailGroup);

  rigPivotGroup = new THREE.Group();
  scene.add(rigPivotGroup);

  const loader = new GLTFLoader();
  const modelUrl = `${import.meta.env.BASE_URL}models/hand-right.glb`;

  loader.load(
    modelUrl,
    gltf => {
      const modelRoot = gltf.scene;

      modelRoot.traverse(obj => {
        if (obj.isSkinnedMesh) {
          handSkinnedMesh = obj;
        }
        if (obj.isBone) {
          bonesByName[obj.name] = obj;
        }
      });

      modelRoot.updateMatrixWorld(true);
      for (const [parentName, childName] of BONE_HIERARCHY) {
        const parentBone = bonesByName[parentName];
        const childBone = bonesByName[childName];
        if (parentBone && childBone) {
          parentBone.attach(childBone);
        }
      }
      modelRoot.updateMatrixWorld(true);

      for (const [name, bone] of Object.entries(bonesByName)) {
        restQuaternions[name] = bone.quaternion.clone();
        targetBoneQuats[name] = bone.quaternion.clone();
      }

      if (handSkinnedMesh) {
        handSkinnedMesh.geometry.computeVertexNormals();
        bakeGeometricVertexShading(handSkinnedMesh.geometry);
        handMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          vertexColors: true,
          bumpMap: bumpTexture,
          bumpScale: 0.00065,
          roughness: 0.54,
          metalness: 0.02,
          clearcoat: 0.06,
          clearcoatRoughness: 0.58,
          sheen: 0.45,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(0xffc6aa),
          envMapIntensity: 0.36
        });
        handSkinnedMesh.material = handMaterial;
        handSkinnedMesh.castShadow = true;
        handSkinnedMesh.receiveShadow = true;
        handSkinnedMesh.frustumCulled = false;
      }

      attachAnatomicalDetails();

      const orientGroup = new THREE.Group();
      orientGroup.rotation.order = 'YXZ';
      orientGroup.rotation.y = -Math.PI / 2;
      orientGroup.rotation.z = Math.PI;
      orientGroup.scale.setScalar(13.5);
      orientGroup.position.set(0.16, -0.32, 0.36);
      orientGroup.add(modelRoot);

      rigPivotGroup.add(orientGroup);

      updateMeshAppearance();
      computeTargetBoneQuaternions(true);

      const twInit = pose3d.value.wrist || [0, 0, 0];
      currentWrist[0] = startWrist[0] = twInit[0];
      currentWrist[1] = startWrist[1] = twInit[1];
      currentWrist[2] = startWrist[2] = twInit[2];

      for (const [name, bone] of Object.entries(bonesByName)) {
        if (targetBoneQuats[name]) {
          bone.quaternion.copy(targetBoneQuats[name]);
          startBoneQuats[name] = targetBoneQuats[name].clone();
        }
      }

      buildMotionTrail(pose3d.value.motion);
      if (props.lockCamera) {
        setCameraPreset('iso');
      } else if (props.letterData?.defaultCamera && CAMERA_PRESETS[props.letterData.defaultCamera]) {
        setCameraPreset(props.letterData.defaultCamera);
      }

      modelLoading.value = false;
    },
    undefined,
    err => {
      console.error('Error cargando el modelo 3D de la mano:', err);
      modelLoading.value = false;
    }
  );

  const animate = time => {
    animationFrameId = requestAnimationFrame(animate);
    const deltaMs = lastFrameTimestamp ? Math.min(50, time - lastFrameTimestamp) : 16.67;
    lastFrameTimestamp = time;
    const target = pose3d.value;

    // Progreso de transición temporal suave independiente de los FPS del monitor
    const duration = Math.max(180, props.transitionMs || 460);
    if (poseTransitionProgress < 1) {
      poseTransitionProgress = Math.min(1, poseTransitionProgress + deltaMs / duration);
    }
    const easedT = easeInOutCubic(poseTransitionProgress);

    for (const [name, bone] of Object.entries(bonesByName)) {
      const startQ = startBoneQuats[name];
      const targetQ = targetBoneQuats[name];
      if (startQ && targetQ) {
        bone.quaternion.slerpQuaternions(startQ, targetQ, easedT);
      }
    }

    const tw = target.wrist || [0, 0, 0];
    currentWrist[0] = lerp(startWrist[0], tw[0], easedT);
    currentWrist[1] = lerp(startWrist[1], tw[1], easedT);
    currentWrist[2] = lerp(startWrist[2], tw[2], easedT);

    // Arco orgánico de transición entre letras + desplazamiento lateral en letras repetidas (ej. LL, RR)
    const transitionArc = Math.sin(poseTransitionProgress * Math.PI);
    const followLiftY = poseTransitionProgress < 1 ? transitionArc * 0.055 : 0;
    const doubleLetterShiftX =
      isDoubleLetterPulse && poseTransitionProgress < 1 ? transitionArc * 0.24 : 0;
    const followPitch = poseTransitionProgress < 1 ? transitionArc * -3.5 : 0;

    const sec = time * 0.0032;
    let motionPitch = Math.sin(time * 0.0016) * 0.55 + followPitch;
    let motionYaw = Math.cos(time * 0.0013) * 0.55;
    let motionRoll = 0;
    let motionX = doubleLetterShiftX;
    let motionY = followLiftY;
    let motionZ = 0;

    if (target.motion === 'arc-j') {
      motionPitch = Math.sin(sec) * 18;
      motionYaw = Math.cos(sec) * 22;
      motionY = Math.sin(sec) * 0.14;
    } else if (target.motion === 'up-down-k') {
      motionY = Math.sin(sec * 1.4) * 0.18;
    } else if (target.motion === 'sway-n' || target.motion === 'shake-q') {
      motionRoll = Math.sin(sec * 1.8) * 16;
      motionX = Math.sin(sec * 1.8) * 0.14;
    } else if (target.motion === 'pull-x') {
      motionZ = Math.sin(sec * 1.5) * 0.2;
    } else if (target.motion === 'trace-z') {
      const phase = (sec * 0.65) % 3;
      if (phase < 1) {
        motionX = lerp(-0.28, 0.28, phase);
        motionY = 0.14;
      } else if (phase < 2) {
        motionX = lerp(0.28, -0.28, phase - 1);
        motionY = lerp(0.14, -0.14, phase - 1);
      } else {
        motionX = lerp(-0.28, 0.28, phase - 2);
        motionY = -0.14;
      }
    }

    if (motionCurve && motionPulseBead) {
      const progress = (time * 0.00048) % 1;
      motionPulseBead.position.copy(motionCurve.getPoint(progress));
    }

    if (rigPivotGroup) {
      rigPivotGroup.position.set(motionX, motionY, motionZ);
      rigPivotGroup.rotation.set(
        degToRad(currentWrist[0] + motionPitch),
        degToRad(currentWrist[1] + motionYaw),
        degToRad(currentWrist[2] + motionRoll)
      );
    }

    if (autoRotate.value && !isDragging) {
      targetCamera.azimuth += 0.012;
    }
    currentCamera.azimuth = lerp(currentCamera.azimuth, targetCamera.azimuth, 0.14);
    currentCamera.polar = lerp(currentCamera.polar, targetCamera.polar, 0.14);
    currentCamera.distance = lerp(currentCamera.distance, targetCamera.distance, 0.14);

    const r = currentCamera.distance;
    const cosPolar = Math.cos(currentCamera.polar);
    camera.position.x = r * Math.sin(currentCamera.azimuth) * cosPolar;
    camera.position.y = r * Math.sin(currentCamera.polar) + 0.12;
    camera.position.z = r * Math.cos(currentCamera.azimuth) * cosPolar;
    camera.lookAt(0, 0.1, 0);

    renderer.render(scene, camera);
  };

  animationFrameId = requestAnimationFrame(animate);

  resizeObserver = new ResizeObserver(() => {
    if (!container || !renderer || !camera) return;
    const w = container.clientWidth || 420;
    const h = container.clientHeight || 320;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);
}

function onPointerDown(e) {
  isDragging = true;
  pointerDownPos = { x: e.clientX, y: e.clientY };
  previousPointerPos = { x: e.clientX, y: e.clientY };
  e.currentTarget?.setPointerCapture?.(e.pointerId);
}

function onPointerMove(e) {
  if (!isDragging) return;
  const dx = e.clientX - previousPointerPos.x;
  const dy = e.clientY - previousPointerPos.y;
  previousPointerPos = { x: e.clientX, y: e.clientY };

  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
    activeCameraPreset.value = 'custom';
  }
  targetCamera.azimuth -= dx * 0.011;
  targetCamera.polar = Math.max(-0.75, Math.min(1.25, targetCamera.polar + dy * 0.009));
}

function onPointerUp(e) {
  if (!isDragging) return;
  isDragging = false;
  e.currentTarget?.releasePointerCapture?.(e.pointerId);

  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist < 6 && containerRef.value && camera && handSkinnedMesh) {
    const rect = containerRef.value.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObject(handSkinnedMesh, false);
    if (hits.length) {
      const hitPt = hits[0].point;
      let closestFinger = '';
      let minDist = Infinity;
      const bonePos = new THREE.Vector3();
      const boneNamesToFinger = [
        ['thumb', ['thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']],
        ['index', ['index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip']],
        ['middle', ['middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip']],
        ['ring', ['ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip']],
        ['pinky', ['pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip']]
      ];
      for (const [fingerId, names] of boneNamesToFinger) {
        for (const bName of names) {
          const b = bonesByName[bName];
          if (!b) continue;
          b.getWorldPosition(bonePos);
          const d = bonePos.distanceTo(hitPt);
          if (d < minDist) {
            minDist = d;
            closestFinger = fingerId;
          }
        }
      }
      if (closestFinger && minDist < 0.75) {
        emit('select-finger', props.activeFinger === closestFinger ? '' : closestFinger);
      }
    }
  }
}

function onDoubleClick() {
  const defaultPreset = props.letterData?.defaultCamera || 'front';
  setCameraPreset(CAMERA_PRESETS[defaultPreset] ? defaultPreset : 'front');
}

function onWheel(e) {
  e.preventDefault();
  targetCamera.distance = Math.max(3.0, Math.min(7.2, targetCamera.distance + e.deltaY * 0.0025));
}

watch(
  () => props.activeFinger,
  () => {
    updateMeshAppearance();
  }
);

watch(
  [() => props.letterData, () => props.stepKey],
  ([newLetter]) => {
    computeTargetBoneQuaternions(false);
    buildMotionTrail(newLetter?.pose3d?.motion || 'none');
    if (
      !props.lockCamera &&
      newLetter?.defaultCamera &&
      CAMERA_PRESETS[newLetter.defaultCamera] &&
      !autoRotate.value
    ) {
      setCameraPreset(newLetter.defaultCamera);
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
  bumpTexture?.dispose();
  renderer?.dispose();
});
</script>

<template>
  <div class="alphabet-stage">
    <div class="alphabet-stage-top">
      <span class="stage-pill">
        <span class="stage-dot" :class="{ dynamic: letterData.type === 'dynamic' }"></span>
        {{ letterData.categoryLabel }} · Modelo 3D
      </span>

      <div class="camera-3d-presets" role="group" aria-label="Ángulos de cámara 3D">
        <button
          v-for="(preset, key) in CAMERA_PRESETS"
          :key="key"
          type="button"
          class="camera-3d-btn"
          :class="{ active: activeCameraPreset === key && !autoRotate }"
          @click="setCameraPreset(key)"
        >
          {{ preset.label }}
        </button>
        <button
          type="button"
          class="camera-3d-btn"
          :class="{ active: autoRotate }"
          @click="toggleAutoRotate"
        >
          360°
        </button>
        <button
          type="button"
          class="camera-3d-btn"
          @click="toggleFinishMode"
          title="Cambiar acabado visual de la mano"
        >
          {{ finishMode === 'skin' ? 'Escultura' : 'Tono piel' }}
        </button>
      </div>
    </div>

    <div
      ref="containerRef"
      class="alphabet-3d-canvas"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @dblclick="onDoubleClick"
      @wheel="onWheel"
    >
      <div v-if="modelLoading" class="model-3d-loading">
        Cargando escultura 3D…
      </div>

      <div v-if="!hideLetterBadge" class="alphabet-letter-watermark">
        <strong>{{ letterData.letter }}</strong>
        <span>Letra {{ letterData.name }} · {{ letterData.orientation }}</span>
      </div>
      <div v-else class="alphabet-letter-watermark quiz-watermark">
        <strong>?</strong>
        <span>Gira la mano 3D para identificarla</span>
      </div>
    </div>

    <div class="alphabet-stage-bottom">
      <span>Arrastra para rotar 360° · Doble clic para centrar · Toca un dedo para resaltarlo</span>
    </div>
  </div>
</template>

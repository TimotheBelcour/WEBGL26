import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const REFERENCE_IMAGE_PATH = './img.jpg';
const IMAGE_WIDTH = 960;
const IMAGE_HEIGHT = 788;
const ART_WIDTH = 7.0;
const ART_HEIGHT = 5.75;

const container = document.querySelector('#scene-container');
const selectedObjectLabel = document.querySelector('#selected-object');
const selectedDescription = document.querySelector('#selected-description');
const resetCameraButton = document.querySelector('#reset-camera');

const controlInputs = {
  lightIntensity: document.querySelector('#light-intensity'),
  fogDensity: document.querySelector('#fog-density'),
  mirrorIntensity: document.querySelector('#mirror-intensity'),
  overlayOpacity: document.querySelector('#overlay-opacity'),
  zonesVisible: document.querySelector('#zones-toggle'),
};

const params = {
  lightIntensity: Number(controlInputs.lightIntensity.value),
  fogDensity: Number(controlInputs.fogDensity.value),
  mirrorIntensity: Number(controlInputs.mirrorIntensity.value),
  reliefIntensity: 0.48,
  overlayOpacity: Number(controlInputs.overlayOpacity.value),
  animationSpeed: 1,
  spritesVisible: true,
  zonesVisible: controlInputs.zonesVisible.checked,
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1413);
scene.fog = new THREE.FogExp2(0x2b1d1a, params.fogDensity);

const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 80);
const initialCameraPosition = new THREE.Vector3(0, 0, 8.65);
const initialTarget = new THREE.Vector3(0, 0, 0);
camera.position.copy(initialCameraPosition);
camera.lookAt(initialTarget);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.07;
orbitControls.enablePan = false;
orbitControls.minDistance = 6.4;
orbitControls.maxDistance = 13.2;
orbitControls.maxPolarAngle = Math.PI * 0.68;
orbitControls.target.copy(initialTarget);
orbitControls.update();

const textureLoader = new THREE.TextureLoader();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();
const clickableObjects = [];
const paintMaterials = [];
const zoneMaterials = [];
const dustParticles = [];
const animatedBlocks = [];
const lights = {};
const animated = {};
let selectedMeta = null;
let selectedObject = null;
let elapsedTime = 0;

const environmentMap = createEnvironmentMap();
scene.environment = environmentMap;

const textures = createProceduralTextures();
const materials = createMaterials();
const artworkGroup = new THREE.Group();
artworkGroup.name = 'Castle and Sun reconstruit';
scene.add(artworkGroup);

buildScene();
bindEvents();
resizeRenderer();
animate();

function buildScene() {
  addSkybox();
  addLights();
  addSupportPanel();
  addReferenceOverlay();
  addBackgroundMasses();
  addLeftTower();
  addCentralTower();
  addRightTower();
  addMiddleBand();
  addLowerCastle();
  addSun();
  addMirror();
  addInteractiveZones();
  addSelectionHalo();
  addDustSprites();
}

function addSkybox() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(34, 48, 24),
    new THREE.MeshBasicMaterial({
      map: textures.skybox,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  sky.name = 'Skybox sobre';
  scene.add(sky);
}

function addLights() {
  lights.ambient = new THREE.AmbientLight(0xf1d0a1, 0.64);
  scene.add(lights.ambient);

  lights.directional = new THREE.DirectionalLight(0xffc074, params.lightIntensity);
  lights.directional.position.set(-2.6, 3.8, 5.4);
  lights.directional.target.position.set(0, 0, 0);
  lights.directional.castShadow = true;
  lights.directional.shadow.mapSize.set(1024, 1024);
  lights.directional.shadow.bias = -0.00035;
  lights.directional.shadow.camera.near = 1;
  lights.directional.shadow.camera.far = 13;
  lights.directional.shadow.camera.left = -4.8;
  lights.directional.shadow.camera.right = 4.8;
  lights.directional.shadow.camera.top = 4.1;
  lights.directional.shadow.camera.bottom = -4.1;
  scene.add(lights.directional);
  scene.add(lights.directional.target);

  lights.fill = new THREE.DirectionalLight(0x5c7990, 0.2);
  lights.fill.position.set(3.4, 2.1, 4.2);
  scene.add(lights.fill);

  lights.sunPoint = new THREE.PointLight(0xffa43d, 0.58, 6.6, 1.8);
  lights.sunPoint.position.set(...worldPoint(580, 118), 0.82);
  scene.add(lights.sunPoint);
}

function addSupportPanel() {
  const support = new THREE.Mesh(
    new THREE.BoxGeometry(ART_WIDTH, ART_HEIGHT, 0.08),
    materials.support,
  );
  support.position.set(0, 0, -0.06);
  support.receiveShadow = true;
  support.name = 'Fond';
  artworkGroup.add(support);
  registerSelectable(support, {
    title: 'Fond',
    description: 'Grand fond brun-rouge reconstruit selon le tableau original.',
    bounds: pxBounds(0, 0, IMAGE_WIDTH, IMAGE_HEIGHT),
  });
}

function addReferenceOverlay() {
  textureLoader.load(
    REFERENCE_IMAGE_PATH,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const overlayMaterial = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: params.overlayOpacity,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const overlay = new THREE.Mesh(new THREE.PlaneGeometry(ART_WIDTH, ART_HEIGHT), overlayMaterial);
      overlay.position.set(0, 0, 0.96);
      overlay.visible = params.overlayOpacity > 0.001;
      overlay.name = 'Overlay image originale';
      artworkGroup.add(overlay);
      animated.overlay = overlay;
    },
    undefined,
    () => {
      selectedDescription.textContent = 'Placez l’image de référence dans img.jpg pour utiliser l’overlay.';
    },
  );
}

function addBackgroundMasses() {
  const masses = [
    [13, 14, 947, 56, 0x5a201c, 0.03],
    [14, 56, 101, 289, 0x2d2620, 0.025],
    [321, 56, 363, 289, 0x263a48, 0.025],
    [449, 56, 510, 289, 0x4a2821, 0.025],
    [511, 201, 656, 289, 0x5a241c, 0.025],
    [657, 56, 710, 289, 0x2c2624, 0.025],
    [865, 56, 947, 289, 0x5b3328, 0.025],
    [14, 290, 101, 378, 0x96352c, 0.035],
    [102, 290, 229, 378, 0x1c1c1b, 0.045],
    [230, 290, 391, 378, 0x723037, 0.04],
    [392, 290, 512, 378, 0x905b38, 0.04],
    [512, 290, 617, 378, 0xa33129, 0.04],
    [618, 290, 785, 378, 0x233b3a, 0.04],
    [786, 290, 947, 378, 0x8f2d24, 0.04],
    [15, 379, 101, 480, 0x442a27, 0.03],
    [862, 379, 947, 551, 0x4c2b2c, 0.03],
    [14, 552, 94, 760, 0x733029, 0.03],
    [842, 552, 947, 760, 0x742a24, 0.03],
  ];

  masses.forEach(([x1, y1, x2, y2, color, depth], index) => {
    addRectPx({
      x1,
      y1,
      x2,
      y2,
      color,
      depth,
      name: index < 2 ? 'Fond' : 'Bloc colore',
      selectable: index === 2 || index === 12,
      description: 'Grande masse colorée alignée sur le tableau original.',
    });
  });
}

function addLeftTower() {
  addRectPx({ x1: 102, y1: 56, x2: 132, y2: 379, color: 0x23251e, depth: 0.07, name: 'Tour gauche' });
  addRectPx({ x1: 132, y1: 127, x2: 160, y2: 290, color: 0xd43a25, depth: 0.09, name: 'Tour gauche' });
  addRectPx({ x1: 160, y1: 56, x2: 292, y2: 289, color: 0x4b221e, depth: 0.045, name: 'Tour gauche' });
  addTrianglePx({
    points: [[101, 169], [132, 169], [132, 135]],
    color: 0x6eaa55,
    depth: 0.08,
    name: 'Toit',
  });
  addTrianglePx({
    points: [[292, 170], [322, 202], [292, 202]],
    color: 0x6aa35a,
    depth: 0.08,
    name: 'Toit',
  });

  const grid = [
    [161, 58, 176, 126, 0x24435b],
    [181, 58, 192, 126, 0xce6a32],
    [199, 58, 212, 126, 0xe5b348],
    [218, 58, 233, 126, 0xd13726],
    [239, 58, 252, 126, 0x21364e],
    [263, 58, 278, 126, 0xc83223],
    [160, 127, 176, 199, 0x234258],
    [183, 127, 197, 199, 0xe0a145],
    [204, 127, 219, 199, 0x26394f],
    [225, 127, 240, 199, 0xc63a27],
    [248, 127, 263, 199, 0x24394d],
    [273, 127, 288, 199, 0xcf432a],
    [159, 200, 176, 288, 0xd85b2a],
    [184, 200, 198, 288, 0x223b4f],
    [207, 200, 222, 288, 0xc54a2e],
    [229, 200, 245, 288, 0x315f69],
    [253, 200, 268, 288, 0xda6a31],
    [276, 200, 291, 288, 0x2b3040],
  ];

  grid.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.085, name: 'Tour gauche' });
  });

  registerZone({
    title: 'Tour gauche',
    description: 'Tour gauche alignée sur la grille verticale du tableau original.',
    x1: 102,
    y1: 56,
    x2: 322,
    y2: 379,
  });
}

function addCentralTower() {
  const blocks = [
    [363, 56, 390, 126, 0x244c76],
    [391, 56, 420, 126, 0xd33724],
    [421, 56, 449, 126, 0x55a64d],
    [364, 127, 391, 200, 0xce3a2a],
    [392, 127, 420, 200, 0x6d2f28],
    [421, 127, 449, 200, 0xde5b30],
    [364, 201, 391, 290, 0x244153],
    [392, 201, 420, 380, 0x70a04b],
    [421, 201, 449, 380, 0xc83a2a],
    [450, 201, 488, 290, 0x8d4e31],
    [489, 229, 529, 289, 0x7b4932],
  ];

  blocks.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.08, name: 'Château' });
  });

  registerZone({
    title: 'Château',
    description: 'Bloc central reconstruit par rectangles superposés.',
    x1: 362,
    y1: 56,
    x2: 530,
    y2: 380,
  });
}

function addRightTower() {
  const blocks = [
    [710, 171, 739, 291, 0x233144],
    [740, 171, 809, 203, 0x6a2b24],
    [810, 56, 865, 203, 0xd72623],
    [739, 204, 809, 290, 0xc84d2c],
    [810, 204, 865, 290, 0x263d33],
    [866, 203, 947, 290, 0x694436],
    [739, 291, 809, 380, 0x33344b],
    [810, 291, 865, 380, 0xc72822],
    [709, 381, 786, 514, 0x24433c],
    [787, 381, 861, 514, 0x2e493e],
    [710, 516, 862, 607, 0x8a3429],
  ];

  blocks.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.075, name: 'Tour droite' });
  });

  addTrianglePx({
    points: [[865, 336], [905, 235], [947, 336]],
    color: 0x4b1714,
    depth: 0.085,
    name: 'Toit',
  });

  registerZone({
    title: 'Tour droite',
    description: 'Tour droite avec grands rectangles rouges, verts et bleus.',
    x1: 710,
    y1: 56,
    x2: 947,
    y2: 610,
  });
}

function addMiddleBand() {
  const bandBlocks = [
    [101, 379, 132, 478, 0xb23a2d],
    [133, 379, 165, 431, 0xb6aa43],
    [166, 379, 221, 432, 0xb9452d],
    [222, 379, 290, 432, 0xe1c14c],
    [291, 379, 392, 432, 0x294b44],
    [393, 379, 421, 432, 0xcda43c],
    [422, 379, 452, 432, 0x448856],
    [453, 379, 489, 432, 0xd29239],
    [490, 379, 529, 432, 0xd1a240],
    [530, 379, 561, 432, 0x2f3938],
    [562, 379, 618, 432, 0xa6322a],
    [619, 379, 663, 432, 0xcbbf39],
    [664, 379, 710, 432, 0xd9c43b],
    [711, 379, 787, 432, 0x742a29],
    [788, 379, 862, 432, 0x3f4b43],
  ];

  bandBlocks.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.085, name: 'Bloc coloré' });
  });

  const roofs = [
    [[101, 431], [132, 379], [165, 431], 0xc1b64a],
    [[166, 431], [193, 379], [221, 431], 0xbd3d2e],
    [[222, 431], [257, 379], [291, 431], 0xdfc347],
    [[392, 431], [421, 379], [452, 431], 0x66a450],
    [[454, 431], [489, 379], [529, 431], 0xdd9941],
    [[552, 432], [584, 379], [617, 432], 0xe5c839],
    [[618, 432], [648, 379], [679, 432], 0xe7cf3c],
    [[680, 432], [710, 379], [741, 432], 0xd52b28],
  ];

  roofs.forEach(([p1, p2, p3, color]) => {
    addTrianglePx({ points: [p1, p2, p3], color, depth: 0.1, name: 'Toit' });
  });
}

function addLowerCastle() {
  const blocks = [
    [95, 480, 132, 760, 0xb23b2e],
    [133, 480, 166, 760, 0xd19042],
    [167, 432, 222, 514, 0xc73628],
    [222, 432, 291, 514, 0x2381a1],
    [292, 432, 363, 514, 0x252520],
    [364, 432, 392, 514, 0x673539],
    [422, 432, 452, 514, 0x518079],
    [453, 432, 489, 514, 0xc84c2b],
    [490, 432, 529, 514, 0x6a3c33],
    [530, 432, 562, 514, 0xcfb6a2],
    [562, 432, 618, 514, 0x726232],
    [619, 432, 663, 514, 0xe4c642],
    [664, 432, 710, 514, 0x403d33],
    [711, 432, 862, 514, 0x233b36],
    [222, 515, 530, 610, 0x953a2d],
    [530, 515, 619, 610, 0x28404c],
    [619, 515, 710, 610, 0x7b302c],
    [710, 610, 862, 705, 0xd42e22],
    [862, 705, 947, 760, 0x8b2e25],
  ];

  blocks.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.07, name: 'Château' });
  });

  const smallRects = [
    [170, 459, 205, 492, 0xde2e22],
    [206, 459, 222, 492, 0xf1cc45],
    [222, 515, 257, 552, 0x202b2a],
    [258, 515, 291, 552, 0xd0442b],
    [292, 515, 329, 552, 0x1f515d],
    [330, 515, 363, 552, 0xcf3b2b],
    [364, 515, 392, 552, 0xcbc157],
    [393, 515, 422, 552, 0x315c58],
    [423, 515, 452, 552, 0xd2412d],
    [453, 515, 489, 552, 0x27485a],
    [223, 553, 258, 610, 0xc63b2e],
    [259, 553, 292, 610, 0xe2ad48],
    [293, 553, 330, 610, 0x244b44],
    [331, 553, 363, 610, 0xd33a2a],
    [393, 553, 423, 610, 0xe6be4c],
    [424, 553, 453, 610, 0x2f7653],
    [454, 553, 489, 610, 0xdbce48],
    [712, 610, 746, 669, 0xcf3327],
    [747, 610, 787, 669, 0xd23626],
    [788, 610, 821, 669, 0x57a458],
    [822, 610, 862, 669, 0xe25233],
  ];

  smallRects.forEach(([x1, y1, x2, y2, color]) => {
    addRectPx({ x1, y1, x2, y2, color, depth: 0.095, name: 'Bloc coloré' });
  });

  const smallTriangles = [
    [[222, 515], [239, 487], [258, 515], 0xd2b53d],
    [[258, 515], [276, 487], [293, 515], 0xbf3a2c],
    [[293, 515], [312, 487], [331, 515], 0x31556b],
    [[331, 515], [350, 487], [366, 515], 0xd13a2a],
    [[393, 515], [421, 487], [453, 515], 0xdbbc42],
    [[530, 610], [574, 526], [619, 610], 0x60352e],
    [[711, 610], [757, 552], [803, 610], 0xd57d3c],
    [[803, 610], [862, 552], [862, 610], 0xd22524],
    [[331, 669], [364, 610], [392, 669], 0x318756],
    [[393, 669], [422, 610], [453, 669], 0xe7c642],
    [[454, 669], [489, 610], [530, 669], 0x82522f],
  ];

  smallTriangles.forEach(([p1, p2, p3, color]) => {
    addTrianglePx({ points: [p1, p2, p3], color, depth: 0.1, name: 'Toit' });
  });

  const archBounds = pxBounds(780, 705, 864, 760);
  const arch = new THREE.Mesh(
    new THREE.CircleGeometry(archBounds.w * 0.5, 32, 0, Math.PI),
    createPaintMaterial(0x3e2528, { shininess: 7 }),
  );
  arch.position.set(archBounds.x, archBounds.y + archBounds.h * 0.5, 0.1);
  arch.rotation.z = Math.PI;
  arch.scale.y = 0.65;
  arch.castShadow = true;
  arch.receiveShadow = true;
  arch.name = 'Bloc coloré';
  artworkGroup.add(arch);
}

function addSun() {
  const [x, y] = worldPoint(581, 116);
  const radius = pxSizeX(71);
  const sunGroup = new THREE.Group();
  sunGroup.name = 'Soleil';
  sunGroup.position.set(x, y, 0.36);
  artworkGroup.add(sunGroup);

  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 72),
    materials.sun,
  );
  sun.castShadow = true;
  sun.receiveShadow = true;
  sun.name = 'Soleil';
  sunGroup.add(sun);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.03, 0.018, 12, 72),
    materials.sunRing,
  );
  ring.castShadow = true;
  ring.name = 'Anneau solaire';
  sunGroup.add(ring);

  const halo = new THREE.Sprite(materials.sunHalo.clone());
  halo.scale.set(radius * 2.35, radius * 2.35, 1);
  halo.position.set(0, 0, -0.025);
  sunGroup.add(halo);

  animated.sunGroup = sunGroup;
  animated.sun = sun;
  animated.sunRing = ring;
  animated.sunHalo = halo;

  registerSelectable(sunGroup, {
    title: 'Soleil',
    description: 'Soleil circulaire placé sur la zone originale du tableau.',
    bounds: { x, y, w: radius * 2.2, h: radius * 2.2 },
  });
}

function addMirror() {
  const bounds = pxBounds(610, 620, 830, 705);
  const mirrorGroup = new THREE.Group();
  mirrorGroup.name = 'Miroir';
  mirrorGroup.position.set(bounds.x, bounds.y, 0.27);
  artworkGroup.add(mirrorGroup);

  const mirror = new THREE.Mesh(
    new THREE.PlaneGeometry(bounds.w, bounds.h),
    materials.mirror,
  );
  mirror.name = 'Miroir';
  mirror.castShadow = true;
  mirror.receiveShadow = true;
  mirrorGroup.add(mirror);

  const reflectedSun = new THREE.Mesh(
    new THREE.CircleGeometry(bounds.w * 0.18, 32),
    materials.reflectedSun,
  );
  reflectedSun.position.set(bounds.w * 0.2, bounds.h * 0.08, 0.026);
  reflectedSun.scale.y = 0.24 + params.mirrorIntensity * 0.16;
  mirrorGroup.add(reflectedSun);

  const wave = new THREE.Mesh(
    new THREE.PlaneGeometry(bounds.w * 0.92, bounds.h * 0.48, 12, 4),
    materials.mirrorWave,
  );
  wave.position.z = 0.038;
  mirrorGroup.add(wave);

  animated.mirror = mirror;
  animated.reflectedSun = reflectedSun;
  animated.mirrorWave = wave;

  registerSelectable(mirrorGroup, {
    title: 'Miroir',
    description: 'Petit reflet stylisé intégré dans la grille basse du tableau.',
    bounds,
  });
}

function addInteractiveZones() {
  [
    ['Soleil', 'Soleil central, placé comme dans l’image originale.', 506, 47, 658, 190],
    ['Tour gauche', 'Tour gauche alignée sur la grille verticale du tableau original.', 102, 56, 322, 379],
    ['Tour droite', 'Tour droite avec grands rectangles rouges, verts et bleus.', 710, 56, 947, 610],
    ['Château', 'Ensemble bas du château reconstruit par blocs et toits.', 95, 379, 862, 760],
    ['Toit', 'Suite de triangles alignés sur les toits du tableau.', 100, 379, 741, 432],
    ['Fond', 'Fond brun-rouge et bandes principales du tableau.', 14, 14, 947, 289],
    ['Miroir', 'Zone brillante en bas à droite qui révèle un reflet stylisé du soleil.', 610, 620, 830, 705],
    ['Bloc coloré', 'Aplat coloré avec texture de papier et léger relief.', 222, 515, 530, 610],
  ].forEach(([title, description, x1, y1, x2, y2]) => {
    registerZone({ title, description, x1, y1, x2, y2 });
  });
  updateZoneVisibility();
}

function registerZone({ title, description, x1, y1, x2, y2 }) {
  const bounds = pxBounds(x1, y1, x2, y2);
  const material = materials.zone.clone();
  zoneMaterials.push(material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bounds.w, bounds.h), material);
  mesh.position.set(bounds.x, bounds.y, 0.72);
  mesh.name = `${title} zone`;
  artworkGroup.add(mesh);
  registerSelectable(mesh, { title, description, bounds });
}

function addSelectionHalo() {
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    materials.selectionHalo,
  );
  halo.position.set(0, 0, 0.78);
  halo.visible = false;
  halo.name = 'Surbrillance de selection';
  artworkGroup.add(halo);
  animated.selectionHalo = halo;
}

function addDustSprites() {
  const dustGroup = new THREE.Group();
  dustGroup.name = 'Poussieres lumineuses';
  scene.add(dustGroup);
  animated.dustGroup = dustGroup;

  const palette = [0xffd79b, 0xd77c45, 0xffebba];
  for (let index = 0; index < 30; index += 1) {
    const material = new THREE.SpriteMaterial({
      map: textures.dust,
      color: palette[index % palette.length],
      transparent: true,
      opacity: 0.055 + (index % 4) * 0.014,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    const x = THREE.MathUtils.lerp(-ART_WIDTH * 0.45, ART_WIDTH * 0.45, seeded(index * 11.7));
    const y = THREE.MathUtils.lerp(-ART_HEIGHT * 0.36, ART_HEIGHT * 0.38, seeded(index * 17.1 + 2));
    const z = THREE.MathUtils.lerp(0.6, 1.05, seeded(index * 5.3 + 9));
    const scale = THREE.MathUtils.lerp(0.025, 0.075, seeded(index * 3.9 + 6));
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale, 1);
    dustGroup.add(sprite);
    dustParticles.push({
      sprite,
      base: sprite.position.clone(),
      phase: seeded(index * 19.9) * Math.PI * 2,
      drift: THREE.MathUtils.lerp(0.025, 0.075, seeded(index * 8.4)),
    });
  }
  updateSpritesVisibility();
}

function addRectPx({ x1, y1, x2, y2, color, depth = 0.055, name = 'Bloc coloré', selectable = false, description }) {
  const bounds = pxBounds(x1, y1, x2, y2);
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(bounds.w, bounds.h, depth),
    createPaintMaterial(color, { shininess: 7 + depth * 80 }),
  );
  mesh.position.set(bounds.x, bounds.y, depth * 0.5);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  artworkGroup.add(mesh);
  animatedBlocks.push({ mesh, phase: clickableObjects.length * 0.33, baseZ: mesh.position.z });

  if (selectable) {
    registerSelectable(mesh, {
      title: name === 'Bloc colore' ? 'Bloc coloré' : name,
      description: description ?? 'Forme colorée alignée sur l’image de référence.',
      bounds,
    });
  }
  return mesh;
}

function addTrianglePx({ points, color, depth = 0.07, name = 'Toit' }) {
  const worldPoints = points.map(([x, y]) => worldPoint(x, y));
  const center = worldPoints.reduce((acc, point) => {
    acc.x += point[0] / worldPoints.length;
    acc.y += point[1] / worldPoints.length;
    return acc;
  }, { x: 0, y: 0 });
  const localPoints = worldPoints.map(([x, y]) => [x - center.x, y - center.y]);
  const mesh = new THREE.Mesh(
    createTrianglePrismGeometry(localPoints, depth),
    createPaintMaterial(color, { shininess: 14 }),
  );
  mesh.position.set(center.x, center.y, depth * 0.5 + 0.02);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  artworkGroup.add(mesh);
  animatedBlocks.push({ mesh, phase: clickableObjects.length * 0.27, baseZ: mesh.position.z });
  return mesh;
}

function createTrianglePrismGeometry(points, depth) {
  const zFront = depth / 2;
  const zBack = -depth / 2;
  const vertices = new Float32Array([
    points[0][0], points[0][1], zFront,
    points[1][0], points[1][1], zFront,
    points[2][0], points[2][1], zFront,
    points[0][0], points[0][1], zBack,
    points[1][0], points[1][1], zBack,
    points[2][0], points[2][1], zBack,
  ]);
  const indices = [
    0, 1, 2,
    5, 4, 3,
    0, 3, 4,
    0, 4, 1,
    1, 4, 5,
    1, 5, 2,
    2, 5, 3,
    2, 3, 0,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createMaterials() {
  return {
    support: new THREE.MeshPhongMaterial({
      color: 0x68251f,
      map: textures.paper,
      normalMap: textures.normal,
      specularMap: textures.specular,
      normalScale: new THREE.Vector2(0.08, 0.08),
      shininess: 5,
      specular: 0x2d1914,
    }),
    sun: new THREE.MeshPhongMaterial({
      color: 0xb9501f,
      emissive: 0xff8330,
      emissiveIntensity: 0.18,
      map: textures.paper,
      normalMap: textures.normal,
      specularMap: textures.sunSpecular,
      normalScale: new THREE.Vector2(0.07, 0.07),
      shininess: 38,
      specular: 0xffc67e,
      envMap: environmentMap,
      reflectivity: 0.12,
    }),
    sunRing: new THREE.MeshPhongMaterial({
      color: 0xd27431,
      emissive: 0xa8411f,
      emissiveIntensity: 0.08,
      specularMap: textures.sunSpecular,
      shininess: 46,
      specular: 0xf7b16f,
      envMap: environmentMap,
      reflectivity: 0.16,
    }),
    sunHalo: new THREE.SpriteMaterial({
      map: textures.halo,
      color: 0xd97536,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    mirror: new THREE.MeshPhongMaterial({
      color: 0xb6814d,
      emissive: 0x3a1c0f,
      emissiveIntensity: 0.01 + params.mirrorIntensity * 0.16,
      transparent: true,
      opacity: 0.01 + params.mirrorIntensity * 0.36,
      normalMap: textures.normal,
      specularMap: textures.sunSpecular,
      normalScale: new THREE.Vector2(0.025, 0.015),
      shininess: 86,
      specular: 0xffd28a,
      envMap: environmentMap,
      reflectivity: 0.03 + params.mirrorIntensity * 0.58,
      side: THREE.DoubleSide,
    }),
    reflectedSun: new THREE.MeshBasicMaterial({
      color: 0xffc35c,
      transparent: true,
      opacity: params.mirrorIntensity * 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    mirrorWave: new THREE.MeshBasicMaterial({
      map: textures.selection,
      color: 0xffd98a,
      transparent: true,
      opacity: params.mirrorIntensity * 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    zone: new THREE.MeshBasicMaterial({
      color: 0xffd36a,
      transparent: true,
      opacity: params.zonesVisible ? 0.025 : 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    selectionHalo: new THREE.MeshBasicMaterial({
      map: textures.selection,
      color: 0xffcf67,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  };
}

function createPaintMaterial(color, options = {}) {
  const material = new THREE.MeshPhongMaterial({
    color,
    map: textures.paper,
    normalMap: textures.normal,
    specularMap: textures.specular,
    normalScale: new THREE.Vector2(0.09 * params.reliefIntensity, 0.09 * params.reliefIntensity),
    shininess: options.shininess ?? 8,
    specular: options.specular ?? 0x37221a,
    envMap: options.envMap ?? null,
    reflectivity: options.reflectivity ?? 0.012,
  });
  paintMaterials.push(material);
  return material;
}

function createProceduralTextures() {
  return {
    paper: createPaperTexture(),
    normal: createNormalTexture(),
    specular: createSpecularTexture(),
    sunSpecular: createSunSpecularTexture(),
    halo: createHaloTexture(),
    dust: createDustTexture(),
    selection: createSelectionTexture(),
    skybox: createSkyboxTexture(),
  };
}

function createPaperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d1b98c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 1) {
    const shade = 165 + Math.sin(y * 0.16) * 9;
    ctx.fillStyle = `rgba(${shade + 24}, ${shade * 0.86}, ${shade * 0.62}, 0.035)`;
    ctx.fillRect(0, y, canvas.width, 1);
  }

  for (let index = 0; index < 2500; index += 1) {
    const x = seeded(index * 1.91) * canvas.width;
    const y = seeded(index * 5.33) * canvas.height;
    const alpha = 0.025 + seeded(index * 7.41) * 0.055;
    ctx.fillStyle = seeded(index) > 0.5
      ? `rgba(255, 235, 178, ${alpha})`
      : `rgba(64, 42, 32, ${alpha})`;
    ctx.fillRect(x, y, 1.2, 1.2);
  }

  ctx.strokeStyle = 'rgba(250, 210, 130, 0.08)';
  ctx.lineWidth = 1;
  for (let pos = 0; pos < canvas.width; pos += 10) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos + Math.sin(pos) * 0.4, canvas.height);
    ctx.stroke();
  }
  for (let pos = 0; pos < canvas.height; pos += 12) {
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos + Math.cos(pos) * 0.4);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.15, 1.15);
  texture.anisotropy = 4;
  return texture;
}

function createNormalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const i = (y * canvas.width + x) * 4;
      const weave = Math.sin(x * 0.6) * 8 + Math.cos(y * 0.64) * 8;
      const noise = (seeded(x * 12.9 + y * 4.8) - 0.5) * 18;
      image.data[i] = 128 + weave + noise;
      image.data[i + 1] = 128 - weave * 0.72 + noise * 0.35;
      image.data[i + 2] = 236;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.0, 2.0);
  return texture;
}

function createSpecularTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#121212');
  gradient.addColorStop(0.5, '#2a2824');
  gradient.addColorStop(1, '#101010');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 420; index += 1) {
    const value = 20 + seeded(index * 2.8) * 42;
    ctx.fillStyle = `rgba(${value}, ${value}, ${value}, ${0.1 + seeded(index * 3.7) * 0.11})`;
    ctx.fillRect(
      seeded(index * 6.3) * canvas.width,
      seeded(index * 9.2) * canvas.height,
      1 + seeded(index * 4.4) * 2,
      1,
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.4, 1.4);
  return texture;
}

function createSunSpecularTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(48, 42, 3, 64, 64, 70);
  gradient.addColorStop(0, '#f2d6a8');
  gradient.addColorStop(0.35, '#777777');
  gradient.addColorStop(1, '#171717');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  gradient.addColorStop(0, 'rgba(238, 164, 74, 0.68)');
  gradient.addColorStop(0.36, 'rgba(195, 88, 43, 0.2)');
  gradient.addColorStop(1, 'rgba(195, 88, 43, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDustTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(255, 231, 170, 0.85)');
  gradient.addColorStop(0.36, 'rgba(230, 146, 84, 0.25)');
  gradient.addColorStop(1, 'rgba(230, 146, 84, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSelectionTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 90, 18, 128, 90, 118);
  gradient.addColorStop(0, 'rgba(255, 214, 104, 0.48)');
  gradient.addColorStop(0.5, 'rgba(255, 151, 60, 0.18)');
  gradient.addColorStop(1, 'rgba(255, 151, 60, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.28)';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSkyboxTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#201615');
  gradient.addColorStop(0.5, '#2e1b18');
  gradient.addColorStop(1, '#171112');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 90; index += 1) {
    const x = seeded(index * 2.23) * canvas.width;
    const y = seeded(index * 5.77) * canvas.height;
    const radius = 0.5 + seeded(index * 9.4) * 1.4;
    ctx.fillStyle = `rgba(202, 116, 58, ${0.015 + seeded(index * 4.6) * 0.035})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createEnvironmentMap() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, '#251817');
  gradient.addColorStop(0.34, '#c45d2d');
  gradient.addColorStop(0.6, '#2b4e57');
  gradient.addColorStop(1, '#120d0f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(231, 164, 82, 0.58)';
  ctx.beginPath();
  ctx.arc(174, 38, 18, 0, Math.PI * 2);
  ctx.fill();

  const environmentTexture = new THREE.CanvasTexture(canvas);
  environmentTexture.colorSpace = THREE.SRGBColorSpace;
  environmentTexture.mapping = THREE.EquirectangularReflectionMapping;
  return environmentTexture;
}

function registerSelectable(object, meta) {
  object.userData.selectableMeta = meta;
  object.traverse((child) => {
    if (child.isMesh || child.isSprite) {
      child.userData.selectableMeta = meta;
      clickableObjects.push(child);
    }
  });
}

function bindEvents() {
  window.addEventListener('resize', resizeRenderer);
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);

  resetCameraButton.addEventListener('click', resetCamera);

  controlInputs.lightIntensity.addEventListener('input', (event) => {
    params.lightIntensity = Number(event.target.value);
    updateLightIntensity();
  });

  controlInputs.fogDensity.addEventListener('input', (event) => {
    params.fogDensity = Number(event.target.value);
    scene.fog.density = params.fogDensity;
  });

  controlInputs.mirrorIntensity.addEventListener('input', (event) => {
    params.mirrorIntensity = Number(event.target.value);
    updateMirrorIntensity();
  });

  controlInputs.overlayOpacity.addEventListener('input', (event) => {
    params.overlayOpacity = Number(event.target.value);
    updateOverlayOpacity();
  });

  controlInputs.zonesVisible.addEventListener('change', (event) => {
    params.zonesVisible = event.target.checked;
    updateZoneVisibility();
  });
}

function resetCamera() {
  camera.position.copy(initialCameraPosition);
  orbitControls.target.copy(initialTarget);
  orbitControls.update();
}

function handlePointerDown(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(clickableObjects, true);
  if (!intersections.length) {
    return;
  }

  const hit = intersections[0].object;
  const meta = hit.userData.selectableMeta;
  if (meta) {
    selectObject(hit, meta);
  }
}

function selectObject(object, meta) {
  selectedObject = object;
  selectedMeta = meta;
  selectedObjectLabel.textContent = meta.title;
  selectedDescription.textContent = meta.description;

  if (animated.selectionHalo && meta.bounds) {
    animated.selectionHalo.visible = true;
    animated.selectionHalo.position.set(meta.bounds.x, meta.bounds.y, 0.82);
    animated.selectionHalo.scale.set(meta.bounds.w * 1.14, meta.bounds.h * 1.14, 1);
  }

  if (meta.title === 'Soleil') {
    lights.sunPoint.intensity = params.lightIntensity * 1.1;
  }
}

function updateLightIntensity() {
  lights.directional.intensity = params.lightIntensity;
  lights.sunPoint.intensity = 0.42 + params.lightIntensity * 0.28;
  renderer.toneMappingExposure = 1.04 + params.lightIntensity * 0.08;
}

function updateMirrorIntensity() {
  materials.mirror.opacity = 0.01 + params.mirrorIntensity * 0.36;
  materials.mirror.emissiveIntensity = 0.01 + params.mirrorIntensity * 0.16;
  materials.mirror.reflectivity = 0.03 + params.mirrorIntensity * 0.58;
  materials.reflectedSun.opacity = params.mirrorIntensity * 0.34;
  materials.mirrorWave.opacity = params.mirrorIntensity * 0.24;

  if (animated.reflectedSun) {
    animated.reflectedSun.scale.y = 0.12 + params.mirrorIntensity * 0.34;
  }

  if (animated.mirrorWave) {
    animated.mirrorWave.scale.x = 0.78 + params.mirrorIntensity * 0.22;
    animated.mirrorWave.scale.y = 0.72 + params.mirrorIntensity * 0.28;
  }
}

function updateReliefIntensity() {
  paintMaterials.forEach((material) => {
    material.normalScale.set(0.09 * params.reliefIntensity, 0.09 * params.reliefIntensity);
  });
  materials.support.normalScale.set(0.08 * params.reliefIntensity, 0.08 * params.reliefIntensity);
  materials.sun.normalScale.set(0.07 * params.reliefIntensity, 0.07 * params.reliefIntensity);
  materials.mirror.normalScale.set(0.025 * params.reliefIntensity, 0.015 * params.reliefIntensity);
}

function updateOverlayOpacity() {
  if (animated.overlay) {
    animated.overlay.material.opacity = params.overlayOpacity;
    animated.overlay.visible = params.overlayOpacity > 0.001;
  }
}

function updateSpritesVisibility() {
  if (animated.dustGroup) {
    animated.dustGroup.visible = params.spritesVisible;
  }
}

function updateZoneVisibility() {
  zoneMaterials.forEach((material) => {
    material.opacity = params.zonesVisible ? 0.025 : 0;
  });
}

function resizeRenderer() {
  const { clientWidth, clientHeight } = container;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  elapsedTime += delta * params.animationSpeed;

  animateSun(elapsedTime);
  animateDust(elapsedTime);
  animateMirror(elapsedTime);
  animateSelection(elapsedTime);
  animateBlocks(elapsedTime);

  orbitControls.update();
  renderer.render(scene, camera);
}

function animateSun(time) {
  if (!animated.sunGroup) {
    return;
  }
  const pulse = 1 + Math.sin(time * 1.25) * 0.014;
  animated.sunGroup.scale.setScalar(pulse);
  animated.sun.material.emissiveIntensity = 0.16 + Math.sin(time * 1.1) * 0.025;
  animated.sunHalo.material.opacity = 0.1 + Math.sin(time * 0.9) * 0.018;
  animated.sunRing.rotation.z = Math.sin(time * 0.3) * 0.015;
  lights.sunPoint.intensity = 0.42 + params.lightIntensity * 0.28 + Math.sin(time * 0.9) * 0.025;
}

function animateDust(time) {
  dustParticles.forEach((particle, index) => {
    particle.sprite.position.x = particle.base.x + Math.sin(time * 0.18 + particle.phase) * particle.drift;
    particle.sprite.position.y = particle.base.y + Math.cos(time * 0.2 + particle.phase) * particle.drift * 0.55;
    particle.sprite.material.opacity = (0.04 + (index % 5) * 0.012) * (0.82 + Math.sin(time * 0.42 + particle.phase) * 0.16);
  });
}

function animateMirror(time) {
  if (!animated.mirror) {
    return;
  }
  animated.mirror.rotation.z = Math.sin(time * 0.45) * 0.006;
  animated.reflectedSun.scale.x = (0.72 + params.mirrorIntensity * 0.3) * (1 + Math.sin(time * 1.0) * 0.06);
  animated.reflectedSun.scale.y = 0.12 + params.mirrorIntensity * 0.34;
  animated.reflectedSun.material.opacity = Math.max(0, params.mirrorIntensity * 0.31 + Math.sin(time * 1.5) * 0.014);
  animated.mirrorWave.position.x = Math.sin(time * 0.75) * 0.012;
  animated.mirrorWave.material.opacity = Math.max(0, params.mirrorIntensity * 0.2 + Math.sin(time * 1.1) * 0.018);
}

function animateSelection(time) {
  if (!animated.selectionHalo || !animated.selectionHalo.visible) {
    return;
  }
  animated.selectionHalo.material.opacity = 0.12 + Math.sin(time * 2.0) * 0.035;
  if (selectedObject && selectedMeta) {
    animated.selectionHalo.position.z = 0.82 + Math.sin(time * 1.7) * 0.012;
  }
}

function animateBlocks(time) {
  animatedBlocks.forEach((entry) => {
    const selectedBoost = selectedMeta && selectedMeta.title === entry.mesh.name ? 0.012 : 0;
    entry.mesh.position.z = entry.baseZ + selectedBoost + Math.sin(time * 0.28 + entry.phase) * 0.0025;
  });
}

function worldPoint(px, py) {
  return [
    (px / IMAGE_WIDTH - 0.5) * ART_WIDTH,
    (0.5 - py / IMAGE_HEIGHT) * ART_HEIGHT,
  ];
}

function pxBounds(x1, y1, x2, y2) {
  const [x, y] = worldPoint((x1 + x2) * 0.5, (y1 + y2) * 0.5);
  return {
    x,
    y,
    w: Math.abs(x2 - x1) / IMAGE_WIDTH * ART_WIDTH,
    h: Math.abs(y2 - y1) / IMAGE_HEIGHT * ART_HEIGHT,
  };
}

function pxSizeX(size) {
  return size / IMAGE_WIDTH * ART_WIDTH;
}

function seeded(value) {
  const raw = Math.sin(value * 12.9898) * 43758.5453;
  return raw - Math.floor(raw);
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.querySelector('#scene-container');
const selectedObjectLabel = document.querySelector('#selected-object');
const selectedDescription = document.querySelector('#selected-description');
const resetCameraButton = document.querySelector('#reset-camera');

const controlsInputs = {
  moonIntensity: document.querySelector('#moon-intensity'),
  lampIntensity: document.querySelector('#lamp-intensity'),
  fogDensity: document.querySelector('#fog-density'),
  mirrorIntensity: document.querySelector('#mirror-intensity'),
  animationSpeed: document.querySelector('#animation-speed'),
  starsVisible: document.querySelector('#stars-toggle'),
};

const params = {
  moonIntensity: Number(controlsInputs.moonIntensity.value),
  lampIntensity: Number(controlsInputs.lampIntensity.value),
  fogDensity: Number(controlsInputs.fogDensity.value),
  mirrorIntensity: Number(controlsInputs.mirrorIntensity.value),
  animationSpeed: Number(controlsInputs.animationSpeed.value),
  starsVisible: controlsInputs.starsVisible.checked,
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a16);
scene.fog = new THREE.FogExp2(0x0b1020, params.fogDensity);

const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
const initialCameraPosition = new THREE.Vector3(4.75, 2.7, 5.85);
const initialTarget = new THREE.Vector3(0, 0.72, -0.34);
camera.position.copy(initialCameraPosition);
camera.lookAt(initialTarget);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.07;
orbitControls.enablePan = false;
orbitControls.minDistance = 4.2;
orbitControls.maxDistance = 12;
orbitControls.maxPolarAngle = Math.PI * 0.49;
orbitControls.target.copy(initialTarget);
orbitControls.update();

const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const clickableRoots = [];
const starSprites = [];
let animationTime = 0;

const moonPosition = new THREE.Vector3(-2.15, 3.65, -4.7);
const environmentMap = createEnvironmentMap();
scene.environment = environmentMap;

const textures = createProceduralTextures();
const materials = createMaterials();

const animated = {
  dome: null,
  lampBulb: null,
  lampGlow: null,
  lampLight: null,
  moon: null,
  moonHalo: null,
  moonLight: null,
  moonDirectionalLight: null,
  reflection: null,
  starGroup: null,
  water: null,
  waterBaseY: 0,
};

buildScene();
bindEvents();
resizeRenderer();
animate();

function buildScene() {
  addSkybox();
  addLights();
  addPlatform();
  addMoon();
  addStars();
  addDome();
  addTelescope();
  addMirrorBasin();
  addWarmLamp();
  addRocks();
}

function addSkybox() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(48, 48, 24),
    new THREE.MeshBasicMaterial({
      map: textures.sky,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  sky.name = 'Skybox nocturne';
  scene.add(sky);
  registerSelectable(sky, {
    title: 'Skybox nocturne',
    description: 'Grande sphère inversée avec ciel bleu nuit et étoiles procédurales.',
    priority: 'skybox',
  });
}

function addLights() {
  const ambient = new THREE.AmbientLight(0x8fa4ca, 0.32);
  scene.add(ambient);

  const moonLight = new THREE.PointLight(0xb9d1ff, params.moonIntensity, 34, 1.45);
  moonLight.position.copy(moonPosition);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.bias = -0.0006;
  scene.add(moonLight);

  const moonDirectional = new THREE.DirectionalLight(0xa9c8ff, params.moonIntensity * 0.32);
  moonDirectional.position.copy(moonPosition);
  moonDirectional.target.position.set(0, 0, 0);
  moonDirectional.castShadow = true;
  moonDirectional.shadow.mapSize.set(1024, 1024);
  moonDirectional.shadow.camera.near = 1;
  moonDirectional.shadow.camera.far = 24;
  moonDirectional.shadow.camera.left = -7;
  moonDirectional.shadow.camera.right = 7;
  moonDirectional.shadow.camera.top = 7;
  moonDirectional.shadow.camera.bottom = -7;
  scene.add(moonDirectional);
  scene.add(moonDirectional.target);

  animated.moonLight = moonLight;
  animated.moonDirectionalLight = moonDirectional;
}

function addPlatform() {
  const platform = new THREE.Group();
  platform.name = 'Plateforme';

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.15, 4.32, 0.34, 96),
    materials.platform,
  );
  base.position.y = 0.06;
  base.castShadow = true;
  base.receiveShadow = true;
  platform.add(base);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(4.16, 0.08, 12, 96),
    materials.platformRim,
  );
  rim.position.y = 0.25;
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  rim.receiveShadow = true;
  platform.add(rim);

  for (let index = 0; index < 18; index += 1) {
    const angle = (index / 18) * Math.PI * 2;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.035, 7.5),
      materials.platformLine,
    );
    plank.position.set(Math.cos(angle) * 0.04, 0.275, Math.sin(angle) * 0.04);
    plank.rotation.y = angle;
    plank.receiveShadow = true;
    platform.add(plank);
  }

  scene.add(platform);
  registerSelectable(platform, {
    title: 'Plateforme',
    description: 'Plateforme circulaire texturée avec normal map procédurale et réception des ombres.',
    priority: 'object',
  });
}

function addMoon() {
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 48, 24),
    materials.moon,
  );
  moon.name = 'Lune';
  moon.position.copy(moonPosition);
  moon.castShadow = false;
  scene.add(moon);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.halo,
      color: 0xc9dcff,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    }),
  );
  halo.name = 'Halo lunaire';
  halo.position.copy(moonPosition);
  halo.scale.set(2.45, 2.45, 1);
  scene.add(halo);

  animated.moon = moon;
  animated.moonHalo = halo;

  registerSelectable(moon, {
    title: 'Lune',
    description: 'Sphère lumineuse avec halo transparent, utilisée comme source de lumière froide.',
    priority: 'object',
  });
}

function addStars() {
  const group = new THREE.Group();
  group.name = 'Sprites d etoiles';

  for (let index = 0; index < 110; index += 1) {
    const material = new THREE.SpriteMaterial({
      map: textures.star,
      color: index % 5 === 0 ? 0xffefc4 : 0xdbe8ff,
      transparent: true,
      opacity: randomBetween(0.38, 0.92),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    });
    const star = new THREE.Sprite(material);
    const radius = randomBetween(17, 28);
    const theta = randomBetween(-Math.PI * 0.85, Math.PI * 0.12);
    const phi = randomBetween(0.22, 1.12);
    star.position.set(
      Math.cos(theta) * Math.sin(phi) * radius,
      Math.cos(phi) * radius + 2.5,
      Math.sin(theta) * Math.sin(phi) * radius,
    );
    const size = randomBetween(0.06, 0.18);
    star.scale.set(size, size, 1);
    star.userData.baseOpacity = material.opacity;
    star.userData.baseScale = size;
    star.userData.phase = Math.random() * Math.PI * 2;
    star.userData.speed = randomBetween(0.65, 1.8);
    starSprites.push(star);
    group.add(star);
  }

  group.visible = params.starsVisible;
  animated.starGroup = group;
  scene.add(group);
}

function addDome() {
  const dome = new THREE.Group();
  dome.name = 'Coupole transparente';

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(3.45, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    materials.domeGlass,
  );
  glass.position.y = 0.23;
  glass.renderOrder = 2;
  dome.add(glass);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.045, 12, 96),
    materials.domeRim,
  );
  rim.position.y = 0.24;
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  dome.add(rim);

  scene.add(dome);
  animated.dome = dome;

  registerSelectable(dome, {
    title: 'Coupole transparente',
    description: 'Demi-sphère transparente avec opacity, reflets d environment map et bord métallique.',
    priority: 'dome',
  });
}

function addTelescope() {
  const telescope = new THREE.Group();
  telescope.name = 'Télescope';
  telescope.position.set(-0.95, 0.27, 0.82);

  const pivot = new THREE.Group();
  pivot.position.set(0, 1.05, 0);
  const targetDirection = moonPosition.clone().sub(telescope.position.clone().add(pivot.position)).normalize();
  pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), targetDirection);
  telescope.add(pivot);

  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.24, 1.75, 36),
    materials.darkMetal,
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.z = 0.28;
  tube.castShadow = true;
  tube.receiveShadow = true;
  pivot.add(tube);

  const frontRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.285, 0.285, 0.16, 36),
    materials.blackMetal,
  );
  frontRing.rotation.x = Math.PI / 2;
  frontRing.position.z = 1.2;
  frontRing.castShadow = true;
  pivot.add(frontRing);

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.23, 36),
    materials.lensGlass,
  );
  lens.position.z = 1.29;
  pivot.add(lens);

  const eyepiece = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.13, 0.42, 24),
    materials.blackMetal,
  );
  eyepiece.rotation.x = Math.PI / 2;
  eyepiece.position.z = -0.74;
  eyepiece.castShadow = true;
  pivot.add(eyepiece);

  const mount = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 12),
    materials.darkMetal,
  );
  mount.position.set(0, 0.9, 0);
  mount.castShadow = true;
  telescope.add(mount);

  addTubeBetween(
    telescope,
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(0, 0.9, 0),
    0.055,
    materials.darkMetal,
  );

  const legEnds = [
    new THREE.Vector3(-0.56, 0.03, 0.42),
    new THREE.Vector3(0.58, 0.03, 0.34),
    new THREE.Vector3(-0.04, 0.03, -0.68),
  ];
  legEnds.forEach((end) => {
    addTubeBetween(telescope, new THREE.Vector3(0, 0.38, 0), end, 0.035, materials.darkMetal);
  });

  setShadowRecursive(telescope, true, true);
  scene.add(telescope);

  registerSelectable(telescope, {
    title: 'Télescope',
    description: 'Instrument construit avec un groupe de cylindres, orienté vers la lune.',
    priority: 'object',
  });
}

function addMirrorBasin() {
  const basin = new THREE.Group();
  basin.name = 'Bassin miroir';
  basin.position.set(1.55, 0.27, -0.72);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.93, 1.05, 0.28, 64),
    materials.basinStone,
  );
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  basin.add(bowl);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.08, 12, 64),
    materials.platformRim,
  );
  rim.position.y = 0.16;
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  basin.add(rim);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.025, 64),
    materials.water,
  );
  water.position.y = 0.185;
  water.receiveShadow = true;
  basin.add(water);

  const reflection = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 48),
    materials.reflection,
  );
  reflection.position.set(-0.18, 0.205, -0.05);
  reflection.rotation.x = -Math.PI / 2;
  basin.add(reflection);

  scene.add(basin);
  animated.water = water;
  animated.waterBaseY = water.position.y;
  animated.reflection = reflection;

  registerSelectable(basin, {
    title: 'Bassin miroir',
    description: 'Surface brillante avec specular map, environment map et reflet lunaire animé.',
    priority: 'object',
  });
}

function addWarmLamp() {
  const lamp = new THREE.Group();
  lamp.name = 'Lampe';
  lamp.position.set(-2.35, 0.27, -0.85);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.11, 32),
    materials.brass,
  );
  base.castShadow = true;
  lamp.add(base);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.82, 20),
    materials.brass,
  );
  pole.position.y = 0.43;
  pole.castShadow = true;
  lamp.add(pole);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.36, 32, 1, true),
    materials.lampShade,
  );
  shade.position.y = 0.93;
  shade.rotation.x = Math.PI;
  shade.castShadow = true;
  lamp.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 24, 12),
    materials.bulb,
  );
  bulb.position.y = 0.78;
  lamp.add(bulb);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.halo,
      color: 0xffb15d,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glow.position.y = 0.82;
  glow.scale.set(1.15, 1.15, 1);
  lamp.add(glow);

  const light = new THREE.PointLight(0xffb15d, params.lampIntensity, 6.2, 1.8);
  light.position.set(0, 0.8, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0008;
  lamp.add(light);

  setShadowRecursive(lamp, true, false);
  scene.add(lamp);

  animated.lampBulb = bulb;
  animated.lampGlow = glow;
  animated.lampLight = light;

  registerSelectable(lamp, {
    title: 'Lampe',
    description: 'Point light chaude avec légère variation animée pour contraster la lumière lunaire.',
    priority: 'object',
  });
}

function addRocks() {
  const rockData = [
    [-3.15, 0.32, -1.8, 0.48, 0.26, 0.34, 0.2],
    [-2.55, 0.31, 2.15, 0.3, 0.18, 0.28, -0.3],
    [2.85, 0.31, 1.78, 0.42, 0.22, 0.31, 0.6],
    [3.08, 0.3, -1.94, 0.32, 0.2, 0.24, -0.55],
    [0.2, 0.3, 3.32, 0.28, 0.18, 0.22, 0.1],
  ];

  rockData.forEach(([x, y, z, sx, sy, sz, rotation]) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 0),
      materials.rock,
    );
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    rock.rotation.set(randomBetween(-0.12, 0.12), rotation, randomBetween(-0.12, 0.12));
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  });
}

function createMaterials() {
  return {
    platform: new THREE.MeshStandardMaterial({
      map: textures.platform,
      normalMap: textures.platformNormal,
      normalScale: new THREE.Vector2(0.44, 0.44),
      color: 0x8b7b65,
      roughness: 0.78,
      metalness: 0.04,
    }),
    platformLine: new THREE.MeshStandardMaterial({
      color: 0x2c2f35,
      roughness: 0.65,
      metalness: 0.28,
      envMap: environmentMap,
      envMapIntensity: 0.35,
    }),
    platformRim: new THREE.MeshStandardMaterial({
      color: 0x38424a,
      roughness: 0.42,
      metalness: 0.62,
      envMap: environmentMap,
      envMapIntensity: 0.65,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x1a222b,
      roughness: 0.26,
      metalness: 0.86,
      envMap: environmentMap,
      envMapIntensity: 0.9,
    }),
    blackMetal: new THREE.MeshStandardMaterial({
      color: 0x07090e,
      roughness: 0.2,
      metalness: 0.82,
      envMap: environmentMap,
      envMapIntensity: 1,
    }),
    lensGlass: new THREE.MeshPhysicalMaterial({
      color: 0x9ecaff,
      roughness: 0.05,
      metalness: 0,
      transparent: true,
      opacity: 0.42,
      envMap: environmentMap,
      envMapIntensity: 1.3,
      side: THREE.DoubleSide,
    }),
    moon: new THREE.MeshStandardMaterial({
      map: textures.moon,
      color: 0xf2f4ff,
      roughness: 0.88,
      emissive: 0xb9d1ff,
      emissiveIntensity: 1.15,
    }),
    domeGlass: new THREE.MeshPhysicalMaterial({
      color: 0xaacbff,
      roughness: 0.02,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMap: environmentMap,
      envMapIntensity: 1.45,
    }),
    domeRim: new THREE.MeshStandardMaterial({
      color: 0x536273,
      roughness: 0.31,
      metalness: 0.72,
      envMap: environmentMap,
      envMapIntensity: 0.7,
    }),
    basinStone: new THREE.MeshStandardMaterial({
      color: 0x6f7371,
      map: textures.stone,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.74,
      metalness: 0.08,
    }),
    water: new THREE.MeshPhongMaterial({
      color: 0x16304a,
      transparent: true,
      opacity: 0.8,
      shininess: 125,
      specular: 0xb8dbff,
      specularMap: textures.specular,
      normalMap: textures.waterNormal,
      normalScale: new THREE.Vector2(0.08, 0.08),
      envMap: environmentMap,
      reflectivity: params.mirrorIntensity,
    }),
    reflection: new THREE.MeshBasicMaterial({
      map: textures.reflection,
      color: 0xddeaff,
      transparent: true,
      opacity: params.mirrorIntensity * 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xa87738,
      roughness: 0.36,
      metalness: 0.78,
      envMap: environmentMap,
      envMapIntensity: 0.8,
    }),
    lampShade: new THREE.MeshStandardMaterial({
      color: 0x20130c,
      roughness: 0.5,
      metalness: 0.36,
      side: THREE.DoubleSide,
      envMap: environmentMap,
      envMapIntensity: 0.42,
    }),
    bulb: new THREE.MeshStandardMaterial({
      color: 0xffdfa8,
      emissive: 0xff9f45,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
    rock: new THREE.MeshStandardMaterial({
      color: 0x777879,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.88,
      metalness: 0.02,
    }),
  };
}

function createProceduralTextures() {
  const platform = createCanvasTexture(512, (context, size) => {
    const gradient = context.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#6f634e');
    gradient.addColorStop(0.46, '#9b8a6b');
    gradient.addColorStop(1, '#4d4d46');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 64) {
      context.fillStyle = x % 128 === 0 ? 'rgba(42, 38, 32, 0.42)' : 'rgba(255, 244, 210, 0.08)';
      context.fillRect(x, 0, 4, size);
    }

    for (let index = 0; index < 700; index += 1) {
      context.fillStyle = `rgba(${randomInt(40, 90)}, ${randomInt(35, 70)}, ${randomInt(28, 55)}, ${randomBetween(0.08, 0.22)})`;
      context.fillRect(randomInt(0, size), randomInt(0, size), randomInt(12, 52), 1);
    }
  });
  platform.wrapS = THREE.RepeatWrapping;
  platform.wrapT = THREE.RepeatWrapping;
  platform.repeat.set(2.6, 2.6);
  platform.colorSpace = THREE.SRGBColorSpace;

  const stone = createCanvasTexture(256, (context, size) => {
    context.fillStyle = '#6d716f';
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 1200; index += 1) {
      const tone = randomInt(80, 150);
      context.fillStyle = `rgba(${tone}, ${tone + randomInt(-4, 8)}, ${tone + randomInt(-8, 6)}, ${randomBetween(0.12, 0.34)})`;
      context.fillRect(randomInt(0, size), randomInt(0, size), randomInt(1, 4), randomInt(1, 4));
    }
  });
  stone.wrapS = THREE.RepeatWrapping;
  stone.wrapT = THREE.RepeatWrapping;
  stone.repeat.set(2, 2);
  stone.colorSpace = THREE.SRGBColorSpace;

  const platformNormal = createNormalTexture(256, 36);
  platformNormal.wrapS = THREE.RepeatWrapping;
  platformNormal.wrapT = THREE.RepeatWrapping;
  platformNormal.repeat.set(2.6, 2.6);

  const rockNormal = createNormalTexture(128, 48);
  const waterNormal = createNormalTexture(128, 24);
  waterNormal.wrapS = THREE.RepeatWrapping;
  waterNormal.wrapT = THREE.RepeatWrapping;
  waterNormal.repeat.set(3, 3);

  return {
    platform,
    platformNormal,
    stone,
    rockNormal,
    waterNormal,
    specular: createSpecularTexture(),
    sky: createSkyTexture(),
    star: createRadialTexture(96, [
      [0, 'rgba(255,255,255,1)'],
      [0.22, 'rgba(230,240,255,0.9)'],
      [0.62, 'rgba(135,175,255,0.22)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    halo: createRadialTexture(192, [
      [0, 'rgba(255,255,255,0.95)'],
      [0.2, 'rgba(190,215,255,0.46)'],
      [0.58, 'rgba(112,157,255,0.16)'],
      [1, 'rgba(112,157,255,0)'],
    ]),
    reflection: createRadialTexture(160, [
      [0, 'rgba(255,255,255,0.86)'],
      [0.24, 'rgba(195,220,255,0.38)'],
      [0.64, 'rgba(115,165,255,0.16)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
    moon: createMoonTexture(),
  };
}

function createCanvasTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

function createNormalTexture(size, strength) {
  return createCanvasTexture(size, (context) => {
    const image = context.createImageData(size, size);
    for (let index = 0; index < image.data.length; index += 4) {
      image.data[index] = 128 + randomInt(-strength, strength);
      image.data[index + 1] = 128 + randomInt(-strength, strength);
      image.data[index + 2] = 238 + randomInt(-6, 12);
      image.data[index + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  });
}

function createSpecularTexture() {
  const texture = createCanvasTexture(256, (context, size) => {
    context.fillStyle = '#111827';
    context.fillRect(0, 0, size, size);
    for (let index = 0; index < 80; index += 1) {
      context.fillStyle = `rgba(220, 240, 255, ${randomBetween(0.18, 0.7)})`;
      context.beginPath();
      context.ellipse(
        randomInt(0, size),
        randomInt(0, size),
        randomInt(2, 22),
        randomInt(1, 6),
        randomBetween(0, Math.PI),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createSkyTexture() {
  const texture = createCanvasTexture(1024, (context, size) => {
    const gradient = context.createLinearGradient(0, 0, 0, size);
    gradient.addColorStop(0, '#02040d');
    gradient.addColorStop(0.45, '#071126');
    gradient.addColorStop(1, '#101019');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);

    for (let index = 0; index < 950; index += 1) {
      const brightness = randomInt(150, 255);
      const alpha = randomBetween(0.18, 0.95);
      const radius = Math.random() > 0.96 ? randomBetween(1.1, 2.2) : randomBetween(0.35, 1.1);
      context.fillStyle = `rgba(${brightness}, ${brightness}, 255, ${alpha})`;
      context.beginPath();
      context.arc(randomInt(0, size), randomInt(0, size), radius, 0, Math.PI * 2);
      context.fill();
    }

    const moonGlow = context.createRadialGradient(size * 0.42, size * 0.26, 0, size * 0.42, size * 0.26, size * 0.36);
    moonGlow.addColorStop(0, 'rgba(130, 165, 255, 0.2)');
    moonGlow.addColorStop(1, 'rgba(130, 165, 255, 0)');
    context.fillStyle = moonGlow;
    context.fillRect(0, 0, size, size);
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createMoonTexture() {
  const texture = createCanvasTexture(256, (context, size) => {
    const gradient = context.createRadialGradient(size * 0.38, size * 0.32, 0, size * 0.5, size * 0.52, size * 0.58);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.55, '#dfe4ed');
    gradient.addColorStop(1, '#9da7b6');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);

    for (let index = 0; index < 44; index += 1) {
      context.fillStyle = `rgba(92, 98, 112, ${randomBetween(0.12, 0.28)})`;
      context.beginPath();
      context.ellipse(
        randomInt(28, size - 28),
        randomInt(28, size - 28),
        randomInt(4, 18),
        randomInt(3, 13),
        randomBetween(0, Math.PI),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createRadialTexture(size, stops) {
  return createCanvasTexture(size, (context) => {
    const center = size / 2;
    const gradient = context.createRadialGradient(center, center, 0, center, center, center);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  });
}

function createEnvironmentMap() {
  const colors = [
    ['#14213d', '#465a7d'],
    ['#0d152b', '#20283d'],
    ['#29324a', '#d8e7ff'],
    ['#050812', '#171922'],
    ['#081021', '#1b2740'],
    ['#100c12', '#f6b35e'],
  ];

  const faces = colors.map(([start, end], faceIndex) => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    const gradient = context.createLinearGradient(0, 0, 128, 128);
    gradient.addColorStop(0, start);
    gradient.addColorStop(1, end);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);

    for (let index = 0; index < 32; index += 1) {
      context.fillStyle = `rgba(255,255,255,${faceIndex === 5 ? randomBetween(0.02, 0.12) : randomBetween(0.05, 0.22)})`;
      context.fillRect(randomInt(0, 128), randomInt(0, 128), 1, 1);
    }

    return canvas;
  });

  const cubeTexture = new THREE.CubeTexture(faces);
  cubeTexture.colorSpace = THREE.SRGBColorSpace;
  cubeTexture.needsUpdate = true;
  return cubeTexture;
}

function bindEvents() {
  controlsInputs.moonIntensity.addEventListener('input', (event) => {
    params.moonIntensity = Number(event.currentTarget.value);
    updateMoonLight();
  });

  controlsInputs.lampIntensity.addEventListener('input', (event) => {
    params.lampIntensity = Number(event.currentTarget.value);
  });

  controlsInputs.fogDensity.addEventListener('input', (event) => {
    params.fogDensity = Number(event.currentTarget.value);
    scene.fog.density = params.fogDensity;
  });

  controlsInputs.mirrorIntensity.addEventListener('input', (event) => {
    params.mirrorIntensity = Number(event.currentTarget.value);
    updateMirror();
  });

  controlsInputs.animationSpeed.addEventListener('input', (event) => {
    params.animationSpeed = Number(event.currentTarget.value);
  });

  controlsInputs.starsVisible.addEventListener('change', (event) => {
    params.starsVisible = event.currentTarget.checked;
    animated.starGroup.visible = params.starsVisible;
  });

  resetCameraButton.addEventListener('click', resetCamera);
  renderer.domElement.addEventListener('pointerup', handlePicking);
  window.addEventListener('resize', resizeRenderer);

  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(resizeRenderer);
    resizeObserver.observe(container);
  }
}

function handlePicking(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(clickableRoots, true);
  const candidates = [];

  intersections.forEach((hit) => {
    const info = findPickInfo(hit.object);
    if (info && !candidates.some((candidate) => candidate.info.title === info.title)) {
      candidates.push({ hit, info });
    }
  });

  const chosen =
    candidates.find((candidate) => candidate.info.priority === 'object') ??
    candidates.find((candidate) => candidate.info.priority === 'dome') ??
    candidates.find((candidate) => candidate.info.priority === 'skybox');

  if (chosen) {
    selectedObjectLabel.textContent = chosen.info.title;
    selectedDescription.textContent = chosen.info.description;
  }
}

function findPickInfo(object) {
  let current = object;
  while (current) {
    if (current.userData.pickInfo) {
      return current.userData.pickInfo;
    }
    current = current.parent;
  }
  return null;
}

function registerSelectable(object, info) {
  object.userData.pickInfo = info;
  object.traverse((child) => {
    child.userData.pickInfo = info;
  });
  clickableRoots.push(object);
}

function resetCamera() {
  camera.position.copy(initialCameraPosition);
  orbitControls.target.copy(initialTarget);
  orbitControls.update();
}

function updateMoonLight() {
  animated.moonLight.intensity = params.moonIntensity;
  animated.moonDirectionalLight.intensity = params.moonIntensity * 0.32;
  animated.moon.material.emissiveIntensity = 0.8 + params.moonIntensity * 0.26;
}

function updateMirror() {
  materials.water.reflectivity = params.mirrorIntensity;
  materials.water.opacity = 0.66 + params.mirrorIntensity * 0.2;
  materials.reflection.opacity = params.mirrorIntensity * 0.5;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  animationTime += delta * params.animationSpeed;

  animated.moon.rotation.y += delta * 0.055 * params.animationSpeed;
  animated.moonHalo.material.opacity = 0.5 + Math.sin(animationTime * 1.2) * 0.045;

  if (animated.dome) {
    animated.dome.rotation.y += delta * 0.018 * params.animationSpeed;
  }

  if (animated.starGroup.visible) {
    starSprites.forEach((star) => {
      const twinkle = 0.68 + Math.sin(animationTime * star.userData.speed + star.userData.phase) * 0.32;
      star.material.opacity = star.userData.baseOpacity * twinkle;
      const scale = star.userData.baseScale * (0.88 + twinkle * 0.18);
      star.scale.set(scale, scale, 1);
    });
  }

  const flicker = 1 + Math.sin(animationTime * 5.4) * 0.035 + Math.sin(animationTime * 9.7) * 0.018;
  animated.lampLight.intensity = params.lampIntensity * flicker;
  animated.lampBulb.material.emissiveIntensity = 1.35 * flicker;
  animated.lampGlow.material.opacity = 0.38 + params.lampIntensity * 0.05 + Math.sin(animationTime * 4.8) * 0.025;

  animated.water.position.y = animated.waterBaseY + Math.sin(animationTime * 1.7) * 0.005;
  materials.water.normalMap.offset.x += delta * 0.018 * params.animationSpeed;
  materials.water.normalMap.offset.y += delta * 0.012 * params.animationSpeed;

  const reflectionPulse = 1 + Math.sin(animationTime * 1.55) * 0.075;
  animated.reflection.scale.set(1.05 * reflectionPulse, 0.62 / reflectionPulse, 1);
  animated.reflection.material.opacity = params.mirrorIntensity * (0.42 + Math.sin(animationTime * 1.8) * 0.05);

  orbitControls.update();
  renderer.render(scene, camera);
}

function resizeRenderer() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function setShadowRecursive(object, castShadow, receiveShadow) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    }
  });
}

function addTubeBetween(parent, start, end, radius, material) {
  const length = start.distanceTo(end);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 18),
    material,
  );
  mesh.position.copy(start.clone().add(end).multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

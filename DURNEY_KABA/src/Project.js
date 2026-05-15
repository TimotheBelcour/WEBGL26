import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.querySelector('#scene-container');
const selectedObjectLabel = document.querySelector('#selected-object');
const selectedDescription = document.querySelector('#selected-description');
const resetCameraButton = document.querySelector('#reset-camera');

const controlsInputs = {
  windowIntensity: document.querySelector('#window-intensity'),
  lampIntensity: document.querySelector('#lamp-intensity'),
  fogDensity: document.querySelector('#fog-density'),
  mirrorOpacity: document.querySelector('#mirror-opacity'),
  animationSpeed: document.querySelector('#animation-speed'),
  spritesVisible: document.querySelector('#sprites-toggle'),
};

const params = {
  windowIntensity: Number(controlsInputs.windowIntensity.value),
  lampIntensity: Number(controlsInputs.lampIntensity.value),
  fogDensity: Number(controlsInputs.fogDensity.value),
  mirrorOpacity: Number(controlsInputs.mirrorOpacity.value),
  animationSpeed: Number(controlsInputs.animationSpeed.value),
  spritesVisible: controlsInputs.spritesVisible.checked,
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb5c8d7);
scene.fog = new THREE.FogExp2(0xe2d5bb, params.fogDensity);

const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 120);
const initialCameraPosition = new THREE.Vector3(2.55, 2.28, 4.7);
const initialTarget = new THREE.Vector3(-0.38, 1.16, -1.58);
camera.position.copy(initialCameraPosition);
camera.lookAt(initialTarget);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const orbitControls = new OrbitControls(camera, renderer.domElement);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.07;
orbitControls.enablePan = false;
orbitControls.minDistance = 3.9;
orbitControls.maxDistance = 10.5;
orbitControls.maxPolarAngle = Math.PI * 0.49;
orbitControls.target.copy(initialTarget);
orbitControls.update();

const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const clickableObjects = [];
const dustSprites = [];
const animated = {};
let animationTime = 0;

const environmentMap = createEnvironmentMap();
scene.environment = environmentMap;

const textures = createProceduralTextures();
const materials = createMaterials();

buildScene();
bindEvents();
resizeRenderer();
animate();

function buildScene() {
  addSkybox();
  addLights();
  addRoom();
  addWindow();
  addBed();
  addChairs();
  addTableAndObjects();
  addWallDecor();
  addSprites();
}

function addSkybox() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(54, 64, 32),
    new THREE.MeshBasicMaterial({
      map: textures.sky,
      side: THREE.BackSide,
      fog: false,
    }),
  );
  sky.name = 'Skybox';
  scene.add(sky);
}

function addLights() {
  const ambient = new THREE.AmbientLight(0xf2dfbd, 0.62);
  scene.add(ambient);

  const windowLight = new THREE.DirectionalLight(0xffd796, params.windowIntensity);
  windowLight.position.set(-1.35, 3.2, -4.7);
  windowLight.target.position.set(0.8, 0.45, 1.4);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(1536, 1536);
  windowLight.shadow.bias = -0.00055;
  windowLight.shadow.camera.near = 0.5;
  windowLight.shadow.camera.far = 14;
  windowLight.shadow.camera.left = -6.5;
  windowLight.shadow.camera.right = 6.5;
  windowLight.shadow.camera.top = 5.6;
  windowLight.shadow.camera.bottom = -4.6;
  scene.add(windowLight);
  scene.add(windowLight.target);

  const softFill = new THREE.HemisphereLight(0x9dc8e4, 0xb87535, 0.5);
  scene.add(softFill);

  animated.windowLight = windowLight;
}

function addRoom() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), materials.floorWood);
  floor.name = 'Sol';
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -0.55);
  floor.receiveShadow = true;
  scene.add(floor);
  registerSelectable(floor, {
    title: 'Sol',
    description: 'Sol en bois texturé avec normal map et specular map.',
  });

  const walls = new THREE.Group();
  walls.name = 'Murs';

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 7.4), materials.leftWall);
  leftWall.position.set(-3.62, 1.6, -0.55);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  walls.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 7.4), materials.rightWall);
  rightWall.position.set(3.62, 1.6, -0.55);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  walls.add(rightWall);

  const backPieces = [
    { size: [7.38, 0.98, 0.14], pos: [0, 0.49, -4.2] },
    { size: [7.38, 0.98, 0.14], pos: [0, 2.71, -4.2] },
    { size: [2.64, 1.24, 0.14], pos: [-2.31, 1.6, -4.2] },
    { size: [2.68, 1.24, 0.14], pos: [2.35, 1.6, -4.2] },
  ];

  backPieces.forEach((piece) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...piece.size), materials.backWall);
    mesh.position.set(...piece.pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    walls.add(mesh);
  });

  const baseboards = [
    { size: [7.4, 0.12, 0.12], pos: [0, 0.09, -4.1] },
    { size: [0.12, 0.12, 7.25], pos: [-3.52, 0.09, -0.55] },
    { size: [0.12, 0.12, 7.25], pos: [3.52, 0.09, -0.55] },
  ];

  baseboards.forEach((piece) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...piece.size), materials.baseboard);
    mesh.position.set(...piece.pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    walls.add(mesh);
  });

  const door = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.85),
    new THREE.MeshPhongMaterial({ color: 0x6d4a2c, map: textures.doorWood, shininess: 12, side: THREE.DoubleSide }),
  );
  door.name = 'Porte';
  door.rotation.y = Math.PI / 2;
  door.position.set(-3.535, 1.06, 1.06);
  door.receiveShadow = true;
  walls.add(door);

  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.08), materials.baseboard);
  doorFrameTop.position.set(-3.49, 2.02, 1.06);
  doorFrameTop.rotation.y = Math.PI / 2;
  doorFrameTop.castShadow = true;
  walls.add(doorFrameTop);

  [-0.5, 0.5].forEach((offset) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.92, 0.08), materials.baseboard);
    frame.position.set(-3.49, 1.08, 1.06 + offset);
    frame.castShadow = true;
    walls.add(frame);
  });

  scene.add(walls);
  registerSelectable(walls, {
    title: 'Mur',
    description: 'Murs bleu lavande avec texture procédurale irrégulière.',
  });
}

function addWindow() {
  const windowGroup = new THREE.Group();
  windowGroup.name = 'Fenêtre';
  windowGroup.position.set(0.1, 1.58, -4.08);

  const skyPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, 1.14),
    new THREE.MeshBasicMaterial({
      map: textures.sky,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  skyPatch.position.z = -0.07;
  windowGroup.add(skyPatch);

  const frameMaterial = materials.windowFrame;
  const framePieces = [
    { size: [1.56, 0.08, 0.08], pos: [0, 0.6, 0] },
    { size: [1.56, 0.08, 0.08], pos: [0, -0.6, 0] },
    { size: [0.08, 1.24, 0.08], pos: [-0.78, 0, 0] },
    { size: [0.08, 1.24, 0.08], pos: [0.78, 0, 0] },
    { size: [0.055, 1.1, 0.07], pos: [0, 0, 0.02] },
    { size: [1.42, 0.055, 0.07], pos: [0, 0, 0.02] },
  ];

  framePieces.forEach((piece) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...piece.size), frameMaterial);
    mesh.position.set(...piece.pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    windowGroup.add(mesh);
  });

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.02),
    new THREE.MeshPhongMaterial({
      color: 0xb8dcf0,
      transparent: true,
      opacity: 0.22,
      envMap: environmentMap,
      reflectivity: 0.22,
      specularMap: textures.glassSpecular,
      specular: 0xffffff,
      shininess: 72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  glass.position.z = 0.025;
  windowGroup.add(glass);

  const curtainLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.2), materials.curtain);
  curtainLeft.name = 'Rideau gauche';
  curtainLeft.position.set(-0.62, -0.03, 0.06);
  curtainLeft.rotation.z = 0.05;
  windowGroup.add(curtainLeft);

  const curtainRight = curtainLeft.clone();
  curtainRight.name = 'Rideau droit';
  curtainRight.position.x = 0.62;
  curtainRight.rotation.z = -0.05;
  windowGroup.add(curtainRight);

  scene.add(windowGroup);
  animated.curtainLeft = curtainLeft;
  animated.curtainRight = curtainRight;

  registerSelectable(windowGroup, {
    title: 'Fenêtre',
    description: 'Fenêtre ouverte sur une skybox procédurale.',
  });
}

function addBed() {
  const bed = new THREE.Group();
  bed.name = 'Lit';
  bed.position.set(2.04, 0, -1.26);
  bed.rotation.y = -0.08;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.32, 2.55), materials.bedWood);
  frame.position.set(0, 0.36, 0);
  frame.castShadow = true;
  frame.receiveShadow = true;
  bed.add(frame);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 2.22), materials.mattress);
  mattress.position.set(0, 0.62, 0.05);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bed.add(mattress);

  const cover = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.45), materials.cover);
  cover.position.set(0.02, 0.78, 0.44);
  cover.castShadow = true;
  cover.receiveShadow = true;
  bed.add(cover);

  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.46), materials.pillow);
  pillow.position.set(-0.02, 0.82, -0.88);
  pillow.castShadow = true;
  pillow.receiveShadow = true;
  bed.add(pillow);

  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 0.18), materials.bedWood);
  headboard.position.set(0, 0.78, -1.35);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bed.add(headboard);

  const footboard = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 0.16), materials.bedWood);
  footboard.position.set(0, 0.55, 1.34);
  footboard.castShadow = true;
  footboard.receiveShadow = true;
  bed.add(footboard);

  [-0.58, 0.58].forEach((x) => {
    [-1.34, 1.34].forEach((z) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.14), materials.bedWoodDark);
      post.position.set(x, 0.45, z);
      post.castShadow = true;
      post.receiveShadow = true;
      bed.add(post);
    });
  });

  scene.add(bed);
  registerSelectable(bed, {
    title: 'Lit',
    description: 'Lit jaune orangé construit en BoxGeometry, inspiré du tableau.',
  });
}

function addChairs() {
  const frontChair = createChair('Chaise avant', materials.chairWood);
  frontChair.position.set(-1.95, 0, 1.08);
  frontChair.rotation.y = 0.44;
  scene.add(frontChair);

  const backChair = createChair('Chaise fond', materials.chairWoodGreen);
  backChair.position.set(-2.45, 0, -2.55);
  backChair.rotation.y = 1.18;
  scene.add(backChair);

  [frontChair, backChair].forEach((chair) => {
    registerSelectable(chair, {
      title: 'Chaise',
      description: 'Chaise simple avec assise, dossier et quatre pieds.',
    });
  });
}

function createChair(name, material) {
  const chair = new THREE.Group();
  chair.name = name;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.58), material);
  seat.position.y = 0.52;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.1), material);
  back.position.set(0, 0.92, -0.28);
  back.rotation.x = -0.12;
  back.castShadow = true;
  back.receiveShadow = true;
  chair.add(back);

  const legGeometry = new THREE.BoxGeometry(0.09, 0.56, 0.09);
  [
    [-0.25, 0.24, -0.22],
    [0.25, 0.24, -0.22],
    [-0.25, 0.24, 0.22],
    [0.25, 0.24, 0.22],
  ].forEach((pos) => {
    const leg = new THREE.Mesh(legGeometry, material);
    leg.position.set(...pos);
    leg.castShadow = true;
    leg.receiveShadow = true;
    chair.add(leg);
  });

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.06), materials.baseboard);
  brace.position.set(0, 0.34, 0.26);
  brace.castShadow = true;
  chair.add(brace);

  return chair;
}

function addTableAndObjects() {
  const table = new THREE.Group();
  table.name = 'Table';
  table.position.set(-0.68, 0, -1.05);
  table.rotation.y = -0.18;

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.72), materials.tableWood);
  top.position.y = 0.78;
  top.castShadow = true;
  top.receiveShadow = true;
  table.add(top);

  const legGeometry = new THREE.BoxGeometry(0.09, 0.74, 0.09);
  [
    [-0.42, 0.38, -0.27],
    [0.42, 0.38, -0.27],
    [-0.42, 0.38, 0.27],
    [0.42, 0.38, 0.27],
  ].forEach((pos) => {
    const leg = new THREE.Mesh(legGeometry, materials.tableWood);
    leg.position.set(...pos);
    leg.castShadow = true;
    leg.receiveShadow = true;
    table.add(leg);
  });

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.13, 28), materials.bowl);
  bowl.position.set(-0.26, 0.91, 0.06);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  table.add(bowl);

  const book = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.25), materials.book);
  book.position.set(0.22, 0.9, 0.1);
  book.rotation.y = 0.16;
  book.castShadow = true;
  book.receiveShadow = true;
  table.add(book);

  const carafe = createCarafe();
  carafe.position.set(0.08, 0.9, -0.2);
  table.add(carafe);

  scene.add(table);
  registerSelectable(table, {
    title: 'Table',
    description: 'Petite table avec bol, livre et carafe stylisée.',
  });

  const lamp = createLamp();
  lamp.position.set(-0.62, 0, -0.78);
  lamp.rotation.y = -0.18;
  scene.add(lamp);
  registerSelectable(lamp, {
    title: 'Lampe',
    description: 'Lampe chaude avec halo transparent animé.',
  });
}

function createCarafe() {
  const carafe = new THREE.Group();
  carafe.name = 'Carafe';

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 14), materials.carafe);
  body.scale.set(0.82, 1.12, 0.82);
  body.position.y = 0.12;
  body.castShadow = true;
  carafe.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 20), materials.carafe);
  neck.position.y = 0.31;
  neck.castShadow = true;
  carafe.add(neck);

  return carafe;
}

function createLamp() {
  const lamp = new THREE.Group();
  lamp.name = 'Lampe';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 24), materials.lampMetal);
  base.position.set(0.35, 0.89, 0.03);
  base.castShadow = true;
  base.receiveShadow = true;
  lamp.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 16), materials.lampMetal);
  stem.position.set(0.35, 1.08, 0.03);
  stem.castShadow = true;
  lamp.add(stem);

  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.28, 28, 1, true), materials.lampShade);
  shade.position.set(0.35, 1.29, 0.03);
  shade.rotation.x = Math.PI;
  shade.castShadow = true;
  lamp.add(shade);

  const bulb = new THREE.PointLight(0xffb45f, params.lampIntensity, 5.5, 1.6);
  bulb.position.set(0.35, 1.18, 0.03);
  bulb.castShadow = true;
  bulb.shadow.mapSize.set(512, 512);
  lamp.add(bulb);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.halo,
      color: 0xffb35a,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      toneMapped: false,
    }),
  );
  halo.position.set(0.35, 1.2, 0.03);
  halo.scale.set(0.8, 0.8, 1);
  lamp.add(halo);

  animated.lampLight = bulb;
  animated.lampHalo = halo;
  return lamp;
}

function addWallDecor() {
  const mirror = createMirror();
  scene.add(mirror);
  registerSelectable(mirror, {
    title: 'Miroir',
    description: 'Miroir mural avec environment map et specular map.',
  });

  const paintings = [
    createPainting('Tableau bleu', new THREE.Vector3(1.58, 2.05, -4.045), 'back', 0.62, 0.48, textures.paintingBlue),
    createPainting('Tableau vert', new THREE.Vector3(2.55, 1.72, -4.045), 'back', 0.5, 0.62, textures.paintingGreen),
    createPainting('Tableau rouge', new THREE.Vector3(-3.535, 2.05, -2.05), 'left', 0.58, 0.72, textures.paintingRed),
  ];

  paintings.forEach((painting) => {
    scene.add(painting);
    registerSelectable(painting, {
      title: 'Tableau',
      description: 'Petit tableau mural abstrait généré par canvas.',
    });
  });
}

function createMirror() {
  const mirror = new THREE.Group();
  mirror.name = 'Miroir';
  mirror.position.set(-1.42, 1.82, -4.035);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.96, 0.08), materials.mirrorFrame);
  frame.castShadow = true;
  frame.receiveShadow = true;
  mirror.add(frame);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.78), materials.mirror);
  glass.position.z = 0.047;
  mirror.add(glass);

  const reflection = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.58),
    new THREE.MeshBasicMaterial({
      map: textures.mirrorGlow,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  reflection.position.z = 0.052;
  mirror.add(reflection);

  animated.mirror = glass;
  animated.mirrorReflection = reflection;
  return mirror;
}

function createPainting(name, position, wall, width, height, map) {
  const painting = new THREE.Group();
  painting.name = name;
  painting.position.copy(position);

  if (wall === 'left') {
    painting.rotation.y = Math.PI / 2;
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.055), materials.paintingFrame);
  frame.castShadow = true;
  frame.receiveShadow = true;
  painting.add(frame);

  const image = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshPhongMaterial({ map, color: 0xffffff, shininess: 6, side: THREE.DoubleSide }),
  );
  image.position.z = 0.032;
  image.castShadow = true;
  painting.add(image);

  return painting;
}

function addSprites() {
  const spriteGroup = new THREE.Group();
  spriteGroup.name = 'Poussieres lumineuses';

  for (let index = 0; index < 72; index += 1) {
    const material = new THREE.SpriteMaterial({
      map: textures.dust,
      color: index % 4 === 0 ? 0xffd483 : 0xf7ecd2,
      transparent: true,
      opacity: randomBetween(0.16, 0.46),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
      toneMapped: false,
    });

    const sprite = new THREE.Sprite(material);
    const nearWindow = index % 3 !== 0;
    sprite.position.set(
      nearWindow ? randomBetween(-0.9, 1.2) : randomBetween(-2.4, 2.4),
      nearWindow ? randomBetween(1.0, 2.45) : randomBetween(0.65, 2.2),
      nearWindow ? randomBetween(-3.55, -1.5) : randomBetween(-2.8, 1.8),
    );
    const size = randomBetween(0.035, 0.115);
    sprite.scale.set(size, size, 1);
    sprite.userData.baseX = sprite.position.x;
    sprite.userData.baseY = sprite.position.y;
    sprite.userData.baseOpacity = material.opacity;
    sprite.userData.phase = Math.random() * Math.PI * 2;
    sprite.userData.speed = randomBetween(0.32, 1.1);
    dustSprites.push(sprite);
    spriteGroup.add(sprite);
  }

  scene.add(spriteGroup);
  animated.spriteGroup = spriteGroup;
}

function createMaterials() {
  return {
    floorWood: new THREE.MeshPhongMaterial({
      color: 0xa96531,
      map: textures.floorWood,
      normalMap: textures.floorNormal,
      normalScale: new THREE.Vector2(0.28, 0.18),
      specularMap: textures.floorSpecular,
      specular: 0x725237,
      shininess: 24,
    }),
    leftWall: new THREE.MeshPhongMaterial({
      color: 0x8fb0d7,
      map: textures.wallBlue,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      shininess: 7,
    }),
    rightWall: new THREE.MeshPhongMaterial({
      color: 0xa1aad5,
      map: textures.wallLavender,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      shininess: 7,
    }),
    backWall: new THREE.MeshPhongMaterial({
      color: 0x91b4d9,
      map: textures.wallBlue,
      normalMap: textures.wallNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      shininess: 7,
    }),
    baseboard: new THREE.MeshPhongMaterial({ color: 0x60411f, map: textures.darkWood, shininess: 10 }),
    doorWood: new THREE.MeshPhongMaterial({ color: 0x76512d, map: textures.doorWood, shininess: 12 }),
    windowFrame: new THREE.MeshPhongMaterial({ color: 0xe2ae42, map: textures.darkWood, shininess: 15 }),
    curtain: new THREE.MeshPhongMaterial({
      color: 0xffdf9c,
      map: textures.curtain,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      shininess: 8,
    }),
    bedWood: new THREE.MeshPhongMaterial({ color: 0xd89225, map: textures.bedWood, shininess: 16 }),
    bedWoodDark: new THREE.MeshPhongMaterial({ color: 0x9a5a22, map: textures.bedWood, shininess: 14 }),
    mattress: new THREE.MeshPhongMaterial({
      color: 0xf3d594,
      map: textures.fabricLight,
      normalMap: textures.coverNormal,
      normalScale: new THREE.Vector2(0.1, 0.1),
      shininess: 10,
    }),
    cover: new THREE.MeshPhongMaterial({
      color: 0xe07a2f,
      map: textures.coverFabric,
      normalMap: textures.coverNormal,
      normalScale: new THREE.Vector2(0.2, 0.16),
      shininess: 14,
    }),
    pillow: new THREE.MeshPhongMaterial({ color: 0xffe2a3, map: textures.fabricLight, shininess: 12 }),
    chairWood: new THREE.MeshPhongMaterial({ color: 0xc67c2f, map: textures.bedWood, shininess: 14 }),
    chairWoodGreen: new THREE.MeshPhongMaterial({ color: 0x7e8b4a, map: textures.darkWood, shininess: 13 }),
    tableWood: new THREE.MeshPhongMaterial({ color: 0x8b542e, map: textures.tableWood, shininess: 15 }),
    bowl: new THREE.MeshPhongMaterial({ color: 0x52714d, specular: 0xf5dea6, shininess: 42 }),
    book: new THREE.MeshPhongMaterial({ color: 0x9b3731, shininess: 18 }),
    carafe: new THREE.MeshPhongMaterial({
      color: 0xa7c8d8,
      transparent: true,
      opacity: 0.58,
      envMap: environmentMap,
      reflectivity: 0.44,
      specularMap: textures.glassSpecular,
      specular: 0xffffff,
      shininess: 92,
    }),
    lampMetal: new THREE.MeshStandardMaterial({
      color: 0x9a713b,
      roughness: 0.32,
      metalness: 0.52,
      envMap: environmentMap,
      envMapIntensity: 0.72,
    }),
    lampShade: new THREE.MeshPhongMaterial({
      color: 0xffc360,
      specularMap: textures.glassSpecular,
      specular: 0xfff0c2,
      shininess: 54,
      side: THREE.DoubleSide,
    }),
    mirrorFrame: new THREE.MeshPhongMaterial({ color: 0xb8712f, map: textures.bedWood, shininess: 22 }),
    mirror: new THREE.MeshPhongMaterial({
      color: 0xc2e2ef,
      emissive: 0x24465b,
      emissiveIntensity: 0.16,
      envMap: environmentMap,
      reflectivity: 0.8,
      specularMap: textures.mirrorSpecular,
      specular: 0xffffff,
      shininess: 100,
      transparent: true,
      opacity: params.mirrorOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    paintingFrame: new THREE.MeshPhongMaterial({ color: 0xbd7a2d, map: textures.darkWood, shininess: 12 }),
  };
}

function createProceduralTextures() {
  const floorWood = createWoodTexture(512, '#9a5d2e', '#e19c45', '#5b301d', 26);
  floorWood.repeat.set(1.2, 4.4);

  const bedWood = createWoodTexture(384, '#cf842a', '#f0bd54', '#7a431e', 15);
  bedWood.repeat.set(1.6, 1.4);

  const tableWood = createWoodTexture(384, '#7d4b2a', '#b87536', '#402415', 16);
  tableWood.repeat.set(1.4, 1.2);

  const darkWood = createWoodTexture(256, '#4b311d', '#886036', '#2d1b12', 10);
  darkWood.repeat.set(1.2, 1.4);

  const doorWood = createWoodTexture(256, '#72502e', '#ab753b', '#422717', 12);
  doorWood.repeat.set(1.1, 1.8);

  const wallBlue = createWallTexture(512, '#7fa8d3', '#bfd0e8', '#537dab');
  wallBlue.repeat.set(1.6, 1.2);

  const wallLavender = createWallTexture(512, '#8d99ca', '#c7c4e6', '#6370a9');
  wallLavender.repeat.set(1.5, 1.2);

  const coverFabric = createFabricTexture(384, '#df7a2a', '#ffb04d', '#a04424');
  coverFabric.repeat.set(1.8, 2.2);

  const fabricLight = createFabricTexture(256, '#f0cf88', '#fff0b7', '#ca9f56');
  fabricLight.repeat.set(1.6, 1.5);

  return {
    floorWood,
    bedWood,
    tableWood,
    darkWood,
    doorWood,
    wallBlue,
    wallLavender,
    coverFabric,
    fabricLight,
    curtain: createCurtainTexture(256),
    sky: createSkyTexture(1024, 512),
    floorNormal: createNormalMap(512, 0.34),
    wallNormal: createNormalMap(384, 0.16),
    coverNormal: createNormalMap(384, 0.22),
    floorSpecular: createSpecularMap(512, 0.28),
    mirrorSpecular: createMirrorSpecularMap(256),
    glassSpecular: createSpecularMap(256, 0.5),
    paintingBlue: createPaintingTexture(256, ['#1e4f9a', '#f4d05a', '#bf482e', '#72a85a']),
    paintingGreen: createPaintingTexture(256, ['#356b50', '#e1b84f', '#30375f', '#c64f38']),
    paintingRed: createPaintingTexture(256, ['#b73b2d', '#f0c36a', '#315f9b', '#2f7a57']),
    halo: createRadialSpriteTexture(256, 'rgba(255, 196, 95, 0.75)', 'rgba(255, 196, 95, 0)'),
    dust: createRadialSpriteTexture(96, 'rgba(255, 235, 180, 0.9)', 'rgba(255, 235, 180, 0)'),
    mirrorGlow: createMirrorGlowTexture(256),
  };
}

function createEnvironmentMap() {
  const faces = [
    createEnvironmentFace('#f4c76d', '#82a6c7', true),
    createEnvironmentFace('#9aa6d7', '#5d6c9f', false),
    createEnvironmentFace('#f4dfb5', '#9fb9df', false),
    createEnvironmentFace('#9a642f', '#4f331d', false),
    createEnvironmentFace('#f1b457', '#83a8c8', true),
    createEnvironmentFace('#7a4d2b', '#233056', false),
  ];
  const cubeTexture = new THREE.CubeTexture(faces);
  cubeTexture.colorSpace = THREE.SRGBColorSpace;
  cubeTexture.needsUpdate = true;
  return cubeTexture;
}

function createEnvironmentFace(top, bottom, glow) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(255, 235, 170, 0.32)';
  ctx.fillRect(0, 30, 64, 3);
  if (glow) {
    const halo = ctx.createRadialGradient(18, 22, 3, 18, 22, 35);
    halo.addColorStop(0, 'rgba(255, 218, 126, 0.8)');
    halo.addColorStop(1, 'rgba(255, 218, 126, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 64, 64);
  }
  return canvas;
}

function createWoodTexture(size, base, light, dark, knots) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const wave = Math.sin(y * 0.045) * 9 + Math.sin(y * 0.014) * 18;
    const alpha = 0.11 + Math.sin(y * 0.08) * 0.04;
    ctx.strokeStyle = `rgba(255, 225, 150, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.28, y + wave, size * 0.66, y - wave * 0.7, size, y + wave * 0.12);
    ctx.stroke();
  }

  for (let index = 0; index < knots; index += 1) {
    const x = randomBetween(18, size - 18);
    const y = randomBetween(18, size - 18);
    const radius = randomBetween(10, 28);
    const gradient = ctx.createRadialGradient(x, y, radius * 0.12, x, y, radius);
    gradient.addColorStop(0, light);
    gradient.addColorStop(0.35, base);
    gradient.addColorStop(1, dark);
    ctx.fillStyle = gradient;
    ctx.globalAlpha = randomBetween(0.14, 0.32);
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.45, radius * 0.52, randomBetween(-0.5, 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  return createCanvasTexture(canvas, true);
}

function createWallTexture(size, base, light, dark) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, light);
  gradient.addColorStop(0.5, base);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let index = 0; index < 90; index += 1) {
    ctx.strokeStyle = index % 2 === 0 ? 'rgba(255, 245, 215, 0.1)' : 'rgba(40, 62, 110, 0.08)';
    ctx.lineWidth = randomBetween(1, 6);
    ctx.beginPath();
    const y = Math.random() * size;
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + index) * randomBetween(4, 18));
    }
    ctx.stroke();
  }

  return createCanvasTexture(canvas, true);
}

function createFabricTexture(size, base, light, dark) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let line = 0; line < size; line += 8) {
    ctx.strokeStyle = 'rgba(255, 242, 190, 0.12)';
    ctx.beginPath();
    ctx.moveTo(0, line);
    ctx.lineTo(size, line + Math.sin(line * 0.2) * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(83, 41, 22, 0.13)';
    ctx.beginPath();
    ctx.moveTo(line, 0);
    ctx.lineTo(line + Math.cos(line * 0.2) * 2, size);
    ctx.stroke();
  }
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.08;
  ctx.fillRect(0, 0, size, size * 0.26);
  ctx.fillStyle = dark;
  ctx.fillRect(0, size * 0.78, size, size * 0.22);
  ctx.globalAlpha = 1;
  return createCanvasTexture(canvas, true);
}

function createCurtainTexture(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, 'rgba(255, 225, 150, 0)');
  gradient.addColorStop(0.22, 'rgba(255, 221, 140, 0.42)');
  gradient.addColorStop(0.5, 'rgba(255, 237, 182, 0.18)');
  gradient.addColorStop(0.78, 'rgba(255, 221, 140, 0.42)');
  gradient.addColorStop(1, 'rgba(255, 225, 150, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  for (let x = 12; x < size; x += 24) {
    ctx.strokeStyle = 'rgba(138, 84, 38, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 12, size * 0.3, x - 10, size * 0.7, x + 8, size);
    ctx.stroke();
  }
  return createCanvasTexture(canvas, true);
}

function createSkyTexture(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#79add5');
  gradient.addColorStop(0.48, '#d8e8f2');
  gradient.addColorStop(1, '#f0c46d');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const sun = ctx.createRadialGradient(width * 0.32, height * 0.42, 5, width * 0.32, height * 0.42, 210);
  sun.addColorStop(0, 'rgba(255, 224, 130, 0.86)');
  sun.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.28;
  for (let index = 0; index < 32; index += 1) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(
      randomBetween(0, width),
      randomBetween(45, height * 0.62),
      randomBetween(28, 85),
      randomBetween(6, 20),
      randomBetween(-0.25, 0.25),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return createCanvasTexture(canvas, true);
}

function createPaintingTexture(size, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);
  for (let index = 0; index < 18; index += 1) {
    ctx.fillStyle = palette[index % palette.length];
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(
      randomBetween(20, size - 20),
      randomBetween(20, size - 20),
      randomBetween(18, 70),
      randomBetween(8, 35),
      randomBetween(-0.8, 0.8),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return createCanvasTexture(canvas, true);
}

function createNormalMap(size, strength) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const grain = Math.sin(x * 0.07) + Math.cos(y * 0.05) + (Math.random() - 0.5) * 0.55;
      image.data[index] = 128 + grain * 54 * strength;
      image.data[index + 1] = 128 + Math.sin((x + y) * 0.035) * 46 * strength;
      image.data[index + 2] = 226;
      image.data[index + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return createCanvasTexture(canvas, false);
}

function createSpecularMap(size, strength) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#191919';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 9) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 + strength * 0.22})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + Math.sin(y * 0.08) * 14);
    ctx.stroke();
  }
  return createCanvasTexture(canvas, false);
}

function createMirrorSpecularMap(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size * 0.32, size * 0.28, 4, size * 0.32, size * 0.28, size * 0.62);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.34, '#8e8e8e');
  gradient.addColorStop(1, '#1c1c1c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return createCanvasTexture(canvas, false);
}

function createRadialSpriteTexture(size, centerColor, edgeColor) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, centerColor);
  gradient.addColorStop(1, edgeColor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return createCanvasTexture(canvas, true);
}

function createMirrorGlowTexture(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, 'rgba(255, 246, 198, 0.5)');
  gradient.addColorStop(0.42, 'rgba(147, 190, 217, 0.18)');
  gradient.addColorStop(1, 'rgba(60, 80, 130, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return createCanvasTexture(canvas, true);
}

function createCanvasTexture(canvas, srgb) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  if (srgb) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  return texture;
}

function registerSelectable(root, meta) {
  root.userData.selectableMeta = meta;
  root.traverse((child) => {
    if (child.isMesh || child.isSprite) {
      child.userData.selectTarget = root;
      clickableObjects.push(child);
    }
  });
}

function bindEvents() {
  window.addEventListener('resize', resizeRenderer);
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  resetCameraButton.addEventListener('click', resetCamera);

  controlsInputs.windowIntensity.addEventListener('input', () => {
    params.windowIntensity = Number(controlsInputs.windowIntensity.value);
    animated.windowLight.intensity = params.windowIntensity;
  });

  controlsInputs.lampIntensity.addEventListener('input', () => {
    params.lampIntensity = Number(controlsInputs.lampIntensity.value);
    animated.lampLight.intensity = params.lampIntensity;
  });

  controlsInputs.fogDensity.addEventListener('input', () => {
    params.fogDensity = Number(controlsInputs.fogDensity.value);
    scene.fog.density = params.fogDensity;
  });

  controlsInputs.mirrorOpacity.addEventListener('input', () => {
    params.mirrorOpacity = Number(controlsInputs.mirrorOpacity.value);
    materials.mirror.opacity = params.mirrorOpacity;
    materials.mirror.reflectivity = 0.28 + params.mirrorOpacity * 0.9;
    animated.mirrorReflection.material.opacity = params.mirrorOpacity * 0.55;
  });

  controlsInputs.animationSpeed.addEventListener('input', () => {
    params.animationSpeed = Number(controlsInputs.animationSpeed.value);
  });

  controlsInputs.spritesVisible.addEventListener('change', () => {
    params.spritesVisible = controlsInputs.spritesVisible.checked;
    animated.spriteGroup.visible = params.spritesVisible;
  });
}

function handlePointerDown(event) {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(clickableObjects, true);
  const selected = hits.find((hit) => hit.object.userData.selectTarget);
  if (!selected) {
    selectedObjectLabel.textContent = 'Aucun';
    selectedDescription.textContent = 'Cliquez sur un meuble ou une surface de la chambre.';
    return;
  }

  const target = selected.object.userData.selectTarget;
  const meta = target.userData.selectableMeta;
  selectedObjectLabel.textContent = meta.title;
  selectedDescription.textContent = meta.description;
}

function resetCamera() {
  camera.position.copy(initialCameraPosition);
  orbitControls.target.copy(initialTarget);
  orbitControls.update();
}

function resizeRenderer() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  animationTime += delta * params.animationSpeed;

  animateDust(animationTime);
  animateLamp(animationTime);
  animateCurtains(animationTime);
  animateMirror(animationTime);

  orbitControls.update();
  renderer.render(scene, camera);
}

function animateDust(time) {
  dustSprites.forEach((sprite) => {
    const phase = sprite.userData.phase;
    sprite.position.y = sprite.userData.baseY + Math.sin(time * sprite.userData.speed + phase) * 0.055;
    sprite.position.x = sprite.userData.baseX + Math.cos(time * sprite.userData.speed * 0.7 + phase) * 0.035;
    sprite.material.opacity = sprite.userData.baseOpacity * (0.72 + Math.sin(time * 1.55 + phase) * 0.24);
  });
}

function animateLamp(time) {
  const flicker = 0.96 + Math.sin(time * 2.1) * 0.025 + Math.sin(time * 0.75) * 0.02;
  animated.lampLight.intensity = params.lampIntensity * flicker;
  animated.lampHalo.material.opacity = (0.2 + params.lampIntensity * 0.08) * flicker;
  animated.lampHalo.scale.setScalar(0.74 + Math.sin(time * 1.2) * 0.035);
}

function animateCurtains(time) {
  animated.curtainLeft.rotation.z = 0.05 + Math.sin(time * 0.76) * 0.025;
  animated.curtainRight.rotation.z = -0.05 - Math.sin(time * 0.72) * 0.025;
  animated.curtainLeft.material.opacity = 0.46 + Math.sin(time * 0.6) * 0.04;
  animated.curtainRight.material.opacity = 0.46 + Math.cos(time * 0.58) * 0.04;
}

function animateMirror(time) {
  animated.mirror.material.opacity = params.mirrorOpacity + Math.sin(time * 0.9) * 0.025;
  animated.mirrorReflection.material.opacity = params.mirrorOpacity * (0.43 + Math.sin(time * 0.8) * 0.08);
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

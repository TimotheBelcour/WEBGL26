import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.querySelector('#scene-container');
const selectedObjectLabel = document.querySelector('#selected-object');
const selectedDescription = document.querySelector('#selected-description');
const resetCameraButton = document.querySelector('#reset-camera');
const candleSlider = document.querySelector('#candle-intensity');
const globeSlider = document.querySelector('#globe-intensity');
const clockSlider = document.querySelector('#clock-speed');
const starsToggle = document.querySelector('#stars-toggle');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06070d);
scene.fog = new THREE.FogExp2(0x06070d, 0.025);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
);
const initialCameraPosition = new THREE.Vector3(4.6, 3.25, 6.6);
const initialTarget = new THREE.Vector3(0, 1.45, -0.35);
camera.position.copy(initialCameraPosition);
camera.lookAt(initialTarget);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = false;
controls.minDistance = 4.2;
controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.copy(initialTarget);
controls.update();

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clickableObjects = [];
const starSprites = [];
const animatedObjects = {
  flameGroup: null,
  candleLight: null,
  globeGroup: null,
  globeLight: null,
  clockHand: null,
  starGroup: null,
};

const tableTopY = 1.02;
const materials = createMaterials();

buildScene();
bindEvents();
animate();

function buildScene() {
  addLights();
  addRoom();
  addTable();
  addBook();
  addTelescope();
  addGlobe();
  addAstronomicalClock();
  addCandle();
  addAstronomyCards();
}

function addLights() {
  const ambient = new THREE.AmbientLight(0x6d7890, 0.24);
  scene.add(ambient);

  const softMoonDirection = new THREE.DirectionalLight(0x8fb2ff, 0.38);
  softMoonDirection.position.set(-3, 5, -4);
  scene.add(softMoonDirection);
}

function addRoom() {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 5.4),
    new THREE.MeshStandardMaterial({
      color: 0x11111a,
      roughness: 0.95,
      metalness: 0,
    }),
  );
  wall.position.set(0, 2.45, -3.18);
  wall.receiveShadow = true;
  scene.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x0c0a08,
      roughness: 0.9,
      metalness: 0,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.03, 0.45);
  floor.receiveShadow = true;
  scene.add(floor);

  const windowGroup = new THREE.Group();
  windowGroup.name = 'Fenetre etoilee';
  windowGroup.position.set(0, 2.75, -3.1);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(3.35, 2.05),
    new THREE.MeshBasicMaterial({
      color: 0x020714,
      fog: false,
    }),
  );
  sky.position.z = -0.035;
  windowGroup.add(sky);

  addWindowStars(windowGroup);

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x1c120c,
    roughness: 0.68,
  });
  const framePieces = [
    [0, 1.1, 3.65, 0.13, 0.14],
    [0, -1.1, 3.65, 0.13, 0.14],
    [-1.82, 0, 0.13, 2.28, 0.14],
    [1.82, 0, 0.13, 2.28, 0.14],
    [0, 0, 0.09, 2.2, 0.12],
    [0, 0, 3.5, 0.08, 0.12],
  ];

  framePieces.forEach(([x, y, width, height, depth]) => {
    const piece = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      frameMaterial,
    );
    piece.position.set(x, y, 0.02);
    piece.castShadow = true;
    windowGroup.add(piece);
  });

  markSelectable(windowGroup, {
    title: 'Fenêtre étoilée',
    description: 'Ouverture vers le ciel nocturne et les étoiles.',
  });
  scene.add(windowGroup);
}

function addWindowStars(windowGroup) {
  const starTexture = createRadialTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.45, 'rgba(210, 225, 255, 0.8)'],
    [1, 'rgba(255, 255, 255, 0)'],
  ]);
  const starGroup = new THREE.Group();
  starGroup.name = 'Ciel etoile';

  for (let index = 0; index < 64; index += 1) {
    const material = new THREE.SpriteMaterial({
      map: starTexture,
      color: 0xdfe8ff,
      transparent: true,
      opacity: randomBetween(0.5, 0.95),
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const star = new THREE.Sprite(material);
    const size = randomBetween(0.025, 0.075);
    star.position.set(
      randomBetween(-1.48, 1.48),
      randomBetween(-0.84, 0.86),
      -0.015,
    );
    star.scale.set(size, size, 1);
    star.userData.baseOpacity = material.opacity;
    star.userData.baseScale = size;
    star.userData.phase = Math.random() * Math.PI * 2;
    star.userData.speed = randomBetween(0.6, 1.5);
    starSprites.push(star);
    starGroup.add(star);
  }

  animatedObjects.starGroup = starGroup;
  windowGroup.add(starGroup);
}

function addTable() {
  const tableGroup = new THREE.Group();
  tableGroup.name = 'Table ancienne';

  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.34, 3.45),
    materials.darkWood,
  );
  tableTop.position.set(0, 0.86, 0.55);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const legPositions = [
    [-3.3, 0.35, -0.82],
    [3.3, 0.35, -0.82],
    [-3.3, 0.35, 1.88],
    [3.3, 0.35, 1.88],
  ];
  legPositions.forEach((position) => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.95, 0.34),
      materials.darkWood,
    );
    leg.position.set(...position);
    leg.castShadow = true;
    leg.receiveShadow = true;
    tableGroup.add(leg);
  });

  const frontEdge = new THREE.Mesh(
    new THREE.BoxGeometry(7.55, 0.18, 0.22),
    materials.deepWood,
  );
  frontEdge.position.set(0, 0.62, 2.28);
  frontEdge.castShadow = true;
  tableGroup.add(frontEdge);

  scene.add(tableGroup);
}

function addBook() {
  const book = new THREE.Group();
  book.name = 'Livre d observations';
  book.position.set(-1.45, tableTopY + 0.02, 0.36);
  book.rotation.y = -0.18;

  const coverLeft = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.055, 1.62),
    materials.bookCover,
  );
  coverLeft.position.set(-0.4, 0, 0);
  coverLeft.rotation.z = 0.08;
  coverLeft.castShadow = true;
  book.add(coverLeft);

  const coverRight = coverLeft.clone();
  coverRight.position.x = 0.4;
  coverRight.rotation.z = -0.08;
  book.add(coverRight);

  const leftPage = createBookPage(-1);
  const rightPage = createBookPage(1);
  leftPage.position.x = -0.35;
  rightPage.position.x = 0.35;
  book.add(leftPage, rightPage);

  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.08, 1.68),
    materials.leatherDark,
  );
  spine.position.y = 0.035;
  spine.castShadow = true;
  book.add(spine);

  markSelectable(book, {
    title: 'Livre',
    description: 'Livre d’observations',
  });
  scene.add(book);
}

function createBookPage(side) {
  const pageGroup = new THREE.Group();
  pageGroup.rotation.z = side * -0.12;

  const page = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.035, 1.52),
    materials.oldPaper,
  );
  page.position.y = 0.055;
  page.castShadow = true;
  page.receiveShadow = true;
  pageGroup.add(page);

  for (let index = 0; index < 7; index += 1) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(randomBetween(0.48, 0.86), 0.008, 0.018),
      materials.ink,
    );
    line.position.set(
      side * randomBetween(0.02, 0.08),
      0.08,
      -0.5 + index * 0.15,
    );
    line.castShadow = false;
    pageGroup.add(line);
  }

  const marginLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.009, 1.18),
    materials.pageLine,
  );
  marginLine.position.set(side * -0.42, 0.081, 0);
  pageGroup.add(marginLine);

  return pageGroup;
}

function addTelescope() {
  const telescope = new THREE.Group();
  telescope.name = 'Telescope ancien';
  telescope.position.set(1.45, tableTopY + 0.02, 0.48);
  telescope.rotation.y = -0.08;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.08, 28),
    materials.brass,
  );
  base.position.y = 0.04;
  base.castShadow = true;
  telescope.add(base);

  const support = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 0.7, 12),
    materials.darkMetal,
  );
  support.position.y = 0.4;
  support.castShadow = true;
  telescope.add(support);

  const hinge = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 18, 12),
    materials.polishedBrass,
  );
  hinge.position.y = 0.77;
  hinge.castShadow = true;
  telescope.add(hinge);

  const legs = [
    [0.38, 0.18, 0.28, 0.65],
    [-0.38, 0.18, 0.2, -0.3],
    [0.08, 0.18, -0.48, -0.85],
  ];
  legs.forEach(([x, y, z, rotationZ]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.045, 0.82, 8),
      materials.darkMetal,
    );
    leg.position.set(x, y, z);
    leg.rotation.set(0.72, 0, rotationZ);
    leg.castShadow = true;
    telescope.add(leg);
  });

  const opticalTube = new THREE.Group();
  opticalTube.position.y = 0.8;

  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 1.85, 28),
    materials.brass,
  );
  tube.rotation.z = Math.PI / 2;
  tube.castShadow = true;
  opticalTube.add(tube);

  const ringPositions = [-0.74, -0.24, 0.42, 0.82];
  ringPositions.forEach((x) => {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.205, 0.085, 28),
      materials.polishedBrass,
    );
    ring.rotation.z = Math.PI / 2;
    ring.position.x = x;
    ring.castShadow = true;
    opticalTube.add(ring);
  });

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.045, 28),
    materials.lensGlass,
  );
  lens.rotation.z = Math.PI / 2;
  lens.position.x = 0.96;
  opticalTube.add(lens);

  const eyepiece = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.115, 0.34, 24),
    materials.darkMetal,
  );
  eyepiece.rotation.z = Math.PI / 2;
  eyepiece.position.x = -1.05;
  eyepiece.castShadow = true;
  opticalTube.add(eyepiece);

  telescope.add(opticalTube);
  aimLocalXAxisAt(
    opticalTube,
    telescope,
    new THREE.Vector3(0.25, 3.15, -3.22),
  );

  markSelectable(telescope, {
    title: 'Télescope ancien',
    description: 'Instrument orienté vers la fenêtre pour observer les étoiles.',
  });
  scene.add(telescope);
}

function addGlobe() {
  const globe = new THREE.Group();
  globe.name = 'Globe lunaire lumineux';
  globe.position.set(-0.62, tableTopY + 0.36, -0.72);

  const haloTexture = createRadialTexture([
    [0, 'rgba(190, 220, 255, 0.55)'],
    [0.45, 'rgba(112, 155, 255, 0.18)'],
    [1, 'rgba(112, 155, 255, 0)'],
  ]);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTexture,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  halo.scale.set(1.75, 1.75, 1);
  halo.position.y = 0.16;
  globe.add(halo);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 36, 18),
    materials.lunarGlobe,
  );
  moon.position.y = 0.18;
  moon.castShadow = true;
  globe.add(moon);

  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.012, 8, 48),
    materials.silverFrame,
  );
  orbit.rotation.set(Math.PI / 2, 0.24, 0);
  orbit.position.y = 0.18;
  orbit.castShadow = true;
  globe.add(orbit);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 0.42, 12),
    materials.silverFrame,
  );
  stem.position.y = -0.2;
  stem.castShadow = true;
  globe.add(stem);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.42, 0.08, 28),
    materials.silverFrame,
  );
  base.position.y = -0.43;
  base.castShadow = true;
  globe.add(base);

  const globeLight = new THREE.PointLight(0x98bdff, 1.55, 5.4, 1.7);
  globeLight.position.set(0, 0.25, 0);
  globeLight.castShadow = true;
  globeLight.shadow.mapSize.set(512, 512);
  globe.add(globeLight);

  animatedObjects.globeGroup = globe;
  animatedObjects.globeLight = globeLight;

  markSelectable(globe, {
    title: 'Globe lunaire',
    description: 'Globe lunaire lumineux',
  });
  scene.add(globe);
}

function aimLocalXAxisAt(object, parent, targetWorldPosition) {
  parent.updateMatrixWorld(true);
  object.updateMatrixWorld(true);

  const objectWorldPosition = new THREE.Vector3();
  object.getWorldPosition(objectWorldPosition);

  const worldDirection = targetWorldPosition
    .clone()
    .sub(objectWorldPosition)
    .normalize();
  const parentWorldQuaternion = new THREE.Quaternion();
  parent.getWorldQuaternion(parentWorldQuaternion);

  const localDirection = worldDirection.applyQuaternion(
    parentWorldQuaternion.invert(),
  );
  object.quaternion.setFromUnitVectors(
    new THREE.Vector3(1, 0, 0),
    localDirection.normalize(),
  );
}

function addAstronomicalClock() {
  const astronomicalClock = new THREE.Group();
  astronomicalClock.name = 'Horloge astronomique';
  astronomicalClock.position.set(2.12, tableTopY + 0.72, 0.78);
  astronomicalClock.rotation.y = -0.34;
  astronomicalClock.scale.setScalar(0.9);

  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 0.055, 48),
    materials.clockFace,
  );
  face.rotation.x = Math.PI / 2;
  face.castShadow = true;
  face.receiveShadow = true;
  astronomicalClock.add(face);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.018, 10, 72),
    materials.polishedBrass,
  );
  outerRing.castShadow = true;
  astronomicalClock.add(outerRing);

  const middleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.01, 8, 64),
    materials.brass,
  );
  middleRing.position.z = 0.035;
  astronomicalClock.add(middleRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.007, 8, 48),
    materials.silverFrame,
  );
  innerRing.position.z = 0.04;
  astronomicalClock.add(innerRing);

  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(index % 3 === 0 ? 0.026 : 0.018, 10, 8),
      index % 3 === 0 ? materials.polishedBrass : materials.silverFrame,
    );
    marker.position.set(Math.cos(angle) * 0.36, Math.sin(angle) * 0.36, 0.06);
    marker.castShadow = true;
    astronomicalClock.add(marker);
  }

  const smallStars = [
    [-0.12, 0.18],
    [0.1, 0.11],
    [0.2, -0.08],
    [-0.22, -0.1],
  ];
  smallStars.forEach(([x, y]) => {
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      materials.clockStar,
    );
    star.position.set(x, y, 0.065);
    astronomicalClock.add(star);
  });

  const handPivot = new THREE.Group();
  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.34, 0.025),
    materials.polishedBrass,
  );
  hand.position.y = 0.17;
  hand.castShadow = true;
  handPivot.add(hand);

  const counterWeight = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.13, 0.022),
    materials.brass,
  );
  counterWeight.position.y = -0.065;
  handPivot.add(counterWeight);

  const centerPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 16, 10),
    materials.polishedBrass,
  );
  centerPin.castShadow = true;
  handPivot.add(centerPin);
  handPivot.position.z = 0.085;
  animatedObjects.clockHand = handPivot;
  astronomicalClock.add(handPivot);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.46, 12),
    materials.darkMetal,
  );
  stem.position.y = -0.56;
  stem.castShadow = true;
  astronomicalClock.add(stem);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.42, 0.07, 28),
    materials.brass,
  );
  foot.position.y = -0.8;
  foot.castShadow = true;
  foot.receiveShadow = true;
  astronomicalClock.add(foot);

  markSelectable(astronomicalClock, {
    title: 'Horloge astronomique',
    description:
      'Instrument stylisé représentant le passage du temps et l’observation du ciel.',
  });
  scene.add(astronomicalClock);
}

function addCandle() {
  const candle = new THREE.Group();
  candle.name = 'Bougie';
  candle.position.set(-2.78, tableTopY + 0.2, 0.92);

  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.42, 28),
    materials.candleWax,
  );
  wax.castShadow = true;
  wax.receiveShadow = true;
  candle.add(wax);

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8),
    materials.wick,
  );
  wick.position.y = 0.27;
  candle.add(wick);

  const flameGroup = new THREE.Group();
  flameGroup.position.y = 0.42;

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.28, 18),
    materials.outerFlame,
  );
  outerFlame.position.y = 0.1;
  flameGroup.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.045, 0.19, 16),
    materials.innerFlame,
  );
  innerFlame.position.y = 0.075;
  flameGroup.add(innerFlame);
  candle.add(flameGroup);

  const candleLight = new THREE.PointLight(0xffa857, 2.35, 7.2, 1.45);
  candleLight.position.set(0, 0.58, 0.06);
  candleLight.castShadow = true;
  candleLight.shadow.mapSize.set(512, 512);
  candle.add(candleLight);

  animatedObjects.flameGroup = flameGroup;
  animatedObjects.candleLight = candleLight;

  markSelectable(candle, {
    title: 'Bougie',
    description: 'Bougie',
  });
  scene.add(candle);
}

function addAstronomyCards() {
  const cards = [
    {
      position: [-2.45, tableTopY + 0.045, -0.55],
      rotation: 0.24,
      size: [1.25, 0.86],
      pattern: 'orbit',
    },
    {
      position: [0.2, tableTopY + 0.05, 1.23],
      rotation: -0.1,
      size: [1.3, 0.82],
      pattern: 'parchment',
    },
    {
      position: [1.42, tableTopY + 0.055, 1.18],
      rotation: 0.18,
      size: [1.05, 0.72],
      pattern: 'notes',
    },
  ];

  cards.forEach((card) => {
    const group = createAstronomyCard(card);
    markSelectable(group, {
      title: 'Carte',
      description: 'Carte astronomique',
    });
    scene.add(group);
  });
}

function createAstronomyCard({ position, rotation, size, pattern }) {
  const group = new THREE.Group();
  group.name = 'Carte astronomique';
  group.position.set(...position);
  group.rotation.y = rotation;

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], 0.025, size[1]),
    materials.oldPaper,
  );
  paper.castShadow = true;
  paper.receiveShadow = true;
  group.add(paper);

  if (pattern === 'orbit') {
    group.add(createCircleLine(0.25, 0, 0));
    group.add(createCircleLine(0.38, 0, 0));
    group.add(createCircleLine(0.12, -0.22, 0.12));
  }

  if (pattern === 'parchment') {
    for (let index = 0; index < 4; index += 1) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.48 + index * 0.08, 0.006, 0.014),
        materials.pageLine,
      );
      line.position.set(-0.08, 0.04, -0.2 + index * 0.13);
      line.rotation.y = index % 2 === 0 ? 0.03 : -0.025;
      group.add(line);
    }
  }

  if (pattern === 'notes') {
    for (let index = 0; index < 5; index += 1) {
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(randomBetween(0.36, 0.72), 0.006, 0.018),
        materials.ink,
      );
      note.position.set(-0.1, 0.04, -0.24 + index * 0.12);
      group.add(note);
    }
  }

  return group;
}

function createCircleLine(radius, x, z) {
  const points = [];
  for (let index = 0; index <= 64; index += 1) {
    const angle = (index / 64) * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        x + Math.cos(angle) * radius,
        0.041,
        z + Math.sin(angle) * radius,
      ),
    );
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geometry, materials.inkLine);
}

function createMaterials() {
  const woodTexture = createWoodTexture();
  woodTexture.wrapS = THREE.RepeatWrapping;
  woodTexture.wrapT = THREE.RepeatWrapping;
  woodTexture.repeat.set(4, 2);

  const paperTexture = createPaperTexture();
  paperTexture.wrapS = THREE.RepeatWrapping;
  paperTexture.wrapT = THREE.RepeatWrapping;
  paperTexture.repeat.set(1.6, 1.2);

  return {
    darkWood: new THREE.MeshStandardMaterial({
      color: 0x4a2615,
      map: woodTexture,
      roughness: 0.72,
      metalness: 0.02,
    }),
    deepWood: new THREE.MeshStandardMaterial({
      color: 0x21110a,
      roughness: 0.8,
    }),
    oldPaper: new THREE.MeshStandardMaterial({
      color: 0xd2bf91,
      map: paperTexture,
      roughness: 0.88,
    }),
    bookCover: new THREE.MeshStandardMaterial({
      color: 0x3b1112,
      roughness: 0.62,
    }),
    leatherDark: new THREE.MeshStandardMaterial({
      color: 0x1c0a08,
      roughness: 0.7,
    }),
    ink: new THREE.MeshBasicMaterial({ color: 0x2b2118 }),
    inkLine: new THREE.LineBasicMaterial({ color: 0x2b2118 }),
    pageLine: new THREE.MeshBasicMaterial({ color: 0x80694f }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xb68435,
      roughness: 0.35,
      metalness: 0.72,
    }),
    polishedBrass: new THREE.MeshStandardMaterial({
      color: 0xd6a348,
      roughness: 0.24,
      metalness: 0.82,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x15110f,
      roughness: 0.42,
      metalness: 0.64,
    }),
    lensGlass: new THREE.MeshStandardMaterial({
      color: 0x7ea5c6,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.54,
    }),
    lunarGlobe: new THREE.MeshStandardMaterial({
      color: 0xdce9ff,
      emissive: 0x7d9dff,
      emissiveIntensity: 0.95,
      roughness: 0.5,
    }),
    silverFrame: new THREE.MeshStandardMaterial({
      color: 0x9da8b7,
      roughness: 0.28,
      metalness: 0.72,
    }),
    clockFace: new THREE.MeshStandardMaterial({
      color: 0x2a170f,
      roughness: 0.38,
      metalness: 0.42,
    }),
    clockStar: new THREE.MeshStandardMaterial({
      color: 0xc8d7ff,
      emissive: 0x3e62aa,
      emissiveIntensity: 0.35,
      roughness: 0.28,
    }),
    candleWax: new THREE.MeshStandardMaterial({
      color: 0xe8d7b8,
      roughness: 0.78,
    }),
    wick: new THREE.MeshBasicMaterial({ color: 0x20140d }),
    outerFlame: new THREE.MeshBasicMaterial({
      color: 0xff7d22,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    }),
    innerFlame: new THREE.MeshBasicMaterial({
      color: 0xfff0a6,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    }),
  };
}

function animate() {
  const elapsed = clock.getElapsedTime();
  const candleIntensity = Number(candleSlider.value);
  const globeIntensity = Number(globeSlider.value);
  const clockSpeed = Number(clockSlider.value);

  if (animatedObjects.flameGroup && animatedObjects.candleLight) {
    const flicker = 1 + Math.sin(elapsed * 8.5) * 0.055 + Math.sin(elapsed * 17) * 0.025;
    animatedObjects.flameGroup.scale.set(
      0.96 + Math.sin(elapsed * 10.4) * 0.04,
      flicker,
      0.96 + Math.cos(elapsed * 9.2) * 0.04,
    );
    animatedObjects.flameGroup.rotation.z = Math.sin(elapsed * 11) * 0.045;
    animatedObjects.candleLight.intensity =
      candleIntensity * (1 + Math.sin(elapsed * 7.5) * 0.055);
  }

  if (animatedObjects.globeGroup && animatedObjects.globeLight) {
    animatedObjects.globeGroup.rotation.y = elapsed * 0.16;
    animatedObjects.globeLight.intensity =
      globeIntensity * (1 + Math.sin(elapsed * 1.2) * 0.035);
  }

  if (animatedObjects.clockHand) {
    animatedObjects.clockHand.rotation.z = elapsed * 0.22 * clockSpeed;
  }

  starSprites.forEach((star) => {
    if (!animatedObjects.starGroup.visible) {
      return;
    }
    const pulse =
      0.78 + Math.sin(elapsed * star.userData.speed + star.userData.phase) * 0.22;
    star.material.opacity = star.userData.baseOpacity * pulse;
    const scale = star.userData.baseScale * (0.88 + pulse * 0.16);
    star.scale.set(scale, scale, 1);
  });

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function bindEvents() {
  window.addEventListener('resize', onWindowResize);
  renderer.domElement.addEventListener('click', onSceneClick);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  resetCameraButton.addEventListener('click', resetCamera);
  starsToggle.addEventListener('change', () => {
    animatedObjects.starGroup.visible = starsToggle.checked;
  });
}

function onSceneClick(event) {
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(clickableObjects, false);

  if (intersections.length === 0) {
    setSelection({
      title: 'Aucun',
      description: 'Cliquez sur un objet de la table.',
    });
    return;
  }

  const selection = findSelection(intersections[0].object);
  setSelection(selection);
}

function onPointerMove(event) {
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(clickableObjects, false);
  renderer.domElement.style.cursor = intersections.length > 0 ? 'pointer' : 'default';
}

function updatePointer(event) {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
}

function setSelection(selection) {
  selectedObjectLabel.textContent = selection.title;
  selectedDescription.textContent = selection.description;
}

function findSelection(object) {
  let current = object;
  while (current) {
    if (current.userData.selection) {
      return current.userData.selection;
    }
    current = current.parent;
  }
  return {
    title: 'Objet',
    description: 'Objet de la scène',
  };
}

function resetCamera() {
  camera.position.copy(initialCameraPosition);
  controls.target.copy(initialTarget);
  controls.update();
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function markSelectable(root, selection) {
  root.userData.selection = selection;
  root.traverse((child) => {
    child.userData.selection = child.userData.selection || selection;
    if (child.isMesh || child.isSprite) {
      clickableObjects.push(child);
    }
    if (child.isMesh) {
      child.castShadow = child.castShadow || false;
      child.receiveShadow = child.receiveShadow || false;
    }
  });
}

function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#3a1e12';
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 1) {
    const wave = Math.sin(y * 0.08) * 12 + Math.sin(y * 0.017) * 22;
    context.fillStyle = `rgba(120, 66, 33, ${0.11 + Math.sin(y * 0.13) * 0.035})`;
    context.fillRect(0, y, canvas.width, 1);
    context.fillStyle = 'rgba(20, 8, 4, 0.18)';
    context.fillRect((wave + 512) % 512, y, 120, 1);
  }

  for (let index = 0; index < 36; index += 1) {
    context.strokeStyle = `rgba(30, 12, 6, ${randomBetween(0.1, 0.25)})`;
    context.lineWidth = randomBetween(1, 3);
    context.beginPath();
    const y = randomBetween(0, canvas.height);
    context.moveTo(0, y);
    context.bezierCurveTo(120, y + randomBetween(-12, 12), 360, y + randomBetween(-18, 18), 512, y);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createPaperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#d7c392';
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let index = 0; index < 900; index += 1) {
    const lightness = Math.floor(randomBetween(110, 210));
    context.fillStyle = `rgba(${lightness}, ${Math.floor(lightness * 0.86)}, ${Math.floor(lightness * 0.58)}, 0.12)`;
    context.fillRect(
      randomBetween(0, canvas.width),
      randomBetween(0, canvas.height),
      randomBetween(1, 3),
      randomBetween(1, 3),
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createRadialTexture(colorStops) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  colorStops.forEach(([stop, color]) => gradient.addColorStop(stop, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

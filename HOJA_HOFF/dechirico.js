"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";
import { Reflector } from "three/addons/objects/Reflector.js";


var camera,
  renderer,
  cameraControls,
  clock = new THREE.Timer();
window.scene = new THREE.Scene();

// ---------------------------
// Mirror (plan) temps réel
// ---------------------------
let mirror;


var smokeParticles = [];

const textureLoader = new THREE.TextureLoader();

// Textures MUR + NORMAL MAP
const wallTexture = textureLoader.load("textures/muret.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(15, 1);
  // Évite les artefacts de filtrage quand on “zoome”/réutilise des tuiles
  tex.minFilter = THREE.LinearMipMapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  // Réduit les artefacts de bordure lors du tiling (lignes/“seams”)
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 8);

});

const wallNormalTexture = textureLoader.load(
  "textures/muret_normal.png",
  (tex) => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(15, 1);
    // Normal map: rester en linéaire (pas de colorSpace sRGB)
  },
);

// Textures MUR + SPECULAR MAP
const wallSpecularTexture = textureLoader.load(
  "textures/muret_specular.png",
  (tex) => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(15, 1);
    tex.minFilter = THREE.LinearMipMapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 8);
  },
);


// Charger l'item 3D de la statue
function addMirror() {
  // Plan miroir (à gauche de la statue) avec reflet temps réel via THREE.Reflector
  const mirrorSize = { w: 70, h: 80 };

  // Position miroir : à gauche de la statue (statue à x=20)
  // On place un peu devant (z proche de la statue) pour être visible.
  const mirrorX = 70;
  const mirrorY = 40;
  const mirrorZ = 80;

  const geometry = new THREE.PlaneGeometry(mirrorSize.w, mirrorSize.h);

  // Reflector gère automatiquement la caméra de réflexion + clipping
  mirror = new Reflector(geometry, {
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0xAFC7FF,
    clipBias: 0.01,
  });

  mirror.position.set(mirrorX, mirrorY, mirrorZ);

  // Le miroir doit faire face vers la statue
  mirror.rotation.y = Math.PI / -6;

  mirror.material.transparent = true;
  mirror.material.opacity = 0.95;

  window.scene.add(mirror);
}


// Charger l'item 3D de la statue
function drawStatue() {
  var loader = new OBJLoader();
  var textureLoader = new THREE.TextureLoader();

  // Environment map (cube) pour la statue
  const cubeTextureLoader = new THREE.CubeTextureLoader();
  const envMap = cubeTextureLoader.load([
    "textures/skybox/px.png",
    "textures/skybox/nx.png",
    "textures/skybox/py.png",
    "textures/skybox/ny.png",
    "textures/skybox/pz.png",
    "textures/skybox/nz.png",
  ]);

  // Charger les textures
  var baseColorTexture = textureLoader.load("textures/statue.png");
  var normalTexture = textureLoader.load("textures/statue_normal.png");
  var specularTexture = textureLoader.load("textures/statue_specular.png");

  // Créer le matériau avec les textures + envMap
  var material = new THREE.MeshPhongMaterial({
    map: baseColorTexture,
    normalMap: normalTexture,
    specularMap: specularTexture,
    envMap: envMap,
    reflectivity: 0.6,
    shininess: 80,
  });

  loader.load("objet3D/statue.obj", function (object) {
    object.traverse(function (child) {
      if (child instanceof THREE.Mesh) {
        child.material = material;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    object.scale.set(0.30, 0.30, 0.30);
    object.position.set(20, 0, 100);
    object.rotation.y = Math.PI / 10;
    object.rotation.x = Math.PI / 100;
    object.receiveShadow = true;
    object.castShadow = true;
    window.scene.add(object);

    // Référence pour le GUI (déplacements X/Y/Z)
    window._statueMesh = object;

    console.log("✅ Statue chargée avec Phong + normalMap!");
  });
}

function drawHouse(x, y, z, longeur, largeur, hauteur, hauteurToit, rotation, nbrVolets, espacementVolets) {
  const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
  const material = new THREE.MeshPhongMaterial({ color: 0xf0e4c5 });
  const house = new THREE.Mesh(box, material);


  // Stocker les dimensions de base pour pouvoir re-scaler via GUI
  house.userData.base = {
    longeur,
    largeur,
    hauteur,
    hauteurToit,
    rotation,
    nbrVolets,
    espacementVolets,
  };

  // Stocker aussi la position/rotation de base (pour appliquer un scale centré)
  house.userData.initial = {
    position: house.position.clone(),
    rotation: house.rotation.clone(),
  };

  // On positionne le mesh avant de sauvegarder la position initiale
  house.position.set(x, y + hauteur / 2, z);
  house.receiveShadow = true;
  house.castShadow = true;

  // MAJ de la position/rotation initiale après positionnement
  house.userData.initial.position.copy(house.position);
  house.userData.initial.rotation.copy(house.rotation);



  // Ajout du toit
  const roof = drawRoof(longeur, largeur, hauteurToit, hauteur);
  house.add(roof);

  // Porte
  const door = drawDoor(
    -longeur / 2,
    -hauteur / 2,
    0,
    largeur / 3,
    hauteur * 0.75,
  );
  house.add(door);

  const largeurFenetreTotale = longeur * 0.5;
  const hauteurFenetre = hauteur * 0.35;

  const windowsGroupFront = drawWindows(0, 0, largeurFenetreTotale, hauteurFenetre, nbrVolets, espacementVolets);
  windowsGroupFront.position.z = largeur / 2 + 0.1;
  house.add(windowsGroupFront);

  const windowsGroupBack = drawWindows(0, 0, largeurFenetreTotale, hauteurFenetre, nbrVolets, espacementVolets);
  windowsGroupBack.position.z = -largeur / 2 - 0.1;
  windowsGroupBack.rotation.y = Math.PI; 
  house.add(windowsGroupBack);

  house.rotation.y = (rotation * Math.PI) / 180;
  window.scene.add(house);
}

function test(x, y, z, largeur, hauteur) {
  // Fonction de test : non utilisée dans la scène principale.
  // (Conserver mais éviter un code redondant / potentiellement trompeur.)
  const box = new THREE.BoxGeometry(20, 50, 20);
  const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
  const door = new THREE.Mesh(box, material);
  const open = door.clone();
  open.position.set(x, y + hauteur / 2, z);

  window.scene.add(door);
  window.scene.add(open);
}


/**
 * Crée une fenêtre simple pour la maison en utilisant la fonction drawDoor
 * @param {*} x coordonnée x du centre de la fenêtre
 * @param {*} y coordonnée y du sol de la fenêtre
 * @param {*} longeur largeur totale de la fenêtre
 * @param {*} hauteur hauteur de la fenêtre
 * @param {*} nbr nombre de volets (ex: 2 pour une fenêtre à 2 volets)
 * @param {*} espacement espacement entre les volets (ex: 0.1 pour 10% de la largeur de la fenêtre)
 * @returns {THREE.Group} Le groupe contenant la fenêtre
 */
function drawWindows(x, y, longeur, hauteur, nbr, espacement) {
  const windowGroup = new THREE.Group();

  // L'espacement est calculé par rapport à la longueur totale (0.1 = 10%)
  const espaceAbsolu = longeur * espacement;
  
  // Calcul de la largeur restante pour les volets eux-mêmes
  const largeurUtile = longeur - (nbr - 1) * espaceAbsolu;
  const largeurVolet = largeurUtile / nbr;

  // Calcul du point de départ (gauche de la fenêtre) pour la centrer sur 'x'
  const startX = x - longeur / 2 + largeurVolet / 2;

  for (let i = 0; i < nbr; i++) {
    const posX = startX + i * (largeurVolet + espaceAbsolu);
    
    // On appelle drawDoor pour créer chaque volet. On passe z=0 car on est en 2D sur la façade.
    const volet = drawDoor(posX, y, 0, largeurVolet, hauteur);
    
    // TRÈS IMPORTANT : drawDoor tourne l'objet de 90° par défaut.
    // On réinitialise la rotation pour que les volets forment une fenêtre bien plate (face à nous).
    volet.rotation.y = 0;
    
    // On active les ombres pour plus de réalisme
    volet.castShadow = true;
    volet.receiveShadow = true;

    windowGroup.add(volet);
  }

  return windowGroup;
}

/**
 * Crée une porte simple pour la maison
 * @param {*} x coordonnée x du centre de la porte
 * @param {*} y coordonnée y du sol de la porte
 * @param {*} z coordonnée z du centre de la porte (devrait être positionnée juste devant la façade de la maison)
 * @param {*} largeur largeur de la porte
 * @param {*} hauteur hauteur de la porte
 * @returns {THREE.Mesh} La porte créée
 */
function drawDoor(x, y, z, largeur, hauteur) {
  const box = new THREE.BoxGeometry(largeur, hauteur, 1); // Largeur, hauteur, profondeur de la porte
  const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
  const door = new THREE.Mesh(box, material);
  door.position.set(x, y + hauteur / 2, z);
  door.rotation.y = (90 * Math.PI) / 180;

  return door;
}

/**
 * Dessine un toit en pente pour la maison
 * @param {float} longeur : longueur du toit (profondeur de la maison)
 * @param {float} largeur : largeur du toit (largeur de la maison)
 * @param {float} hauteur : hauteur du toit (distance entre le sommet du toit et la base de la maison)
 * @param {float} hauteurMaison : hauteur de la maison (pour positionner correctement le toit)
 * @returns
 */
function drawRoof(longeur, largeur, hauteurToit, hauteurMaison) {
  const roofGroup = new THREE.Group();

  // MATÉRIAUX
  const materialTuiles = new THREE.MeshPhongMaterial({
    color: 0x80130b,
    side: THREE.DoubleSide,
  });
  const materialPignons = new THREE.MeshPhongMaterial({
    color: 0xf0e4c5,
    side: THREE.DoubleSide,
  });

  // --- LES TUILES (LES PENTES) ---
  const geometryTuiles = new THREE.BufferGeometry();
  const verticesTuiles = new Float32Array([
    -largeur / 2,
    0,
    -longeur / 2, // 0
    largeur / 2,
    0,
    -longeur / 2, // 1
    0,
    hauteurToit,
    -longeur / 2, // 2
    -largeur / 2,
    0,
    longeur / 2, // 3
    largeur / 2,
    0,
    longeur / 2, // 4
    0,
    hauteurToit,
    longeur / 2, // 5
  ]);
  // Indices pour les triangles du toit
  const indicesTuiles = [
    0,
    2,
    3,
    2,
    5,
    3, // Pente gauche
    1,
    4,
    2,
    4,
    5,
    2, // Pente droite
  ];
  geometryTuiles.setAttribute(
    "position",
    new THREE.BufferAttribute(verticesTuiles, 3),
  );
  geometryTuiles.setIndex(indicesTuiles);
  geometryTuiles.computeVertexNormals();
  const tuilesMesh = new THREE.Mesh(geometryTuiles, materialTuiles);
  roofGroup.add(tuilesMesh);

  // --- LES PIGNONS (LES TRIANGLES) ---
  const geometryPignons = new THREE.BufferGeometry();
  const indicesPignons = [
    0,
    1,
    2, // Triangle Arrière
    3,
    5,
    4, // Triangle Avant
  ];
  geometryPignons.setAttribute(
    "position",
    new THREE.BufferAttribute(verticesTuiles, 3),
  );
  geometryPignons.setIndex(indicesPignons);
  geometryPignons.computeVertexNormals();
  const pignonsMesh = new THREE.Mesh(geometryPignons, materialPignons);
  roofGroup.add(pignonsMesh);

  // POSITIONNEMENT GLOBAL
  roofGroup.position.set(0, hauteurMaison / 2, 0);
  // Rotation pour aligner le faîtage avec la longueur de la maison
  roofGroup.rotation.y = Math.PI / 2;

  return roofGroup;
}

/**
 * Dessinne une cheminée simple avec un cylindre
 * @param {*} diametreBase Diametre de la base de la cheminée
 * @param {*} diametreHaut Diametre du haut de la cheminée (pour un effet de légère conicité)
 * @param {*} hauteur Hauteur de la cheminée
 * @param {*} x Coordonnée x du centre de la cheminée
 * @param {*} y Coordonnée y du sol de la cheminée
 * @param {*} z Coordonnée z du centre de la cheminée
 */
function drawCheminee(diametreBase, diametreHaut, hauteur, x, y, z) {
  const geometry = new THREE.CylinderGeometry(
    diametreHaut / 2,
    diametreBase / 2,
    hauteur,
    32,
  );
  const geometryTop = new THREE.CylinderGeometry(
    diametreHaut / 2,
    diametreHaut / 2,
    hauteur,
    32,
  );
  const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
  const chimney = new THREE.Mesh(geometry, material);

  chimney.position.set(x, y + hauteur / 2, z);
  chimney.castShadow = true;
  chimney.receiveShadow = true;
  window.scene.add(chimney);
}

function drawLowWall() {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(400, 15, 5),
    new THREE.MeshPhongMaterial({
      map: wallTexture,
      normalMap: wallNormalTexture,
      specularMap: wallSpecularTexture,
      shininess: 5,
    }),
  );
  wall.position.set(0, 5, 0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  window.scene.add(wall);
}

// Texture argile (sol/platform) : diffuse + normal + specular
const argileTexture = textureLoader.load("textures/sol.png");
const argileNormalTexture = textureLoader.load("textures/sol_normal.png");
const argileSpecularTexture = textureLoader.load("textures/sol_specular.png");

function drawPlatform() {
  // Sol long et horizontal => tiling surtout en X (sur la largeur / longueur du plateau)
  const platformMat = new THREE.MeshPhongMaterial({
    map: argileTexture,
    normalMap: argileNormalTexture,
    specularMap: argileSpecularTexture,
    shininess: 20,
  });

  argileTexture.wrapS = argileTexture.wrapT = THREE.RepeatWrapping;
  argileNormalTexture.wrapS = argileNormalTexture.wrapT = THREE.RepeatWrapping;
  argileSpecularTexture.wrapS = argileSpecularTexture.wrapT = THREE.RepeatWrapping;

  const repeatX = 8;
  const repeatY = 20;
  argileTexture.repeat.set(repeatX, repeatY);
  argileNormalTexture.repeat.set(repeatX, repeatY);
  argileSpecularTexture.repeat.set(repeatX, repeatY);


  // Filtrage/aniso cohérents
  platformMat.map.minFilter = THREE.LinearMipMapLinearFilter;
  platformMat.normalMap.minFilter = THREE.LinearMipMapLinearFilter;
  platformMat.specularMap.minFilter = THREE.LinearMipMapLinearFilter;
  platformMat.map.magFilter = THREE.LinearFilter;
  platformMat.normalMap.magFilter = THREE.LinearFilter;
  platformMat.specularMap.magFilter = THREE.LinearFilter;
  platformMat.map.generateMipmaps = true;
  platformMat.normalMap.generateMipmaps = true;
  platformMat.specularMap.generateMipmaps = true;

  const maxAniso = renderer?.capabilities?.getMaxAnisotropy?.() ?? 8;
  platformMat.map.anisotropy = Math.min(8, maxAniso);
  platformMat.normalMap.anisotropy = Math.min(8, maxAniso);
  platformMat.specularMap.anisotropy = Math.min(8, maxAniso);

  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(400, 2, 1000),
    platformMat,
  );
  platform.position.set(0, -1, 0);
  platform.receiveShadow = true;
  window.scene.add(platform);
}


function addSkyboxPlaceholder() {
  const urls = [
    "textures/skybox/px.png",
    "textures/skybox/nx.png",
    "textures/skybox/py.png",
    "textures/skybox/ny.png",
    "textures/skybox/pz.png",
    "textures/skybox/nz.png",
  ];
  window.scene.background = new THREE.CubeTextureLoader().load(urls);
}

function addBox(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  (parent || window.scene).add(m);
  return m;
}

function makeArchPanel(iW, iH) {
  const s = new THREE.Shape();
  const r = iW / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, iH - r);
  s.absarc(0, iH - r, r, Math.PI, 0, false);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}

/**
 * Génère une texture de fumée radiale (dégradé blanc vers transparent)
 */
function createSmokeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(200, 200, 200, 1)'); // Centre opaque
  gradient.addColorStop(1, 'rgba(200, 200, 200, 0)'); // Bords transparents
  
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

const smokeTexture = createSmokeTexture();

/**
 * Génère un système de particules de fumée (Sprites)
 * @param {*} x Coordonnée X de la base de la fumée
 * @param {*} y Coordonnée Y de la base de la fumée (sommet de la cheminée)
 * @param {*} z Coordonnée Z de la base de la fumée
 */
function drawSmoke(x, y, z) {
  const smokeMaterial = new THREE.SpriteMaterial({
    map: smokeTexture,
    color: 0xeeeeee,
    transparent: true,
    opacity: 0.6,
    depthWrite: false // Empêche les bugs d'affichage de transparence entre les sprites
  });

  // Création de “boules” de fumée (plus nombreuses => fumée plus dense + dure plus longtemps)
  for (let i = 0; i < 100; i++) {
    const sprite = new THREE.Sprite(smokeMaterial);
    
    // Position aléatoire autour du point central
    const startX = x + (Math.random() - 0.5) * 10;
    const startY = y + Math.random() * 50;
    const startZ = z + (Math.random() - 0.5) * 10;
    
    sprite.position.set(startX, startY, startZ);
    
    // Taille aléatoire
    const size = Math.random() * 15 + 10;
    sprite.scale.set(size, size, size);

    // Données utilisées pour l'animation
    sprite.userData = {
      baseX: startX,
      baseY: y, // On réinitialisera à la base (y) et non startY
      baseZ: startZ,
      speedY: Math.random() * 0.3 + 0.1, // Vitesse de montée
      wobbleSpeed: Math.random() * 0.05, // Vitesse d'oscillation
      angle: Math.random() * Math.PI * 2
    };

    window.scene.add(sprite);
    smokeParticles.push(sprite); // Ajout au tableau d'animation
  }
}

// ---------------------------
// Materials used by buildBuilding()
// (required for dechirico.js to run)
// ---------------------------
const CREAM = 0xF2EAD8;
const CORNICE_COL = 0xD4B896;
const ROOF_TILE = 0xC87028;
const SHUTTER = 0x3D5C3A;
const ARCH_INNER = CREAM;
const GLASS_COL = 0x80C0B8;
const STEP_COL = 0xE8DFC8;
const GROUND = 0xC8A020;
const WIN_DARK = 0x1A2A1A;
const SURROUND_COL = 0xD8CEB8;

// Use MeshLambertMaterial for a stable, simple look (same style as dechirico_scene.html)
// Texture diffuse + normal pour les buildings
const buildingTexture = textureLoader.load("textures/mur-maison.png");
buildingTexture.wrapS = buildingTexture.wrapT = THREE.RepeatWrapping;
buildingTexture.repeat.set(1, 1);
buildingTexture.anisotropy = 8;

const buildingNormalTexture = textureLoader.load("textures/mur-maison_normal.png");
buildingNormalTexture.wrapS = buildingNormalTexture.wrapT = THREE.RepeatWrapping;
buildingNormalTexture.repeat.set(1, 1);
buildingNormalTexture.anisotropy = 8;

const buildingSpecularTexture = textureLoader.load("textures/mur-maison_specular.png");
buildingSpecularTexture.wrapS = buildingSpecularTexture.wrapT = THREE.RepeatWrapping;
buildingSpecularTexture.repeat.set(1, 1);
buildingSpecularTexture.anisotropy = 8;

const mCream = new THREE.MeshPhongMaterial({
  map: buildingTexture,
  normalMap: buildingNormalTexture,
  specularMap: buildingSpecularTexture,
  shininess: 30,
  color: 0xFFFFFF, // couleur blanche pour ne pas "tinter" la texture
});

const mRoof = new THREE.MeshLambertMaterial({ color: ROOF_TILE });
const mCornice = new THREE.MeshLambertMaterial({ color: CORNICE_COL });
const mShutter = new THREE.MeshLambertMaterial({ color: SHUTTER });
const mSlat = new THREE.MeshLambertMaterial({ color: 0x2A4A28 });
const mArch = new THREE.MeshLambertMaterial({ color: ARCH_INNER, side: THREE.DoubleSide });
const mGlass = new THREE.MeshPhongMaterial({ 
  color: GLASS_COL,
  transparent: true,
  opacity: 0.05, // transparence au max (vitre très transparente)

  depthWrite: false,
  side: THREE.DoubleSide,
  emissive: 0x4a8080,
  shininess: 100
});

// Matériau mur-maison (diffuse + normal) pour escaliers + arches
const mMurMaison = new THREE.MeshLambertMaterial({
  map: buildingTexture,
  normalMap: buildingNormalTexture,
  color: 0xFFFFFF,
});

const mStep = mMurMaison;
// Matériau mur-maison (diffuse + normal) pour les barres de fenêtres
const mWinBar = mMurMaison;

const mWinDark = new THREE.MeshLambertMaterial({ color: WIN_DARK });
const mSurround = new THREE.MeshLambertMaterial({ color: SURROUND_COL });

function buildBuilding(cx, cz, mirrorX) {
  const mx = mirrorX ? -1 : 1;
  const g = new THREE.Group();

  g.position.set(cx, 0, cz);

  // Agrandissement global du bâtiment (pour que les buildings soient plus gros)
  const BUILDING_SCALE = 5.5;

  const BW = 13.0;
  const BH = 14.0;
  const BD = 20;
  const by = BH / 2;

  const archIW = 2.0;
  const edgePier = 2;

  const archSpacing = (BW - 2 * edgePier - 2 * archIW) / 1;
  const firstArchX = -BW / 2 + edgePier + archIW / 2;
  const archXs = [0, 1].map(
    (i) => firstArchX + i * (archIW + archSpacing),
  );

  // Partie basse du bâtiment (sous les arches)
  const archMiddleY = BH / 2;
  const bottomHeight = 1.0;
  addBox(BW, bottomHeight, BD, mCream, 0, bottomHeight / 2, 0, g);
  
  // Partie haute du bâtiment (au-dessus des arches)
  const topHeight = BH - archMiddleY - 8.0 / 2;
  addBox(BW, topHeight, BD, mCream, 0, archMiddleY + 9.5 / 2 + topHeight / 2, 0, g);

  // Vitres (fenêtres) devant la façade ENTRE les poutres latérales des arches,
  // du bas (sous les arches) jusqu’au haut (au-dessus des arches).
  const glassYBottom = bottomHeight; // top du bloc bas (repère local)
  const glassYTop = archMiddleY + topHeight; // fin du bloc haut
  const glassH = glassYTop - glassYBottom;

  const glassThickness = 0.12; // épaisseur devant le mur

  // On agrandit un peu la fenêtre (et donc les cadres/vitrages) pour mieux voir l'effet
  const glassScale = 1.12;

  const scaledGlassH = glassH * glassScale;
  const glassZFront = BD / 2 - 0.5; // plus reculé pour rester "dans" l'épaisseur et mieux voir l'effet de vitrage

  // Encadrement horizontal entre les deux piles latérales
  const glassLeftX = -BW / 2 + edgePier;
  const glassRightX = BW / 2 - edgePier;
  const glassTotalW = glassRightX - glassLeftX;

  // 2 vitrages centraux (comme tes fenêtres latérales de la partie basse)
  const glassNb = 2;
  const glassGap = 1.2; // espace entre les 2 vitrages (augmente la séparation)
  const glassUnitW = (glassTotalW - (glassNb - 1) * glassGap) / glassNb;


  for (let i = 0; i < glassNb; i++) {
    const gx = glassLeftX + glassUnitW / 2 + i * (glassUnitW + glassGap);
    const glassCy = glassYBottom + glassH / 2;

    // Vitrage transparent (vitre = uniquement cette pièce doit être transparente)
    // -> on évite d'élargir l'effet en gardant une épaisseur faible et en positionnant très légèrement devant le cadre
    addBox(glassUnitW, glassH, glassThickness, mGlass, gx, glassCy, glassZFront + glassThickness * 0.5, g);

  }
  
  // Poutres latérales pour les arches
  addBox(edgePier, BH, BD, mCream, -BW / 2 + edgePier / 2, by, 0, g);
  addBox(edgePier, BH, BD, mCream, BW / 2 - edgePier / 2, by, 0, g);


  for (let i = 0; i < 1; i++) {
    const px = (archXs[i] + archXs[i + 1]) / 2;
    addBox(
      archSpacing,
      8.0 + 0.2,
      BD + 0.05,
      mCream,
      px,
      (8.0 + 0.2) / 2,
      0,
      g,
    );
  }

  addBox(
    BW,
    BH - 8.0 - 0.2,
    BD + 0.02,
    mCream,
    0,
    8.0 + 0.2 + (BH - 8.0 - 0.2) / 2,
    0,
    g,
  );

  archXs.forEach((ax) => {
    // 1. Création de la forme de l'arche
    const archShape = makeArchPanel(archIW, 8.0);

    // 2. EXTRUSION CRÈME (Le tunnel qui traverse le bâtiment)
    // On extrude la forme sur toute la profondeur BD
    const extrudeSettings = {
        depth: BD,          // S'étend sur toute la profondeur
        bevelEnabled: false
    };
    const extrudeGeom = new THREE.ExtrudeGeometry(archShape, extrudeSettings);
    const tunnelMesh = new THREE.Mesh(extrudeGeom, mMurMaison);


    // Positionnement : 
    // Y : 8.0 + 0.2 pour compenser la rotation Z (inversion)
    // Z : -BD / 2 pour commencer au fond du bâtiment et finir devant
    tunnelMesh.position.set(ax, 14 + 0.2, -BD / 2);
    tunnelMesh.rotation.z = Math.PI; // Inversion haut/bas
    tunnelMesh.castShadow = true;
    tunnelMesh.receiveShadow = true;
    g.add(tunnelMesh);

    // 3. FOND RECTANGULAIRE PLEIN (À la fin du bâtiment)
    // On ajoute un cube ou un plan au fond de l'arche pour boucher la vue
    const backWallW = archIW;
    const backWallH = 8.0;
    const backWallDepth = 0.1;
    
    const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(backWallW, backWallH, backWallDepth),
        mMurMaison // mur-maison (diffuse + normal) pour les arches

    );

    // Permet aux ombres d'apparaître correctement sur la fermeture du tunnel
    backWall.castShadow = true;
    backWall.receiveShadow = true;

    // On le place tout au fond (un peu avant la fin du tunnel)
    // Décalage Z un peu plus grand pour éviter les auto-intersections / artefacts
    backWall.position.set(ax, 8.0 / 2 + 0.2, -BD / 2 + 0.15);
    g.add(backWall);
});

  addBox(BW + 0.4, 0.32, BD + 0.15, mRoof, 0, BH + 0.72, 0, g);

  const winXs = [-BW / 4, BW / 4];
  const winW = 1.2,
    winH = 1.7,
    winY = BH - 3.0;

  winXs.forEach((wx) => {
    // 1. Le fond sombre (reste derrière)
    addBox(winW, winH, 0.1, mWinBar, wx, winY, BD / 2 + 0.01, g);



    // LARGEUR D'UN VOLET : on va les faire un tout petit peu plus larges 
    // pour qu'ils couvrent bien la fenêtre (winW / 2)
    const shutterW = winW / 2; 

    // 2. LES VOLETS FERMÉS (Positionnés au centre de chaque moitié de fenêtre)
    // Volet Gauche
    addBox(
      shutterW,
      winH,
      0.12, // Légèrement plus épais pour être devant le fond sombre
      mShutter,
      wx - shutterW / 2, // Positionné sur la moitié gauche
      winY,
      BD / 2 + 0.08,
      g,
    );
    // Volet Droit
    addBox(
      shutterW,
      winH,
      0.12,
      mShutter,
      wx + shutterW / 2, // Positionné sur la moitié droite
      winY,
      BD / 2 + 0.08,
      g,
    );

    // 3. LES LAMELLES (centrées sur les volets fermés)
    for (let i = 0; i < 7; i++) {
      const sy = winY - winH / 2 + 0.1 + i * (winH / 7);
      
      // Lamelles volet gauche
      addBox(
        shutterW * 0.9, // Un peu moins large que le volet pour le relief
        0.045,
        0.06,
        mSlat,
        wx - shutterW / 2,
        sy,
        BD / 2 + 0.14,
        g,
      );
      // Lamelles volet droit
      addBox(
        shutterW * 0.9,
        0.045,
        0.06,
        mSlat,
        wx + shutterW / 2,
        sy,
        BD / 2 + 0.14,
        g,
      );
    }

    // 4. LES ENCADREMENTS (haut et bas)
    addBox(
      winW + 0.18,
      0.13,
      0.13,
      mMurMaison,
      wx,
      winY + winH / 2 + 0.065,
      BD / 2 + 0.065,
      g,
    );
    addBox(
      winW + 0.18,
      0.13,
      0.13,
      mMurMaison,
      wx,
      winY - winH / 2 - 0.065,
      BD / 2 + 0.065,
      g,
    );
  });

  const stairSide = mx;
  const numSteps = 3;
  const sH = 0.4,
    sD = 0.5;
  const stairXCenter = ((stairSide * BW) / 2) * 0.5;

  const stairsGroup = new THREE.Group();
  for (let i = 0; i < numSteps; i++) {
    const sw = BW * 1.03;
    addBox(
      sw,
      sH,
      sD,
      mStep,
      stairXCenter * (i * 0.04),
      sH / 2 + i * sH,
      BD / 2 + sD / 2 + i * sD,
      stairsGroup,
    );
  }
  g.add(stairsGroup);
  g.stairsGroup = stairsGroup;

  // Appliquer le scale global (uniforme) + miroir X
  g.scale.set(mx * BUILDING_SCALE, BUILDING_SCALE, BUILDING_SCALE);
  window.scene.add(g);
  return g;
}

function addLevitatingSphere() {
  const cubeTextureLoader = new THREE.CubeTextureLoader();
  const envMap = cubeTextureLoader.load([
    "textures/skybox/px.png",
    "textures/skybox/nx.png",
    "textures/skybox/py.png",
    "textures/skybox/ny.png",
    "textures/skybox/pz.png",
    "textures/skybox/nz.png",
  ]);

  const geometry = new THREE.SphereGeometry(8, 64, 64);
  // Matériau "metal" (chrome-like) : plus froid + spéculaire fort
  const material = new THREE.MeshPhongMaterial({
    color: 0xC0C0C0,
    envMap,
    reflectivity: 1.0,
    shininess: 250,
    specular: 0xFFFFFF,
  });

  const sphere = new THREE.Mesh(geometry, material);
  sphere.castShadow = true;
  sphere.receiveShadow = true;

  const baseY = 80;
  sphere.position.set(0, baseY, 0);
  window.scene.add(sphere);

  // (Animation se fait dans render())
  sphere.position.z = 100;

  window._levitatingSphere = {
    mesh: sphere,
    baseY,
    baseZ: sphere.position.z,
    amplitude: 8,
    speed: 1.2,
    phase: 0,
    depthAmplitude: 18,
  };
}

function fillScene() {
  drawStatue();
  drawPlatform();
  drawLowWall();
  addLevitatingSphere();

  // Maisons à côté de la cheminée (références pour le GUI)
  const house1 = drawHouse(-95, 0, -140, 65, 24, 16, 8, 145, 3, 0.15);
  const house2 = drawHouse(-50, 0, -450, 50, 20, 12, 6, 200, 4, 0.20);

  // drawHouse ne renvoie pas le mesh : on le récupère dans la scène.
  // (évite l'erreur quand house1/house2 sont undefined)
  const h1 = window.scene.getObjectByName("house1") || window.scene.children.find(o => o?.position?.x === -95);
  const h2 = window.scene.getObjectByName("house2") || window.scene.children.find(o => o?.position?.x === -50);

  if (h1) h1.name = "house1";
  if (h2) h2.name = "house2";

  window._houses = [h1, h2];



  // Buildings (arches + escaliers)
  const leftB = buildBuilding(-100, 190, false);
  const rightB = buildBuilding(100, 190, true);

  // Pivoter de 90° : gauche vers la gauche, droite vers la droite
  leftB.rotation.y += Math.PI / 2;
  rightB.rotation.y -= Math.PI / 2;

  // Pivoter les escaliers de 180°
  leftB.stairsGroup.rotation.y = Math.PI;
  rightB.stairsGroup.rotation.y = Math.PI;

  // Décaler l'escalier du building gauche vers la droite
  leftB.stairsGroup.position.y -= 0.1;
  leftB.stairsGroup.position.z += 21.5;

  // Décaler l'escalier du building droit vers la gauche
  rightB.stairsGroup.position.y -= 0.1;
  rightB.stairsGroup.position.z += 21.5;

}

function init() {
  const canvasWidth = 846,
    canvasHeight = 494,
    canvasRatio = canvasWidth / canvasHeight;


  const hemiLight = new THREE.HemisphereLight(0xaaaaaa, 0x444444, 0.4);
  window.scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
  dirLight.position.set(240, 90, -90); 
  dirLight.castShadow = true;


  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  
  dirLight.shadow.camera.left = -500;
  dirLight.shadow.camera.right = 500;
  dirLight.shadow.camera.top = 500;
  dirLight.shadow.camera.bottom = -500;
  
  window.scene.add(dirLight);

  window.scene.fog = new THREE.Fog(0xaaaaaa, 100, 1200);
  const gui = new GUI();
  const lightFolder = gui.addFolder('Éclairage');
  
  lightFolder.add(dirLight.position, 'x', -500, 500).name('Position X (Soleil)');
  lightFolder.add(dirLight.position, 'y', 10, 300).name('Hauteur (Ombres)');
  lightFolder.add(dirLight.position, 'z', -500, 500).name('Position Z');
  lightFolder.add(dirLight, 'intensity', 0, 3).name('Intensité');
  
  lightFolder.open();

  const fogFolder = gui.addFolder('Brouillard');
  fogFolder.add(window.scene.fog, 'near', 0, 1000).name('Début (Near)');
  fogFolder.add(window.scene.fog, 'far', 300, 4000).name('Fin (Far)');
  fogFolder.open();

  // GUI : déplacer la statue sur les axes X et Z
  const statueFolder = gui.addFolder('Statue (X/Z)');
  const statueParams = { x: 20, z: 100 };
  
  statueFolder.add(statueParams, 'x', -200, 200, 0.1).name('Position X');
  statueFolder.add(statueParams, 'z', -200, 400, 0.1).name('Position Z');
  statueFolder.open();


  // GUI : agrandir / rapetisser les 2 maisons à côté de la cheminée
  const housesFolder = gui.addFolder('Maisons (Scale)');

  // 1. Créer un objet de contrôle
  const settings = {
    house1Scale: 1.0,
    house2Scale: 1.0,
  };

  housesFolder.add(settings, 'house1Scale', 0.1, 5.0).name('Taille Maison 1').onChange((value) => {
    const h1 = window.scene.getObjectByName('house1');
    if (h1) h1.scale.set(value, value, value);
  });

  housesFolder.add(settings, 'house2Scale', 0.1, 5.0).name('Taille Maison 2').onChange((value) => {
    const h2 = window.scene.getObjectByName('house2');
    if (h2) h2.scale.set(value, value, value);
  });

  housesFolder.open();


  window._statueParams = statueParams;

  renderer = new THREE.WebGLRenderer({ antialias: true });

  renderer.setSize(canvasWidth, canvasHeight);
  
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  
  renderer.setClearColor(0xaaaaaa, 1);

  // Caméra et contrôles
  camera = new THREE.PerspectiveCamera(60, canvasRatio, 1, 4000);
  camera.position.set(0, 30, 240);
  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 0, 0);

  addSkyboxPlaceholder();
}

function animate() {
  requestAnimationFrame(animate);
  render();
}

function render() {
  cameraControls.update(clock.getDelta());

  // GUI : déplacer la statue sur les axes X et Z
  if (window._statueParams && window._statueMesh) {
    window._statueMesh.position.x = window._statueParams.x;
    window._statueMesh.position.z = window._statueParams.z;
  }

  // (Scale maisons géré directement par le GUI onChange)

  // Le miroir est géré automatiquement par THREE.Reflector (onBeforeRender)


  const time = Date.now() * 0.002;

  // (Animation de la boule : voir plus bas)


  if (window._levitatingSphere?.mesh) {
    const s = window._levitatingSphere;
    const t = time; // time déjà calculé
    // Translation complète : X + Y (levitation) + Z (env demo)
    s.mesh.position.x = (s.baseX ?? 0) + Math.sin(t * s.speed * 0.7 + s.phase) * (s.lateralAmplitude ?? 80);
    s.mesh.position.y = s.baseY + Math.sin(t * s.speed + s.phase) * s.amplitude;
// Bouger beaucoup plus loin sur l'axe Z pour la démo envMap
s.mesh.position.z = (s.baseZ ?? 0) + Math.cos(t * s.speed * 0.9 + s.phase) * (s.depthAmplitude ?? 60);

    // Démo envMap : déplacement 


  }

  smokeParticles.forEach(sprite => {
    sprite.position.y += sprite.userData.speedY;
    
    sprite.position.x += Math.sin(time + sprite.userData.angle) * 0.1;
    
    const heightDiff = sprite.position.y - sprite.userData.baseY;
    sprite.material.opacity = Math.max(0, 0.6 - (heightDiff / 150));
    sprite.scale.x = sprite.scale.y = 15 + (heightDiff * 0.2);

    // Re-spawn “infiniment” la fumée : au lieu de la couper puis de la
    // remettre d’un bloc, on la réinitialise en continu (déphasage léger)
    // pour éviter l’effet de "pause/recommence".
    // On laisse la particule monter le plus longtemps possible avant de relancer le cycle.
    // (Réduit l’effet de “redémarrage trop fréquent”.)
    // seuil plus haut => la fumée reste visible plus longtemps avant de relancer le cycle
    if (heightDiff > 100) {
      sprite.userData.baseY = sprite.userData.baseY + 0; // garde la base stable

      // On remet la position à la base, mais on décale légèrement l’état interne
      // pour que les sprites ne retombent pas tous en même temps.
      sprite.position.set(
        sprite.userData.baseX + (Math.random() - 0.5) * 2.0,
        sprite.userData.baseY,
        sprite.userData.baseZ + (Math.random() - 0.5) * 2.0,
      );

      // Nouveau "cycle" pour l’opacité/échelle.
      sprite.material.opacity = 0.6;
      sprite.userData.speedY = Math.random() * 0.3 + 0.1;
      sprite.userData.angle = Math.random() * Math.PI * 2;
    }
  });

  renderer.render(window.scene, camera);
}

function addToDOM() {
  document.getElementById("webGL").appendChild(renderer.domElement);
}

init();
fillScene();
addMirror();


drawCheminee(50, 40, 200, -80, 0, -280);
drawCheminee(50, 50, 8, -80, 200, -280);
drawSmoke(-80, 210, -280);

animate();
addToDOM();

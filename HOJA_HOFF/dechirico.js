"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

var camera, renderer, cameraControls, clock = new THREE.Clock();
window.scene = new THREE.Scene();

const textureLoader = new THREE.TextureLoader();

// --- TEXTURES AVEC NORMAL MAPS (Version optimisée) ---
const wallTexture = textureLoader.load("textures/muret.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 2);
});
const wallNormalTexture = textureLoader.load("textures/muret_normal.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 2);
});

// --- FONCTIONS DE DESSIN ---

function drawStatue() {
  var loader = new OBJLoader();
  var baseColorTexture = textureLoader.load("textures/statue.png");
  var normalTexture = textureLoader.load("textures/statue_normal.png");

  var material = new THREE.MeshPhongMaterial({
    map: baseColorTexture,
    normalMap: normalTexture,
    shininess: 30
  });

  loader.load('textures/statue.obj', function (object) {
    object.traverse(function (child) {
      if (child instanceof THREE.Mesh) {
        child.material = material;
      }
    });
    object.scale.set(0.25, 0.25, 0.25);
    object.position.set(20, 0, 100);
    object.rotation.y = Math.PI;
    object.rotation.x = Math.PI / 2;
    object.receiveShadow = true;
    object.castShadow = true;
    window.scene.add(object);
  });
}

/**
 * Version restaurée avec rotation et toit
 */
function drawHouse(x, y, z, longeur, largeur, hauteur, hauteurToit, rotation) {
  const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
  const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5, shininess: 10 });
  const house = new THREE.Mesh(box, material);
  
  house.position.set(x, y + hauteur/2, z);
  house.receiveShadow = true;
  house.castShadow = true;

  // Ajout du toit et de la porte comme enfants de la maison
  house.add(drawRoof(longeur, largeur, hauteurToit, hauteur));
  house.add(drawDoor(-longeur/2, -hauteur/2, 0, largeur/3, hauteur*0.75));
  
  // Applique la rotation demandée
  house.rotation.y = rotation * Math.PI / 180;
  
  window.scene.add(house);
}

function drawDoor(x, y, z, largeur, hauteur) {
  const box = new THREE.BoxGeometry(largeur, hauteur, 1);
  const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
  const door = new THREE.Mesh(box, material);
  door.position.set(x, y + hauteur/2, z);
  door.rotation.y = 90 * Math.PI / 180;
  return door;
}

function drawRoof(longeur, largeur, hauteurToit, hauteurMaison) {
  const geometry = new THREE.BufferGeometry();
  const tiles = new THREE.BufferGeometry();
  
  const vertices = new Float32Array([
    -largeur/2, 0.0, -longeur/2,
    largeur/2, 0.0, -longeur/2,
    0.0, hauteurToit, -longeur/2,
    -largeur/2, 0.0, longeur/2,
    largeur/2, 0.0, longeur/2,
    0.0, hauteurToit, longeur/2,
  ]);

  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);

  mesh.position.set(0, hauteurMaison/2, 0);
  mesh.rotation.y = Math.PI / 2;
  return mesh;
}

function drawCheminee(diametreBase, diametreHaut, hauteur, x, y, z) {
  const geometry = new THREE.CylinderGeometry(diametreHaut/2, diametreBase/2, hauteur, 32);
  const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
  const chimney = new THREE.Mesh(geometry, material);
  chimney.position.set(x, y + hauteur/2, z);
  chimney.receiveShadow = true;
  chimney.castShadow = true;
  window.scene.add(chimney);
}

function drawLowWall() {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(400, 10, 5),
    new THREE.MeshPhongMaterial({
      map: wallTexture,
      normalMap: wallNormalTexture,
      shininess: 5
    })
  );
  wall.position.set(0, 5, 0);
  wall.receiveShadow = true;
  window.scene.add(wall);
}

function drawPlatform() {
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(400, 2, 1000),
    new THREE.MeshPhongMaterial({ color: 0xc08805, shininess: 15 })
  );
  platform.position.set(0, -1, 0);
  platform.receiveShadow = true;
  window.scene.add(platform);
}

function addSkyboxPlaceholder() {
  const urls = [
    "textures/skybox/px.png", "textures/skybox/nx.png",
    "textures/skybox/py.png", "textures/skybox/ny.png",
    "textures/skybox/pz.png", "textures/skybox/nz.png"
  ];
  window.scene.background = new THREE.CubeTextureLoader().load(urls);
}

// --- INITIALISATION ET ANIMATION ---

function init() {
  const canvasWidth = 846, canvasHeight = 494, canvasRatio = canvasWidth / canvasHeight;

  // Lumières combinées (Ambiance + Directionnelle)
  window.scene.add(new THREE.HemisphereLight(0xcccccc, 0x444444, 0.6));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(100, 200, 100);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = dirLight.shadow.mapSize.height = 2048;
  window.scene.add(dirLight);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(canvasWidth, canvasHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xaaaaaa, 1);

  camera = new THREE.PerspectiveCamera(45, canvasRatio, 1, 4000);
  camera.position.set(0, 30, 240);
  cameraControls = new OrbitControls(camera, renderer.domElement);
  
  addSkyboxPlaceholder();
}

function animate() {
  requestAnimationFrame(animate);
  cameraControls.update(clock.getDelta());
  renderer.render(window.scene, camera);
}

function addToDOM() {
  const container = document.getElementById("webGL");
  if (container) container.appendChild(renderer.domElement);
}

// --- LANCEMENT ---
init();

// Placement des objets (tes paramètres de la version Raf)
drawPlatform();
drawLowWall();
drawStatue();
drawHouse(-95, 0, -140, 65, 24, 16, 8, 145);
drawHouse(-50, 0, -450, 50, 20, 12, 6, 200);
drawCheminee(50, 40, 200, -80, 0, -280);

animate();
addToDOM();
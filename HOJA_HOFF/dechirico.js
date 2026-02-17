"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

var camera, renderer, cameraControls, clock = new THREE.Clock();
window.scene = new THREE.Scene();

const textureLoader = new THREE.TextureLoader();

// Textures MUR + NORMAL MAP
const wallTexture = textureLoader.load("textures/muret.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1); // Réduit de 40 à 4 pour éviter l'effet "bizarre"
});
const wallNormalTexture = textureLoader.load("textures/muret_normal.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
});


// Charger l'item 3D de la statue
function drawStatue() {
  var loader = new OBJLoader();
  var textureLoader = new THREE.TextureLoader();
  
  // Charger les textures
  var baseColorTexture = textureLoader.load("textures/statue.png");
  var normalTexture = textureLoader.load("textures/statue_normal.png");
  
  // Créer le matériau avec les textures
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
    console.log("✅ Statue chargée avec Phong + normalMap!");
  });
}

function drawHouse(x, y, z, longeur, largeur, hauteur, hauteurToit, rotation) {
  const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
  const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5 });
  const house = new THREE.Mesh(box, material);
  
  house.position.set(x, y + hauteur/2, z);
  house.receiveShadow = true;
  house.castShadow = true;

  // Ajout du toit
  const roof = drawRoof(longeur, largeur, hauteurToit, hauteur);
  house.add(roof);

  const door = drawDoor(-longeur/2, -hauteur/2, 0, largeur/3, hauteur*0.75);
  house.add(door);
  
  house.rotation.y = rotation * Math.PI / 180;
  window.scene.add(house);
}

function test(x, y, z, largeur, hauteur) {
	const box = new THREE.BoxGeometry(20, 50, 20);
	const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
	const door = new THREE.Mesh(box, material);
	const open = door.clone();
	open.position.set(x, y + hauteur/2, z);
	
	window.scene.add(door);
	window.scene.add(open);
}

//function drawWindows()


/**
 * Crée une porte simple pour la maison
 * @param {*} x coordonnée x du centre de la porte
 * @param {*} y coordonnée y du sol de la porte
 * @param {*} z coordonnée z du centre de la porte (devrait être positionnée juste devant la façade de la maison)
 * @param {*} largeur largeur de la porte
 * @param {*} hauteur hauteur de la porte
 * @returns 
 */
function drawDoor(x, y, z, largeur, hauteur) {
	const box = new THREE.BoxGeometry(largeur, hauteur, 1); // Largeur, hauteur, profondeur de la porte
	const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
	const door = new THREE.Mesh(box, material);
	door.position.set(x, y + hauteur/2, z);
	door.rotation.y = 90 * Math.PI / 180;
	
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
  const materialTuiles = new THREE.MeshPhongMaterial({ color: 0x80130b, side: THREE.DoubleSide });
  const materialPignons = new THREE.MeshPhongMaterial({ color: 0xF0E4C5, side: THREE.DoubleSide });

  // --- LES TUILES (LES PENTES) ---
  const geometryTuiles = new THREE.BufferGeometry();
  const verticesTuiles = new Float32Array([
    -largeur/2, 0, -longeur/2,  // 0
     largeur/2, 0, -longeur/2,  // 1
     0, hauteurToit, -longeur/2, // 2
    -largeur/2, 0,  longeur/2,  // 3
     largeur/2, 0,  longeur/2,  // 4
     0, hauteurToit,  longeur/2, // 5
  ]);
  // On ne dessine que les deux grands pans de toit
  const indicesTuiles = [
    0, 2, 3, 2, 5, 3, // Pente gauche
    1, 4, 2, 4, 5, 2  // Pente droite
  ];
  geometryTuiles.setAttribute('position', new THREE.BufferAttribute(verticesTuiles, 3));
  geometryTuiles.setIndex(indicesTuiles);
  geometryTuiles.computeVertexNormals();
  const tuilesMesh = new THREE.Mesh(geometryTuiles, materialTuiles);
  roofGroup.add(tuilesMesh);

  // --- LES PIGNONS (LES TRIANGLES) ---
  const geometryPignons = new THREE.BufferGeometry();
  const indicesPignons = [
    0, 1, 2, // Triangle Arrière
    3, 5, 4  // Triangle Avant
  ];
  geometryPignons.setAttribute('position', new THREE.BufferAttribute(verticesTuiles, 3));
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
	const geometry = new THREE.CylinderGeometry(diametreHaut/2, diametreBase/2, hauteur, 32);
	const geometryTop = new THREE.CylinderGeometry(diametreHaut/2, diametreHaut/2, hauteur, 32);
	const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
	const chimney = new THREE.Mesh(geometry, material);

	chimney.position.set(x, y + hauteur/2, z);
	chimney.receiveShadow = true;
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
    new THREE.BoxGeometry(400, 2, 400),
    new THREE.MeshPhongMaterial({
      color: 0xc08805,
      shininess: 15
    })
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

function fillScene() {
  drawStatue();
  drawPlatform();
  drawHouse(0, 50, 0, 50, 20, 14);
  drawLowWall();
}

function init() {
  const canvasWidth = 846, canvasHeight = 494, canvasRatio = canvasWidth / canvasHeight;
  
  // ✅ HemisphereLight (Phong-like, textures normales)
  const hemiLight = new THREE.HemisphereLight(0xcccccc, 0x444444, 0.6);
  hemiLight.position.set(0, 20, 0);
  window.scene.add(hemiLight);
  
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(100, 200, 100);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = dirLight.shadow.mapSize.height = 2048;
  window.scene.add(dirLight);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(canvasWidth, canvasHeight);
  renderer.shadowMap.enabled = renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xaaaaaa, 1);

  camera = new THREE.PerspectiveCamera(45, canvasRatio, 1, 4000);
  camera.position.set(0, 30, 240);
  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 0, 0);

  addSkyboxPlaceholder();
}

function animate() { requestAnimationFrame(animate); render(); }
function render() {
  cameraControls.update(clock.getDelta());
  renderer.render(window.scene, camera);
}

function addToDOM() {
  document.getElementById("webGL").appendChild(renderer.domElement);
}


init();
fillScene();
drawStatue();
drawPlatform();
drawHouse(-95, 0, -140, 65, 24, 16, 8, 145);
drawHouse(-50, 0, -450, 50, 20, 12, 6, 200);
drawCheminee(50, 40, 200, -80, 0, -280);
drawDoor(0, 0, 10, 10, 20);
drawLowWall();
drawStatue();
animate();
addToDOM();


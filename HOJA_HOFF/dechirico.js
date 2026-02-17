"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

var camera, renderer, cameraControls, clock = new THREE.Clock();
window.scene = new THREE.Scene();

const textureLoader = new THREE.TextureLoader();

// Textures MUR SANS NORMAL MAP
const wallTexture = textureLoader.load("textures/muret.png", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 2);
  console.log("✅ Mur texture chargée");
});

//charger l'item 3D de la statue
function drawStatue() {
    var loader = new OBJLoader();
    var textureLoader = new THREE.TextureLoader();
    
    // Charger les textures
    var baseColorTexture = textureLoader.load("textures/statue.png");
    var normalTexture = textureLoader.load("textures/statue_normal.png");
    
    
    // Créer la material avec les textures
    var material = new THREE.MeshLambertMaterial({
        map: baseColorTexture,
        normalMap: normalTexture
        
    });
    
    loader.load( 'textures/statue.obj', function ( object ) {
        object.traverse( function ( child ) {
            if ( child instanceof THREE.Mesh ) {
                child.material = material;
            }
        } );
        object.scale.set(0.25, 0.25, 0.25);
        object.position.set(20, 0, 100);
        object.rotation.y = Math.PI; // Tourner la statue pour qu'elle fasse face à la caméra
        object.rotation.x = Math.PI / 2; // Orienter la statue verticalement
        object.receiveShadow = true;
        object.castShadow = true;
        window.scene.add(object);
    });
}

/**
 * Dessine une maison simple avec un toit en pente
 * @param {float} x Coordonnée x du centre de la maison
 * @param {float} y Coordonnée y du sol de la maison
 * @param {float} z Coordonnée z du centre de la maison
 * @param {float} longeur longeur de la maison (profondeur)
 * @param {float} largeur largeur de la maison
 * @param {float} hauteur hauteur de la maison (sans le toit)
 * @param {float} hauteurToit hauteur du toit (distance entre le sommet du toit et la base de la maison)
 * @param {float} rotation angle de rotation de la maison en degrés (0 = face à la caméra, 90 = côté droit face à la caméra, etc.)
 */
function drawHouse(x, y, z, longeur, largeur, hauteur, hauteurToit, rotation) {
	const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
	const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5 });
	const house = new THREE.Mesh(box, material);
	house.position.set(x, y + hauteur/2, z);
	house.receiveShadow = true;
	house.add(drawRoof(longeur, largeur, hauteurToit, hauteur));
	house.add(drawDoor(-longeur/2, -hauteur/2, 0, largeur/3, hauteur*0.75));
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
function drawRoof(longeur, largeur, hauteur, hauteurMaison) {
	const geometry = new THREE.BufferGeometry();
	const tiles = new THREE.BufferGeometry();
	const vertices = new Float32Array( [
		-largeur/2, 0.0,  -longeur/2,	//point gauche haut
		largeur/2, 0.0,  -longeur/2,	//point droite haut
		0.0,  hauteur,  -longeur/2,		//point milieu haut

		-largeur/2, 0.0,  longeur/2,	//point gauche bas
		largeur/2, 0.0,  longeur/2,		//point droite bas
		0.0,  hauteur,  longeur/2,		//point milieu bas
	] );

	const vertices2 = new Float32Array( [
		-largeur/2, 0.0,  -longeur/2, 	//point gauche haut
		-largeur/2, 0.0,  longeur/2,	//point gauche bas
		0.0,  hauteur,  -longeur/2, 	//point milieu haut


		-largeur/2, 0.0,  longeur/2,	//point gauche bas
		0.0,  hauteur,  -longeur/2, 	//point milieu haut
		0.0,  hauteur,  longeur/2,		//point milieu bas

		0.0,  hauteur,  longeur/2,		//point milieu bas
		0.0,  hauteur,  -longeur/2, 	//point milieu haut
		largeur/2, 0.0,  -longeur/2, 	//point droite haut

		largeur/2, 0.0,  longeur/2,	//point droite bas
		0.0,  hauteur,  longeur/2,		//point milieu bas
		largeur/2, 0.0,  -longeur/2, 	//point droite haut
	] );
	
	geometry.setAttribute( 'position', new THREE.BufferAttribute( vertices, 3 ) );
	tiles.setAttribute( 'position', new THREE.BufferAttribute( vertices2, 3 ) );

	const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5, side: THREE.DoubleSide });
	const mesh = new THREE.Mesh( geometry, material );

	const material2 = new THREE.MeshPhongMaterial({ color: 0x80130b, side: THREE.DoubleSide });
	const mesh2 = new THREE.Mesh( tiles, material2 );
	mesh.add(mesh2);

	mesh.position.set(0, hauteurMaison/2, 0);
	mesh.rotation.y = Math.PI / 2;
	mesh.receiveShadow = true;
	return mesh;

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
	const material = new THREE.MeshPhongMaterial({ color: 0x80130b });
	const chimney = new THREE.Mesh(geometry, material);
	chimney.position.set(x, y + hauteur/2, z);
	chimney.receiveShadow = true;
	window.scene.add(chimney);
}

function drawLowWall() {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(400, 10, 5),
    new THREE.MeshLambertMaterial({ 
      map: wallTexture  // ✅ SANS normalMap
    })
  );
  wall.position.set(0, 5, 0);
  wall.receiveShadow = true;
  window.scene.add(wall);
}

function drawPlatform() {
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(400, 2, 1000),
    new THREE.MeshLambertMaterial({ color: 0xc08805 })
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
  
  window.scene.add(new THREE.AmbientLight(0xcccccc, 0.4));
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
  camera.position.set(0, 16, 240);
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


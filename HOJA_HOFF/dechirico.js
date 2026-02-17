"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

var camera, renderer, cameraControls, clock = new THREE.Clock();
window.scene = new THREE.Scene();

const textureLoader = new THREE.TextureLoader();

// Textures STATUE avec NORMAL MAP
const statueTexture = textureLoader.load("textures/statue.jpg", (tex) => {
  tex.flipY = false;
  console.log("✅ Statue texture");
});

// Textures MUR SANS NORMAL MAP
const wallTexture = textureLoader.load("textures/muret.jpg", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 2);
  console.log("✅ Mur texture chargée");
});

function drawStatue() {
    var loader = new OBJLoader();
    var textureLoader = new THREE.TextureLoader();
    
    // Texture statue SEULE (sans normalMap)
    var baseColorTexture = textureLoader.load("textures/statue.jpg");
    
    // Matériau simple
    var material = new THREE.MeshLambertMaterial({
        map: baseColorTexture
    });
    
    loader.load('UndeadStatue.obj', function (object) {
        object.traverse(function (child) {
            if (child.isMesh) {
                child.material = material;
            }
        });
        object.scale.set(0.5, 0.5, 0.5);
        object.position.set(30, 0, 80);
        object.rotation.y = Math.PI;
        object.receiveShadow = true;
        object.castShadow = true;
        window.scene.add(object);
        console.log("✅ Statue chargée via drawStatue()");
    });
}


function drawHouse(x, y, z, longeur, largeur, hauteur, hauteurToit) {
	const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
	const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5 });
	const house = new THREE.Mesh(box, material);
	house.position.set(x, y + hauteur/2, z);
	house.receiveShadow = true;
	house.add(drawRoof(longeur, largeur, hauteurToit, hauteur));
	window.scene.add(house);
}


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
    new THREE.BoxGeometry(400, 2, 400),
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
drawPlatform();
drawHouse(0, 50, 0, 50, 20, 14);
drawHouse(0, 50, 0, 50, 20, 14, 6);
drawLowWall();
drawStatue();
animate();
addToDOM();

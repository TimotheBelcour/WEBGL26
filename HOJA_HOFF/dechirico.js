"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
// Fixing Incorrect JavaScript exercise
////////////////////////////////////////////////////////////////////////////////
// Your task is to find the syntax errors in this Javacript
// until it shows the the Gold Cube!
// WebGL is not supported in Internet Explorer
// There are 3 syntax errors in this code
////////////////////////////////////////////////////////////////////////////////
/*global THREE, Coordinates, $, document, window*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from './../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
import {Coordinates} from './../lib/Coordinates.js';

var cameraControls;
var clock = new THREE.Clock();

const loader = new OBJLoader();
loader.load(
	'UndeadStatue.obj',
	(object) => {
		object.traverse((child) => {
			if (child.isMesh) {
				child.material = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
			}
		});
		object.scale.set(0.5, 0.5, 0.5);
		object.position.set(10, 0, 80);
		object.castShadow = true;
		object.receiveShadow = true;
		object.rotation.y = Math.PI;
		scene.add(object);
	},
	undefined,
	(error) => {
		console.error('Erreur lors du chargement du modèle UndeadStatue:', error);
	}
);

function drawSphere() {
}

function drawHouse(x, y, z, longeur, largeur, hauteur) {
	const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
	const material = new THREE.MeshPhongMaterial({ color: 0xF0E4C5 });
	const house = new THREE.Mesh(box, material);
	house.position.set(x, y + hauteur/2, z);
	house.receiveShadow = true;
	house.add(drawRoof(longeur, largeur, hauteur));
	window.scene.add(house);
}

function drawRoof(longeur, largeur, hauteur) {
	const geometry = new THREE.ConeGeometry(longeur/2, hauteur, 4);
	const material = new THREE.MeshPhongMaterial({ color: 0xC08805 });
	const roof = new THREE.Mesh(geometry, material);
	roof.position.set(0, hauteur, 0);
	roof.rotation.y = Math.PI / 4; // Rotate to align with the house
	roof.receiveShadow = true;
	return roof;
}


function drawLowWall() {
    const textureLoader = new THREE.TextureLoader();
    const wallTexture = textureLoader.load('textures/muret.jpg');
    const normalMap = textureLoader.load('textures/muret_normal.jpg');
    
    // Configuration pour répéter les deux textures
    wallTexture.wrapS = wallTexture.wrapT = THREE.RepeatWrapping;
    wallTexture.repeat.set(40, 2);
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.repeat.copy(wallTexture.repeat);  // Même répétition que la texture diffuse
    
    const box = new THREE.BoxGeometry(400, 10, 5);
    const material = new THREE.MeshPhongMaterial({ 
        map: wallTexture,
        normalMap: normalMap,
        normalScale: new THREE.Vector2(1, 1)  // Intensité de la normal map (ajustable 0.5-2)
    });
    const platform = new THREE.Mesh(box, material);
    platform.position.set(0, 5, 0);
    platform.receiveShadow = true;
    window.scene.add(platform);
}

function drawPlatform() {
	// Platform: a square box (wide, thin) centered at origin
	const geometry = new THREE.BoxGeometry(400, 2, 400);
	const material = new THREE.MeshPhongMaterial({ color: 0xC08805 });
	const platform = new THREE.Mesh(geometry, material);
	// position so top of the platform is at y=0
	platform.position.set(0, -1, 0);
	platform.receiveShadow = true;
	window.scene.add(platform);
}

// Fonction pour ajouter une skybox de remplacement
function addSkyboxPlaceholder() {
	const loader = new THREE.CubeTextureLoader();
	const basePath = 'textures/skybox/';
	const urls = [
		basePath + 'px.png', // +X
		basePath + 'nx.png', // -X
		basePath + 'py.png', // +Y
		basePath + 'ny.png', // -Y
		basePath + 'pz.png', // +Z
		basePath + 'nz.png'  // -Z
	];

	// Charge les textures de la skybox
	const cubeTexture = loader.load(urls,
		function() { console.log('Skybox textures chargées avec succès'); },
		undefined,
		function(err) { console.warn('Skybox textures non chargées :', err); }
	);

	// Assigne la texture de cube en arrière-plan de la scène
	window.scene.background = cubeTexture;
}

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;
	var canvasRatio = canvasWidth / canvasHeight;
	// LIGHTS
	 window.scene.add( new THREE.AmbientLight( 0xCCCCCC ) );

	// RENDERER

	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0xFFFFFF, 1 );

	// CAMERA
	camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
	camera.position.set( 0, 30, 240 );
	// CONTROLS
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0,0,0);

	// (Removed coordinate grids) - add a directional light for the platform
	const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
	dirLight.position.set(100, 200, 100);
	window.scene.add(dirLight);

	// Emplacement skybox : charge les textures si elles existent
	addSkyboxPlaceholder();
}

function animate() {
	requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);
	renderer.render( window.scene, camera);
}

// Ajout du rendu à la page web
function addToDOM() {
	var container = document.getElementById("webGL");
	container.appendChild( renderer.domElement );
}


init();
drawPlatform();
drawHouse(0, 50, 0, 50, 20, 14);
drawLowWall();
animate();
addToDOM()


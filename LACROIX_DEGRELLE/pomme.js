"use strict";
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

let verreObjet = null;
let cubeCamera = null;
let cubeRenderTarget = null;
let marronAnim = null;

// skybox
const skybox = new THREE.CubeTextureLoader()
    .setPath( './skybox/')
    .load( ['px.png', 'nx.png',
            'py.png', 'ny.png',
            'pz.png', 'nz.png']);
window.scene.background = skybox;
window.scene.fog = new THREE.FogExp2( 0xFFFFFF, 0.00025 );
window.scene.environment = skybox;

function drawPlanche() {

	var crate = new THREE.TextureLoader().load( './texture/bois.jpg' );
	var geometry = new THREE.BoxGeometry( 400, 20, 200 ); 
	var material = new THREE.MeshPhongMaterial( { normalMap: crate, color: 0x8B4513 } ); 
	var planche = new THREE.Mesh( geometry, material );

	planche.receiveShadow = true;
	planche.castShadow = false;
	window.scene.add( planche ) ;

}

function drawPomme() {
	var create = new THREE.TextureLoader().load( './texture/pomme2.jpg' );
	var create2 = new THREE.TextureLoader().load( './texture/pomme2_specular.png' );
	var geometry = new THREE.SphereGeometry( 20, 32, 32 );
	var material = new THREE.MeshPhongMaterial({ map: create, normalMap : create2, shininess : 20 } );
	material.specular.setRGB( 0.5, 0.5, 0.5 );
	var pomme = new THREE.Mesh( geometry, material );
	pomme.position.set(-20, 30, 35);
	pomme.rotation.z = Math.PI / 4;
	pomme.castShadow = true;
	pomme.receiveShadow = true;
	window.scene.add( pomme ) ;
}

function drawPomme2() {
	var pomme2 = new THREE.TextureLoader().load( './texture/pomme2.jpg' );
	var create2_1 = new THREE.TextureLoader().load( './texture/pomme2_specular.png' );
	var geometry = new THREE.SphereGeometry( 20, 32, 32 );
	var material = new THREE.MeshPhongMaterial({ map: pomme2, normalMap : create2_1, shininess : 20 } );
	material.specular.setRGB( 0.5, 0.5, 0.5 );
	var pomme2 = new THREE.Mesh( geometry, material );
	pomme2.position.set(10, 30, 60);
	pomme2.castShadow = true;
	pomme2.receiveShadow = true;
	window.scene.add( pomme2 ) ;
}

function drawPomme3() {
	var pomme3 = new THREE.TextureLoader().load( './texture/pomme2.jpg' );
	var create3_1 = new THREE.TextureLoader().load( './texture/pomme2_specular.png' );
	var geometry = new THREE.SphereGeometry( 20, 32, 32 );
	var material = new THREE.MeshPhongMaterial({ map: pomme3, normalMap : create3_1, shininess : 20 } );
	material.specular.setRGB( 0.5, 0.5, 0.5 );
	var pomme3 = new THREE.Mesh( geometry, material );
	pomme3.position.set(45, 30, 40);
	pomme3.rotation.z = -Math.PI / 4;
	pomme3.rotation.x = Math.PI / 2;
	pomme3.castShadow = true;
	pomme3.receiveShadow = true;
	window.scene.add( pomme3 ) ;
}

function drawVerre() {
	const loader = new OBJLoader();
	loader.load('./objet/verre.obj', function (verre) {
		verre.traverse(function (child) {
			if (child instanceof THREE.Mesh) {
				child.material = new THREE.MeshPhongMaterial({ 
					envMap: cubeRenderTarget.texture,
                    color: 0xf5f5f5,
                    shininess: 600,
					reflectivity: 1,
					specular: new THREE.Color(1, 1, 1),
				});
				child.castShadow = true;
				child.receiveShadow = true;

			}
		});
		verre.scale.set(2,2,2);
		verre.position.set(-50, 10, -30);
		verre.rotation.x = -Math.PI / 2;

		verreObjet = verre;
		window.scene.add(verre);
	});

}

function drawBol() {
	const loader = new OBJLoader();
	loader.load('./objet/bol.obj', function (bol) {
		bol.traverse(function (child) {
			if (child instanceof THREE.Mesh) {
				child.material = new THREE.MeshPhongMaterial({ 
					envMap: skybox,
					color: 0xffffff,
					shininess: 100,
				});
				child.castShadow = true;
				child.receiveShadow = true;
			}
		});
		bol.scale.set(10,10,10);
		bol.position.set(80, 5, -30);
		bol.rotation.x = -Math.PI / 2;

		window.scene.add(bol);
	});

}

function drawCuillere() {
	const metal = new THREE.MeshPhysicalMaterial({
		color: 0xd6d6d6,
		roughness: 0.18,
		clearcoat: 0.25,
		clearcoatRoughness: 0.12,
		envMap: skybox,
		envMapIntensity: 1.5,
	});

	const metalFonce = new THREE.MeshPhysicalMaterial({
		color: 0xb8b8b8,
		metalness: 1,
		roughness: 0.28,
		envMap: skybox,
		envMapIntensity: 1.2
	});

	const cuillere = new THREE.Group();

	// Point bas : dans le bol
	const base = new THREE.Vector3(82, 8, -55);

	// Point haut : cuillère qui dépasse du bol
	const haut = new THREE.Vector3(108, 92, 20);

	const direction = new THREE.Vector3().subVectors(haut, base);
	const longueur = direction.length();

	cuillere.position.copy(base);

	// Oriente toute la cuillère selon la direction base -> haut
	cuillere.quaternion.setFromUnitVectors(
		new THREE.Vector3(0, 1, 0),
		direction.clone().normalize()
	);

	// Manche
	const mancheGeo = new THREE.CylinderGeometry(2.2, 1.6, longueur, 32);
	const manche = new THREE.Mesh(mancheGeo, metal);
	manche.position.y = longueur / 2;
	manche.castShadow = true;
	manche.receiveShadow = true;
	cuillere.add(manche);

	// Bout arrondi du manche dans le bol
	const boutGeo = new THREE.SphereGeometry(2.3, 16, 16);
	const bout = new THREE.Mesh(boutGeo, metal);
	bout.position.y = 0;
	bout.castShadow = true;
	bout.receiveShadow = true;
	cuillere.add(bout);

	// Partie ovale de la cuillère
	const teteGeo = new THREE.SphereGeometry(1, 32, 16);
	const tete = new THREE.Mesh(teteGeo, metal);
	tete.scale.set(7.5, 11.5, 2.3);
	tete.position.y = longueur + 9;
	tete.castShadow = true;
	tete.receiveShadow = true;
	cuillere.add(tete);

	// Creux visuel de la cuillère
	const creuxGeo = new THREE.SphereGeometry(1, 32, 16);
	const creux = new THREE.Mesh(creuxGeo, metalFonce);
	creux.scale.set(5.5, 8.5, 1.1);
	creux.position.y = longueur + 9;
	creux.position.z = 1.5;
	creux.castShadow = true;
	creux.receiveShadow = true;
	cuillere.add(creux);

	window.scene.add(cuillere);
}

function drawMarron1() {
	var create3 = new THREE.TextureLoader().load( './texture/marronFonce.jpg' );
	var geometry = new THREE.SphereGeometry(10,16,16);
	var material = new THREE.MeshPhongMaterial({ map: create3, shininess : 10 } );
	material.specular.setRGB( 0.2, 0.2, 0.2 );
	var marron = new THREE.Mesh( geometry, material );
	marron.position.set(120, 20, 20);
	marron.castShadow = true;
	marron.receiveShadow = true;
	marronAnim = marron;
	window.scene.add( marron ) ;
}

function drawMarron2() {
	var create4 = new THREE.TextureLoader().load( './texture/marronFonce.jpg' );
	var geometry = new THREE.SphereGeometry(10,16,16);
	var material = new THREE.MeshPhongMaterial({ map: create4, shininess : 10 } );
	material.specular.setRGB( 0.2, 0.2, 0.2 );
	var marron2 = new THREE.Mesh( geometry, material );
	marron2.position.set(135, 20, 30);
	marron2.castShadow = true;
	marron2.receiveShadow = true;
	window.scene.add( marron2 ) ;
}

function drawSpritePeinture() {
	const map = new THREE.TextureLoader().load('tableau_pomme_bol.jpg');

	const material = new THREE.SpriteMaterial({
		map: map,
		transparent: true
	});

	const sprite = new THREE.Sprite(material);
	sprite.position.set(-180, 140, -220);
	sprite.scale.set(50, 30, 1);

	window.scene.add(sprite);
}

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;
	var canvasRatio = canvasWidth / canvasHeight;
	// LIGHTS
	 //window.scene.add( new THREE.AmbientLight( 0xffffff, 0.6 ) );
	// LIGHTS
	var ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
	window.scene.add(ambientLight);

	var directionalLight = new THREE.DirectionalLight(0xffffff, 1.4);
	directionalLight.position.set(100, 150, 80);

	directionalLight.castShadow = true;
	directionalLight.shadow.mapSize.width = 2048;
	directionalLight.shadow.mapSize.height = 2048;

	directionalLight.shadow.camera.left = -300;
	directionalLight.shadow.camera.right = 300;
	directionalLight.shadow.camera.top = 300;
	directionalLight.shadow.camera.bottom = -300;
	directionalLight.shadow.camera.near = 1;
	directionalLight.shadow.camera.far = 600;
	window.scene.add(directionalLight);


	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0xFFFFFF, 1 );

	renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

	// CAMERA
	camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
	camera.position.set(0, 120, 300 );
	// CONTROLS
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0,0,0);

	// CubeCamera pour les reflets du verre
	cubeRenderTarget = new THREE.WebGLCubeRenderTarget(512, {
		generateMipmaps: true,
		minFilter: THREE.LinearMipmapLinearFilter
	});

	cubeCamera = new THREE.CubeCamera(1, 1000, cubeRenderTarget);
	window.scene.add(cubeCamera);
	
}

function animate() {
	requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);

	if (verreObjet && cubeCamera) {
		cubeCamera.position.copy(verreObjet.position);
		// décalage vers les pommes
		cubeCamera.position.x += 10;
		cubeCamera.position.z += 15;
		cubeCamera.position.y += 20;

		verreObjet.visible = false;
		cubeCamera.update(renderer, window.scene);
		verreObjet.visible = true;
	}

	if (marronAnim) {
		marronAnim.rotation.y += 0.02;
	}

	renderer.render( window.scene, camera);
}

// Ajout du rendu à la page web
function addToDOM() {
	var container = document.getElementById("webGL");
	container.appendChild( renderer.domElement );
}

function setupGUI(){
	var gui = new dat.GUI();
	// Button to set camera to 0, 120, 300 position
	var cameraFolder = gui.addFolder('Camera');
	cameraFolder.add({reset: function() {
		camera.position.set(0, 120, 300);
	}}, 'reset').name('Set Position');
}


init();
drawPlanche();
drawPomme();
drawPomme2();
drawPomme3();
drawVerre();
drawBol();
animate();
addToDOM();
setupGUI();
drawMarron1();
drawMarron2();
drawSpritePeinture();
drawBol();
drawCuillere();
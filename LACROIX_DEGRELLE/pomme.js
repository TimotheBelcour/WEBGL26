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
	window.scene.add( pomme3 ) ;
}

function drawVerre() {
	const loader = new OBJLoader();
	loader.load('./objet/verre.obj', function (verre) {
		verre.traverse(function (child) {
			if (child instanceof THREE.Mesh) {
				child.material = new THREE.MeshPhongMaterial({ 
					envMap: skybox,
					color: 0xffffff,
					shininess: 100,
				});
			}
		});
		verre.scale.set(2,2,2);
		verre.position.set(-50, 10, -30);
		verre.rotation.x = -Math.PI / 2;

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
			}
		});
		bol.scale.set(10,10,10);
		bol.position.set(80, 5, -30);
		bol.rotation.x = -Math.PI / 2;

		window.scene.add(bol);
	});

}

function drawMarron1() {
	var create3 = new THREE.TextureLoader().load( './texture/marronFonce.jpg' );
	var geometry = new THREE.SphereGeometry(10,16,16);
	var material = new THREE.MeshPhongMaterial({ map: create3, shininess : 10 } );
	material.specular.setRGB( 0.2, 0.2, 0.2 );
	var marron = new THREE.Mesh( geometry, material );
	marron.position.set(120, 20, 20);
	window.scene.add( marron ) ;
}

function drawMarron2() {
	var create4 = new THREE.TextureLoader().load( './texture/marronFonce.jpg' );
	var geometry = new THREE.SphereGeometry(10,16,16);
	var material = new THREE.MeshPhongMaterial({ map: create4, shininess : 10 } );
	material.specular.setRGB( 0.2, 0.2, 0.2 );
	var marron2 = new THREE.Mesh( geometry, material );
	marron2.position.set(135, 20, 30);
	window.scene.add( marron2 ) ;
}

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;
	var canvasRatio = canvasWidth / canvasHeight;
	// LIGHTS
	 //window.scene.add( new THREE.AmbientLight( 0xffffff, 0.6 ) );
	 var directionalLight = new THREE.DirectionalLight( 0xffffff, 1.4 );
	 directionalLight.position.set( 100, 100, 50 );
	 window.scene.add( directionalLight );
	 

	// RENDERER

	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0xFFFFFF, 1 );



	// CAMERA
	camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
	camera.position.set(0, 120, 300 );
	// CONTROLS
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0,0,0);

	
	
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

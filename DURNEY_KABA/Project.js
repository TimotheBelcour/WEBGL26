"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from './lib/dat.gui.min.js';

var camera, renderer;
var windowScale;

window.scene = new THREE.Scene();
import {Coordinates} from './lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();
var bCube = true;
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;

function fillScene() {

	// LIGHTS
	window.scene.add( new THREE.AmbientLight( 0x333333 ) );

	var light = new THREE.DirectionalLight( 0xFFFFFF, 0.9 );
	light.position.set( -1300, 700, 1240 );

	window.scene.add( light );

	light = new THREE.DirectionalLight( 0xFFFFFF, 0.7 );
	light.position.set( 1000, -500, -1200 );

	window.scene.add( light );

    // Skybox à modifier
	window.scene.background = new THREE.CubeTextureLoader()
	.setPath( 'textures/skybox/' )
	.load( ['px.jpg', 'nx.jpg',
			'py.jpg', 'ny.jpg',
			'pz.jpg', 'nz.jpg' ]);

    //createBottle();
	//createDandelion();
	createLeaves();
}

function createLeaves() {

    var geometry = new THREE.PlaneGeometry( 200, 200 );
    var textureLoader = new THREE.TextureLoader();
    var texture = textureLoader.load('feuille.png');
    var material = new THREE.MeshPhongMaterial( { map: texture, side: THREE.DoubleSide, transparent: true } );
    var plane = new THREE.Mesh( geometry, material );
    plane.position.set( 0, 0, 0 );
    window.scene.add( plane );
}

function createBranch() {
    // Simple tige composée de plusieurs cylindres

}

function createBottle(){

    const points = [];

    // profil 2D de la bouteille (X = rayon, Y = hauteur)

    points.push(new THREE.Vector2(2.0, 0));   // base
    points.push(new THREE.Vector2(2.2, 1));
    points.push(new THREE.Vector2(2.1, 4));
    points.push(new THREE.Vector2(2.0, 8));
    points.push(new THREE.Vector2(1.8, 11));  // épaule
    points.push(new THREE.Vector2(1.2, 14));
    points.push(new THREE.Vector2(0.8, 17));  // col
    points.push(new THREE.Vector2(0.7, 20));
    points.push(new THREE.Vector2(0.9, 21));  // goulot
    points.push(new THREE.Vector2(0.8, 22));

    const geometry = new THREE.LatheGeometry(points, 64);

    const material = new THREE.MeshPhongMaterial({
        color: 0x111111,
        shininess: 80,
        specular: 0x555555
    });

    const bottle = new THREE.Mesh(geometry, material);

    bottle.position.set(0, 0, 0);

    scene.add(bottle);
}


function createDandelion() {
    // Discrétisation sur une sphère, puis ajout des graines à ces points
	var radius = 100;
    var numTheta = 8; // nombre de divisions en latitude
    var numPhi = 16; // nombre de divisions en longitude
    var cylinderHeight = 60;
    var cylinderRadius = 0.5;

    for (var i = 1; i < numTheta; i++) { // éviter les pôles pour éviter les duplications
        var theta = i * Math.PI / numTheta;
        for (var j = 0; j < numPhi; j++) {
            var phi = j * 2 * Math.PI / numPhi;
            var x = radius * Math.sin(theta) * Math.cos(phi);
            var y = radius * Math.cos(theta);
            var z = radius * Math.sin(theta) * Math.sin(phi);

            // direction radiale
            var direction = new THREE.Vector3(x, y, z).normalize();

            // créer le cylindre
            var geometry = new THREE.CylinderGeometry(cylinderRadius, cylinderRadius, cylinderHeight);
            var material = new THREE.MeshPhongMaterial({ color: 0xFFFFFF });
            var cylinder = new THREE.Mesh(geometry, material);

            // positionner à la surface
            cylinder.position.set(x, y, z);

            // orienter le cylindre vers l'extérieur
            cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);

            window.scene.add(cylinder);
        }
    }
}

function createVase() {

}

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;

	// CAMERA
	camera = new THREE.PerspectiveCamera( 45, canvasWidth/ canvasHeight, 100, 20000 );
	camera.position.set( 200, 200, 500);

	// RENDERER
	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.setSize( canvasWidth, canvasHeight );
	renderer.setClearColor( 0xAAAAAA, 1.0 );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;

	// CONTROLS

	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0, 0, 0);

}

// EVENT HANDLERS

function addToDOM() {
	var container = document.getElementById( 'webGL');
	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length>0) {
		container.removeChild(canvas[0]);
	}
	container.appendChild( renderer.domElement );
}

function animate() {
	requestAnimationFrame( animate );
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update( delta );

	renderer.render( scene, camera );
}

try {
	init();
	fillScene();
	addToDOM();
	animate();
} catch(e) {
	var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
	$('#webGL').append(errorReport+e);
}

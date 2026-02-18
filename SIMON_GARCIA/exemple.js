"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Coordinates } from "../lib/Coordinates.js";
import { dat } from "../lib/dat.gui.min.js";
import { OBJLoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/OBJLoader.js';

var camera, renderer;
var windowScale;

window.scene = new THREE.Scene();

var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
var object;

function fillScene() {
	window.scene = new THREE.Scene();
	scene.fog = new THREE.Fog(0x808080, 2000, 4000);

	// LIGHTS
	var ambientLight = new THREE.AmbientLight(0x222222);

	var light = new THREE.DirectionalLight(0xFFFFFF, 1.0);
	light.position.set(200, 400, 500);

	var light2 = new THREE.DirectionalLight(0xFFFFFF, 1.0);
	light2.position.set(-500, 250, -200);

	window.scene.add(ambientLight);
	window.scene.add(light);
	window.scene.add(light2);


	const loader = new OBJLoader();
	// Charger le fichier
	loader.load(
		'newskeleton.obj',
		function (object) {
			object.position.y = 100;
			object.position.x = 0;
			object.position.z = 0;

			object.rotation.x -= -90 * Math.PI / 180;
			window.scene.add(object);



		}
	);



}

function init() {
	var canvasWidth = innerWidth;
	var canvasHeight = innerHeight;
	var canvasRatio = canvasWidth / canvasHeight;

	// RENDERER
	renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor(0xAAAAAA, 1.0);

	//var container = document.getElementById('webGL');
	//container.appendChild( renderer.domElement );

	// CAMERA
	camera = new THREE.PerspectiveCamera(30, canvasRatio, 1, 10000);

	// CONTROL
	cameraControls = new OrbitControls(camera, renderer.domElement);
	//cameraControls.target.set(0,50,0);
	camera.position.set(-10, 250, 100);
	cameraControls.target.set(0, 270,0);


}

function addToDOM() {
	var container = document.getElementById('webGL');
	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length > 0) {
		container.removeChild(canvas[0]);
	}
	container.appendChild(renderer.domElement);
}

function animate() {
	window.requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);

	if (effectController.newGridX !== gridX || effectController.newGridY !== gridY || effectController.newGridZ !== gridZ || effectController.newGround !== ground || effectController.newAxes !== axes) {
		gridX = effectController.newGridX;
		gridY = effectController.newGridY;
		gridZ = effectController.newGridZ;
		ground = effectController.newGround;
		axes = effectController.newAxes;

		fillScene();
		drawHelpers();
	}
	renderer.render(window.scene, camera);
}

function drawHelpers() {
	if (ground) {
		Coordinates.drawGround({ size: 10000 });
	}
	if (gridX) {
		Coordinates.drawGrid({ size: 10000, scale: 0.01 });
	}
	if (gridY) {
		Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "y" });
	}
	if (gridZ) {
		Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "z" });
	}
	if (axes) {
		Coordinates.drawAllAxes({ axisLength: 200, axisRadius: 1, axisTess: 50 });
	}
}

function setupGui() {

	effectController = {

		newGridX: gridX,
		newGridY: gridY,
		newGridZ: gridZ,
		newGround: ground,
		newAxes: axes
	};

	var gui = new dat.GUI();
	gui.add(effectController, "newGridX").name("Show XZ grid");
	gui.add(effectController, "newGridY").name("Show YZ grid");
	gui.add(effectController, "newGridZ").name("Show XY grid");
	gui.add(effectController, "newGround").name("Show ground");
	gui.add(effectController, "newAxes").name("Show axes");
}

try {
	init();
	fillScene();
	setupGui();
	drawHelpers();
	addToDOM();
	animate();
} catch (e) {

}

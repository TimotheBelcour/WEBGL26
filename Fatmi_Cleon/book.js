"use strict";
/* global THREE, document, window */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, renderer, scene, controls, clock;

function init() {
	const canvasWidth = 846;
	const canvasHeight = 494;

	scene = new THREE.Scene();

	renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor(0xAAAAAA, 1.0);

	camera = new THREE.PerspectiveCamera(60, canvasWidth / canvasHeight, 1, 10000);
	camera.position.set(200, 150, 300);

	controls = new OrbitControls(camera, renderer.domElement);
	controls.target.set(0, 0, 0);

	clock = new THREE.Clock();

	// lights
	const ambient = new THREE.AmbientLight(0x666666);
	const dir = new THREE.DirectionalLight(0xffffff, 0.8);
	dir.position.set(1, 2, 1);
	scene.add(ambient, dir);

	// Add the textured box
	addTexturedBook();

	// ground grid for reference
	const grid = new THREE.GridHelper(400, 20, 0x888888, 0xcccccc);
	scene.add(grid);

	addToDOM();
	animate();
}

function addTexturedBook() {
	const loader = new THREE.TextureLoader();

	const coverTex = loader.load('textures/bookCover.webp');
	const pagesTex = loader.load('textures/pages.avif');

	// Improve texture appearance
	[coverTex, pagesTex].forEach(t => {
		t.anisotropy = renderer.capabilities.getMaxAnisotropy();
		t.encoding = THREE.sRGBEncoding;
	});

	// Materials for the 6 faces of the box: +X, -X, +Y, -Y, +Z, -Z
	const coverMaterial = new THREE.MeshStandardMaterial({ map: coverTex });
	const pagesMaterial = new THREE.MeshStandardMaterial({ map: pagesTex });

	const materials = [
		pagesMaterial, // right (unchanged)
		coverMaterial, // left -> cover
		coverMaterial, // top -> cover
		coverMaterial, // bottom -> cover
		pagesMaterial, // front -> pages
		pagesMaterial  // back -> pages
	];

	// Create a slightly flattened box to resemble a book
	const geometry = new THREE.BoxGeometry(120, 8, 180);
	const mesh = new THREE.Mesh(geometry, materials);
	mesh.position.y = 8 / 2;
	scene.add(mesh);

	// (Cover plane removed — cover texture remains on front/back faces of the box)
}

function addToDOM() {
	const container = document.getElementById('webGL');
	if (!container) {
		// create a container if missing
		const c = document.createElement('div');
		c.id = 'webGL';
		document.body.appendChild(c);
	}
	const target = document.getElementById('webGL');
	// remove existing canvas
	const canvas = target.getElementsByTagName('canvas');
	if (canvas.length > 0) target.removeChild(canvas[0]);
	target.appendChild(renderer.domElement);
}

function animate() {
	requestAnimationFrame(animate);
	render();
}

function render() {
	const delta = clock.getDelta();
	controls.update(delta);
	renderer.render(scene, camera);
}

try {
	init();
} catch (e) {
	console.error('Error initializing scene', e);
}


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
	camera.position.set(300, 180, 300);

	controls = new OrbitControls(camera, renderer.domElement);
	controls.target.set(0, 40, 0);

	clock = new THREE.Clock();

	// lights
	const ambient = new THREE.AmbientLight(0x666666);
	const dir = new THREE.DirectionalLight(0xffffff, 0.9);
	dir.position.set(100, 200, 100);
	const dir2 = new THREE.DirectionalLight(0xffffff, 0.4);
	dir2.position.set(-100, 50, -100);
	scene.add(ambient, dir, dir2);

	// ground grid for reference
	const grid = new THREE.GridHelper(600, 20, 0x888888, 0xcccccc);
	scene.add(grid);

	// add wooden rounded box
	addWoodenBox();

	addToDOM();
	animate();
}

function addWoodenBox() {
	const loader = new THREE.TextureLoader();
	const woodTex = loader.load('textures/wood.jpg');
	const normalTex = loader.load('textures/cracked_n.png');

	woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
	woodTex.repeat.set(0.05, 0.05);
	woodTex.encoding = THREE.sRGBEncoding;

	const material = new THREE.MeshStandardMaterial({
		map: woodTex,
		normalMap: normalTex,
		metalness: 0.05,
		roughness: 0.85
	});

	// Rounded rectangle shape generator
	function roundedRectShape(w, h, r) {
		const x = -w / 2;
		const y = -h / 2;
		const shape = new THREE.Shape();
		shape.moveTo(x + r, y);
		shape.lineTo(x + w - r, y);
		shape.quadraticCurveTo(x + w, y, x + w, y + r);
		shape.lineTo(x + w, y + h - r);
		shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
		shape.lineTo(x + r, y + h);
		shape.quadraticCurveTo(x, y + h, x, y + h - r);
		shape.lineTo(x, y + r);
		shape.quadraticCurveTo(x, y, x + r, y);
		return shape;
	}

	// Make the box much smaller and add a slightly larger lid that fits over it
	const scaleFactor = 0.45;
	const W = Math.round(220 * scaleFactor); // width X
	const H = Math.round(140 * scaleFactor); // depth Z
	const baseDepth = Math.round(60 * scaleFactor); // thickness of base
	const innerLidDepth = Math.round(10 * scaleFactor); // small inner lid thickness
	const outerLidDepth = Math.round(14 * scaleFactor); // outer lid thickness (the cover)

	// Base (inner box)
	const baseShape = roundedRectShape(W, H, Math.round(30 * scaleFactor));
	const baseGeom = new THREE.ExtrudeGeometry(baseShape, { depth: baseDepth, bevelEnabled: false, curveSegments: 12 });
	baseGeom.computeVertexNormals();
	const base = new THREE.Mesh(baseGeom, material);
	base.rotation.x = -Math.PI / 2;
	base.position.y = baseDepth / 2;
	scene.add(base);

	// Outer lid (slightly larger, acts as cover that fits over the base)
	const lidMargin = Math.round(3 * scaleFactor);
	const outerW = W + lidMargin * 2;
	const outerH = H + lidMargin * 2;
	const outerLidShape = roundedRectShape(outerW, outerH, Math.round(28 * scaleFactor));
	const outerLidGeom = new THREE.ExtrudeGeometry(outerLidShape, { depth: outerLidDepth, bevelEnabled: false, curveSegments: 12 });
	outerLidGeom.computeVertexNormals();
	// Outer lid (the cover). Modify the size, inset, or `outerLid.position` here
	// if you want the lid to sit differently relative to the base.
	const outerLid = new THREE.Mesh(outerLidGeom, material);
	outerLid.rotation.x = -Math.PI / 2;
	// Position the outer lid higher so it clearly appears as a separate cover
	// (raise this value to lift the cover further)
	outerLid.position.y = baseDepth + (outerLidDepth / 2) + 5;
	scene.add(outerLid);

	// Inner lid (thin insert sitting on top of base to suggest thickness)
	const innerInset = 3;
	const innerLidShape = roundedRectShape(W - innerInset * 2, H - innerInset * 2, Math.round(26 * scaleFactor));
	const innerLidGeom = new THREE.ExtrudeGeometry(innerLidShape, { depth: innerLidDepth, bevelEnabled: false, curveSegments: 12 });
	innerLidGeom.computeVertexNormals();
	const innerLid = new THREE.Mesh(innerLidGeom, material);
	innerLid.rotation.x = -Math.PI / 2;
	innerLid.position.y = baseDepth + (innerLidDepth / 2) + 0.6; // small gap for seam
	scene.add(innerLid);

	// Optional small decorative seam and clasp adjusted for new scale
	const seamMat = new THREE.MeshStandardMaterial({ color: 0x2e1f10 });
	const seamGeom = new THREE.BoxGeometry(Math.max(10, W - 40), 1, 2);
	const seamMesh = new THREE.Mesh(seamGeom, seamMat);
	seamMesh.rotation.x = -Math.PI / 2;
	seamMesh.position.y = baseDepth + 1.2;
	seamMesh.position.z = (H / 2) - Math.max(8, Math.round(12 * scaleFactor));
	scene.add(seamMesh);

	// small clasp
	const claspGeom = new THREE.BoxGeometry(Math.max(4, Math.round(8 * scaleFactor)), Math.max(4, Math.round(8 * scaleFactor)), Math.max(3, Math.round(6 * scaleFactor)));
	const clasp = new THREE.Mesh(claspGeom, new THREE.MeshStandardMaterial({ color: 0x2b2b2b }));
	clasp.position.set(0, baseDepth + Math.max(2, Math.round(4 * scaleFactor)), (H / 2) - Math.max(6, Math.round(8 * scaleFactor)));
	scene.add(clasp);
}

function addToDOM() {
	let container = document.getElementById('webGL');
	if (!container) {
		container = document.createElement('div');
		container.id = 'webGL';
		document.body.appendChild(container);
	}
	const canvas = container.getElementsByTagName('canvas');
	if (canvas.length > 0) container.removeChild(canvas[0]);
	container.appendChild(renderer.domElement);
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


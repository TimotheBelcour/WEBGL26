"use strict";

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let camera, renderer, scene, controls, clock;
const textureLoader = new THREE.TextureLoader();

function init() {
	const canvasWidth = 1200;
	const canvasHeight = 700;

	scene = new THREE.Scene();
	scene.background = new THREE.Color(0x2a2a2a);

	renderer = new THREE.WebGLRenderer({ antialias: true });
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.shadowMap.enabled = true;

	camera = new THREE.PerspectiveCamera(60, canvasWidth / canvasHeight, 1, 40000);
	camera.position.set(400, 250, 400);

	controls = new OrbitControls(camera, renderer.domElement);
	controls.target.set(0, 0, 0);
	controls.autoRotate = false;

	clock = new THREE.Clock();

	// Lighting
	const ambientLight = new THREE.AmbientLight(0x666666);
	const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
	directionalLight.position.set(300, 400, 300);
	directionalLight.castShadow = true;
	directionalLight.shadow.mapSize.width = 2048;
	directionalLight.shadow.mapSize.height = 2048;

	const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.8);
	directionalLight2.position.set(-300, 300, -300);

	scene.add(ambientLight);
	scene.add(directionalLight);
	scene.add(directionalLight2);

	// Create all objects
	createSkybox();
	createWoodenBox();
	createBook();
	createBlackBoxAssembly();

	

	addToDOM();
	animate();
}

/**
 * Crée la skybox avec 6 faces texturées
 */
function createSkybox() {
	const cubeSize = 2000;

	const textureFiles = {
		top: 'skybox/skybox_top.png',
		bottom: 'skybox/skybox_bottom.png',
		front: 'skybox/skybox_front.png',
		back: 'skybox/skybox_back.png',
		left: 'skybox/skybox_left.png',
		right: 'skybox/skybox_right.png'
	};

	const materials = {};
	for (const [key, file] of Object.entries(textureFiles)) {
		const texture = textureLoader.load(file);
		materials[key] = new THREE.MeshBasicMaterial({
			map: texture,
			side: THREE.DoubleSide
		});
	}

	// Top face
	const topCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.top
	);
	topCube.position.y = cubeSize / 2;
	topCube.rotation.x = -Math.PI / 2;
	scene.add(topCube);

	// Bottom face
	const bottomCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.bottom
	);
	bottomCube.position.y = -cubeSize / 2;
	bottomCube.rotation.x = Math.PI / 2;
	scene.add(bottomCube);

	// Front face
	const frontCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.front
	);
	frontCube.position.z = cubeSize / 2;
	scene.add(frontCube);

	// Back face
	const backCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.back
	);
	backCube.position.z = -cubeSize / 2;
	backCube.rotation.y = Math.PI;
	scene.add(backCube);

	// Left face
	const leftCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.left
	);
	leftCube.position.x = cubeSize / 2;
	leftCube.rotation.y = -Math.PI / 2;
	leftCube.rotation.z = Math.PI;
	scene.add(leftCube);

	// Right face
	const rightCube = new THREE.Mesh(
		new THREE.PlaneGeometry(cubeSize, cubeSize),
		materials.right
	);
	rightCube.position.x = -cubeSize / 2;
	rightCube.rotation.y = Math.PI / 2;
	scene.add(rightCube);
}

/**
 * Crée une boîte en bois avec couvercle
 */
function createWoodenBox() {
	// Charger les textures
	const woodTex = textureLoader.load('textures/wood.jpg');
	const normalTex = textureLoader.load('textures/cracked_n.png');

	woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
	woodTex.repeat.set(0.05, 0.05);

	const woodMaterial = new THREE.MeshStandardMaterial({
		map: woodTex,
		normalMap: normalTex,
		metalness: 0.05,
		roughness: 0.85
	});

	const seamMaterial = new THREE.MeshStandardMaterial({ color: 0x2e1f10 });
	const claspMaterial = new THREE.MeshStandardMaterial({ color: 0x2b2b2b });

	// Paramètres de la boîte
	const scaleFactor = 0.45;
	const W = Math.round(220 * scaleFactor);
	const H = Math.round(140 * scaleFactor);
	const baseDepth = Math.round(60 * scaleFactor);
	const innerLidDepth = Math.round(10 * scaleFactor);
	const outerLidDepth = Math.round(14 * scaleFactor);

	// Fonction pour créer une forme rectangulaire arrondie
	const roundedRectShape = (w, h, r) => {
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
	};

	// Base de la boîte
	const baseShape = roundedRectShape(W, H, Math.round(30 * scaleFactor));
	const baseGeom = new THREE.ExtrudeGeometry(baseShape, {
		depth: baseDepth,
		bevelEnabled: false,
		curveSegments: 12
	});
	baseGeom.computeVertexNormals();
	const base = new THREE.Mesh(baseGeom, woodMaterial);
	base.castShadow = true;
	base.receiveShadow = true;
	base.rotation.x = -Math.PI / 2;
	base.position.set(0, baseDepth / 2, -100);
	scene.add(base);

	// Couvercle extérieur
	const lidMargin = Math.round(3 * scaleFactor);
	const outerW = W + lidMargin * 2;
	const outerH = H + lidMargin * 2;
	const outerLidShape = roundedRectShape(outerW, outerH, Math.round(28 * scaleFactor));
	const outerLidGeom = new THREE.ExtrudeGeometry(outerLidShape, {
		depth: outerLidDepth,
		bevelEnabled: false,
		curveSegments: 12
	});
	outerLidGeom.computeVertexNormals();
	const outerLid = new THREE.Mesh(outerLidGeom, woodMaterial);
	outerLid.castShadow = true;
	outerLid.receiveShadow = true;
	outerLid.rotation.x = -Math.PI / 2;
	outerLid.position.set(0, baseDepth + (outerLidDepth / 2) + 5, -100);
	scene.add(outerLid);

	// Couvercle intérieur
	const innerInset = 3;
	const innerLidShape = roundedRectShape(W - innerInset * 2, H - innerInset * 2, Math.round(26 * scaleFactor));
	const innerLidGeom = new THREE.ExtrudeGeometry(innerLidShape, {
		depth: innerLidDepth,
		bevelEnabled: false,
		curveSegments: 12
	});
	innerLidGeom.computeVertexNormals();
	const innerLid = new THREE.Mesh(innerLidGeom, woodMaterial);
	innerLid.castShadow = true;
	innerLid.receiveShadow = true;
	innerLid.rotation.x = -Math.PI / 2;
	innerLid.position.set(0, baseDepth + (innerLidDepth / 2) + 0.6, -100);
	scene.add(innerLid);

	// Couture décorative
	const seamGeom = new THREE.BoxGeometry(Math.max(10, W - 40), 1, 2);
	const seamMesh = new THREE.Mesh(seamGeom, seamMaterial);
	seamMesh.rotation.x = -Math.PI / 2;
	seamMesh.position.set(0, baseDepth + 1.2, (H / 2) - Math.max(8, Math.round(12 * scaleFactor)) - 100);
	scene.add(seamMesh);

	// Fermeture décorative
	const claspGeom = new THREE.BoxGeometry(
		Math.max(4, Math.round(8 * scaleFactor)),
		Math.max(4, Math.round(8 * scaleFactor)),
		Math.max(3, Math.round(6 * scaleFactor))
	);
	const clasp = new THREE.Mesh(claspGeom, claspMaterial);
	clasp.position.set(0, baseDepth + Math.max(2, Math.round(4 * scaleFactor)), (H / 2) - Math.max(6, Math.round(8 * scaleFactor)) - 100);
	scene.add(clasp);
}

/**
 * Crée un livre texturé
 */
function createBook() {
	const coverTex = textureLoader.load('textures/bookCover.webp');
	const pagesTex = textureLoader.load('textures/pages.avif');

	// Améliorer l'apparence des textures
	[coverTex, pagesTex].forEach(t => {
		t.anisotropy = renderer.capabilities.getMaxAnisotropy();
	});

	// Matériaux pour les 6 faces du livre
	const coverMaterial = new THREE.MeshStandardMaterial({ map: coverTex });
	const pagesMaterial = new THREE.MeshStandardMaterial({ map: pagesTex });

	const materials = [
		pagesMaterial,  // right
		coverMaterial,  // left
		coverMaterial,  // top
		coverMaterial,  // bottom
		pagesMaterial,  // front
		pagesMaterial   // back
	];

	// Créer la géométrie du livre (boîte aplatie)
	const geometry = new THREE.BoxGeometry(120, 8, 180);
	const book = new THREE.Mesh(geometry, materials);
	book.castShadow = true;
	book.receiveShadow = true;
	book.position.set(150, 8 / 2, 0);
	scene.add(book);

	
}

/**
 * Crée une boîte noire avec un petit plan jaune qui rentre dedans
 * et 2-3 cylindres pour rappeler la référence.
 * Modifiez les positions ci-dessous pour ajuster l'apparence.
 */
function createBlackBoxAssembly() {
	// Restore a solid black box (like before) and place the decorative elements
	const boxW = 80, boxH = 50, boxD = 50;
	const blackMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, metalness: 0.2, roughness: 0.35 });
	const boxGeom = new THREE.BoxGeometry(boxW, boxH, boxD);
	const blackBox = new THREE.Mesh(boxGeom, blackMat);
	blackBox.castShadow = true;
	blackBox.receiveShadow = true;
	// position box to the left of the scene (adjust boxX to move it)
	const boxX = -320;
	blackBox.position.set(boxX, boxH / 2, 0);
	scene.add(blackBox);

	// Place cylinders so they "stick out" at the top-left of the box
	const cylMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.6, roughness: 0.25 });
	const cylRadius = 3, cylLength = 20;
	for (let i = 0; i < 3; i++) {
		const cylGeom = new THREE.CylinderGeometry(cylRadius, cylRadius, cylLength, 24);
		const cyl = new THREE.Mesh(cylGeom, cylMat);
		cyl.castShadow = true;
		cyl.receiveShadow = true;
		const zOffset = (i - 1) * 10; // -10, 0, +10 along depth
		// Position cylinders at left side (slightly outside) and up near the top
		cyl.position.set(boxX - boxW / 2 - 6, boxH - 6, zOffset);
		// rotate so cylinder axis is horizontal (along X)
		cyl.rotation.z = Math.PI / 2;
		scene.add(cyl);
	}

	// Small yellow plane placed to the left and low (bottom-left)
	const planeW = 36, planeH = 18;
	const yellowMat = new THREE.MeshStandardMaterial({ color: 0xFFD400, side: THREE.DoubleSide, metalness: 0.05, roughness: 0.4 });
	const planeGeom = new THREE.PlaneGeometry(planeW, planeH);
	const yellowPlane = new THREE.Mesh(planeGeom, yellowMat);
	yellowPlane.castShadow = true;
	yellowPlane.receiveShadow = true;
	// rotate so plane's normal faces +X (so it can "enter" the left side toward the box center)
	yellowPlane.rotation.y = Math.PI;
    yellowPlane.rotation.x = -Math.PI / 2; // make it horizontal (flat on the ground)
	// position the plane to the left-bottom of the box
	yellowPlane.position.set(boxX - boxW / 2 - 8, 8, -6);
	scene.add(yellowPlane);
}

function addToDOM() {
	let container = document.getElementById('webGL');
	if (!container) {
		container = document.createElement('div');
		container.id = 'webGL';
		container.style.cssText = 'width: 100%; height: 100%;';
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
	console.error('Erreur lors de l\'initialisation:', e);
	document.body.innerHTML += '<p style="color: red; padding: 20px;">Erreur: ' + e.message + '</p>';
}

"use strict";

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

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
	createTable();
	createWoodenBox();
	createBook();
	createBlackBoxAssembly();
	createSkull();
	createVerre();
	createFiole();

	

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
	base.position.set(-150, 128, 80);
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
	outerLid.position.set(-150, 128 + baseDepth + (outerLidDepth / 2), 80);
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
	innerLid.position.set(-150, 128 + baseDepth + (innerLidDepth / 2), 80);
	scene.add(innerLid);

	// Couture décorative
	const seamGeom = new THREE.BoxGeometry(Math.max(10, W - 40), 1, 2);
	const seamMesh = new THREE.Mesh(seamGeom, seamMaterial);
	seamMesh.rotation.x = -Math.PI / 2;
	seamMesh.position.set(-150, 128 + baseDepth + 1.2, (H / 2) - Math.max(8, Math.round(12 * scaleFactor)) + 80);
	scene.add(seamMesh);

	// Fermeture décorative
	const claspGeom = new THREE.BoxGeometry(
		Math.max(4, Math.round(8 * scaleFactor)),
		Math.max(4, Math.round(8 * scaleFactor)),
		Math.max(3, Math.round(6 * scaleFactor))
	);
	const clasp = new THREE.Mesh(claspGeom, claspMaterial);
	clasp.position.set(-150, 128 + baseDepth + Math.max(2, Math.round(4 * scaleFactor)), (H / 2) - Math.max(6, Math.round(8 * scaleFactor)) + 80);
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
	book.position.set(-30, 132, 80);
	book.rotation.z = 0;
	scene.add(book);

	
}

/**
 * Crée une boîte noire avec un petit plan jaune qui rentre dedans
 * et 2-3 cylindres pour rappeler la référence.
 * Modifiez les positions ci-dessous pour ajuster l'apparence.
 */
function createBlackBoxAssembly() {
	// Restore a solid black box (like before) and place the decorative elements
	const boxW = 80, boxH = 25, boxD = 50;
	const blackMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, metalness: 0.2, roughness: 0.35 });
	const boxGeom = new THREE.BoxGeometry(boxW, boxH, boxD);
	const blackBox = new THREE.Mesh(boxGeom, blackMat);
	blackBox.castShadow = true;
	blackBox.receiveShadow = true;
	// position box to the left of the scene (adjust boxX to move it)
	const boxX = 150;
	blackBox.position.set(boxX, 140, 60);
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
		cyl.position.set(boxX - boxW / 2 - 6, 172, zOffset + 60);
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
	yellowPlane.position.set(boxX - boxW / 2 - 8, 128, -6 + 60);
	scene.add(yellowPlane);
}

/**
 * Crée une table/plateau pour poser les objets de la nature morte
 */
function createTable() {
	const tableWidth = 400;
	const tableDepth = 300;
	const tableHeight = 15;
	const tableLegHeight = 120;

	// Plateau de la table
	const topMat = new THREE.MeshStandardMaterial({ 
		color: 0x8B7355,
		metalness: 0.1,
		roughness: 0.7
	});
	const topGeom = new THREE.BoxGeometry(tableWidth, tableHeight, tableDepth);
	const tableTop = new THREE.Mesh(topGeom, topMat);
	tableTop.castShadow = true;
	tableTop.receiveShadow = true;
	tableTop.position.set(0, tableLegHeight, 0);
	scene.add(tableTop);

	// Pieds de la table
	const legWidth = 15;
	const legDepth = 15;
	const legMat = new THREE.MeshStandardMaterial({ 
		color: 0x654321,
		metalness: 0.05,
		roughness: 0.8
	});
	
	const legPositions = [
		[-tableWidth / 2 + 20, tableLegHeight / 2, -tableDepth / 2 + 20],
		[tableWidth / 2 - 20, tableLegHeight / 2, -tableDepth / 2 + 20],
		[-tableWidth / 2 + 20, tableLegHeight / 2, tableDepth / 2 - 20],
		[tableWidth / 2 - 20, tableLegHeight / 2, tableDepth / 2 - 20]
	];

	const legGeom = new THREE.BoxGeometry(legWidth, tableLegHeight, legDepth);
	legPositions.forEach(pos => {
		const leg = new THREE.Mesh(legGeom, legMat);
		leg.castShadow = true;
		leg.receiveShadow = true;
		leg.position.set(pos[0], pos[1], pos[2]);
		scene.add(leg);
	});
}

/**
 * Charge et crée le crâne à partir du fichier STL
 */
function createSkull() {
	const loader = new STLLoader();
	loader.load(
		'crâne.stl',
		function(geometry) {
			if (!geometry.hasAttribute('normal')) {
				geometry.computeVertexNormals();
			}
			const material = new THREE.MeshStandardMaterial({ 
				color: 0xD4AF37, // Or/golden
				metalness: 0.3,
				roughness: 0.6
			});
			const mesh = new THREE.Mesh(geometry, material);
			mesh.castShadow = true;
			mesh.receiveShadow = true;

			// Ajuster l'échelle et position pour la nature morte - crâne au centre, au-dessus du livre
			mesh.scale.set(1.2, 1.2, 1.2);
			mesh.position.set(-30, 132, 80);
			mesh.rotation.y = 0;
			mesh.rotation.x = -Math.PI / 2;

			scene.add(mesh);
			console.log('crâne.stl chargé et ajouté à la scène');
		},
		function(xhr) {
			if (xhr && xhr.lengthComputable) {
				const percent = (xhr.loaded / xhr.total) * 100;
				console.log('crâne.stl ' + Math.round(percent) + '% chargé');
			}
		},
		function(error) {
			console.error('Erreur lors du chargement de crâne.stl', error);
		}
	);
}

/**
 * Charge et crée le verre (fiole) à partir du fichier OBJ
 */
function createVerre() {
	const loader = new OBJLoader();
	loader.load(
		'verre.obj',
		function(object) {
			object.traverse(function(child) {
				if (child.isMesh) {
					child.material = new THREE.MeshStandardMaterial({ 
						color: 0xFFD700, // Or liquide
						metalness: 0.2,
						roughness: 0.4,
						transparent: true,
						opacity: 0.8
					});
					child.castShadow = true;
					child.receiveShadow = true;
				}
			});

		object.scale.set(1.8, 1.8, 1.8);
		object.position.set(-150, 170, 80);
		object.rotation.y = 0;
		object.rotation.x = Math.PI / 2;
		object.rotation.z = 0;
			scene.add(object);
			console.log('verre.obj chargé et ajouté à la scène');
		},
		function(xhr) {
			if (xhr && xhr.lengthComputable) {
				const percent = (xhr.loaded / xhr.total) * 100;
				console.log('verre.obj ' + Math.round(percent) + '% chargé');
			}
		},
		function(error) {
			console.error('Erreur lors du chargement de verre.obj', error);
		}
	);
}

/**
 * Charge et crée la fiole à partir du fichier OBJ
 */
function createFiole() {
	const loader = new OBJLoader();
	loader.load(
		'fiole.obj',
		function(object) {
			object.traverse(function(child) {
				if (child.isMesh) {
					child.material = new THREE.MeshStandardMaterial({ 
						color: 0xD4AF37, // Or/golden
						metalness: 0.4,
						roughness: 0.3
					});
					child.castShadow = true;
					child.receiveShadow = true;
				}
			});

		object.scale.set(2.2, 2.2, 2.2);
		object.position.set(100, 128, -40);
		object.rotation.y = 0;
		object.rotation.x = -Math.PI / 2;
		object.rotation.z = 0;
			scene.add(object);
			console.log('fiole.obj chargé et ajouté à la scène');
		},
		function(xhr) {
			if (xhr && xhr.lengthComputable) {
				const percent = (xhr.loaded / xhr.total) * 100;
				console.log('fiole.obj ' + Math.round(percent) + '% chargé');
			}
		},
		function(error) {
			console.error('Erreur lors du chargement de fiole.obj', error);
		}
	);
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

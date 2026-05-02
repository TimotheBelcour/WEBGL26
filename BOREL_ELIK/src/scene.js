"use strict";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";

// Théo BOREL : format du tableau et limites de la piece.
const PAINTING_RATIO = 91.4 / 71.4;
const BASE_HEIGHT = 720;
const BASE_WIDTH = Math.round(BASE_HEIGHT * PAINTING_RATIO);
const ROOM = { width: 64, depth: 48, height: 34 };
const CAMERA_AZIMUTH_LIMIT = 0.34;

// Asya ELIK : initialisation de la scene, du rendu et de la camera.
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(BASE_WIDTH, BASE_HEIGHT);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(34, BASE_WIDTH / BASE_HEIGHT, 0.1, 250);
camera.position.set(2.8, 16.6, 43);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.enableZoom = false;
controls.target.set(3, 13.4, 0);
controls.update();
const lockedDistance = camera.position.distanceTo(controls.target);
const lockedPolarAngle = controls.getPolarAngle();
controls.minDistance = lockedDistance;
controls.maxDistance = lockedDistance;
controls.minPolarAngle = lockedPolarAngle;
controls.maxPolarAngle = lockedPolarAngle;
controls.minAzimuthAngle = -CAMERA_AZIMUTH_LIMIT;
controls.maxAzimuthAngle = CAMERA_AZIMUTH_LIMIT;

// Théo BOREL : references reutilisees par la GUI et l'animation.
const clock = new THREE.Clock();
const textureLoader = new THREE.TextureLoader();
const spriteGlows = [];
const animatedDust = [];
const sceneRefs = {
	ambient: null,
	spot: null,
	ceilingGlow: null,
	mirrorTint: null,
	fruitBowlGlass: null,
	fruitBowlInner: null,
	fruitBowlGroup: null
};

const guiState = {
	animate: true,
	fogEnabled: true,
	fogNear: 72,
	fogFar: 122,
	showSkybox: true,
	mirrorOpacity: 0.27,
	spriteOpacity: 0.88,
	lightBoost: 1,
	environmentIntensity: 1
};

let womanDecal = null;
let womanLegsDecal = null;
let gui = null;

// Asya ELIK : aleatoire fixe pour garder les memes textures a chaque chargement.
const seededRandom = (() => {
	let seed = 918273;
	return () => {
		seed = (seed * 16807) % 2147483647;
		return (seed - 1) / 2147483646;
	};
})();

// Théo BOREL : fabrique une texture peinte sur canvas.
function makeCanvasTexture(width, height, paint) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	paint(ctx, width, height);
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.wrapS = THREE.RepeatWrapping;
	texture.wrapT = THREE.RepeatWrapping;
	texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
	return texture;
}

// Asya ELIK : construit une normal map simple a partir d'une image de hauteur.
function makeNormalTextureFromHeight(width, height, paintHeight, strength = 3.2) {
	const heightCanvas = document.createElement("canvas");
	heightCanvas.width = width;
	heightCanvas.height = height;
	const heightCtx = heightCanvas.getContext("2d");
	paintHeight(heightCtx, width, height);

	const source = heightCtx.getImageData(0, 0, width, height);
	const outCanvas = document.createElement("canvas");
	outCanvas.width = width;
	outCanvas.height = height;
	const outCtx = outCanvas.getContext("2d");
	const out = outCtx.createImageData(width, height);

	const getHeight = (x, y) => {
		const ix = Math.max(0, Math.min(width - 1, x));
		const iy = Math.max(0, Math.min(height - 1, y));
		const index = (iy * width + ix) * 4;
		return source.data[index] / 255;
	};

	for (let y = 0; y < height; y += 1) {
		for (let x = 0; x < width; x += 1) {
			const left = getHeight(x - 1, y);
			const right = getHeight(x + 1, y);
			const top = getHeight(x, y - 1);
			const bottom = getHeight(x, y + 1);

			let nx = (left - right) * strength;
			let ny = (top - bottom) * strength;
			let nz = 1;
			const length = Math.hypot(nx, ny, nz) || 1;

			nx /= length;
			ny /= length;
			nz /= length;

			const index = (y * width + x) * 4;
			out.data[index] = (nx * 0.5 + 0.5) * 255;
			out.data[index + 1] = (ny * 0.5 + 0.5) * 255;
			out.data[index + 2] = (nz * 0.5 + 0.5) * 255;
			out.data[index + 3] = 255;
		}
	}

	outCtx.putImageData(out, 0, 0);
	const texture = new THREE.CanvasTexture(outCanvas);
	texture.wrapS = THREE.RepeatWrapping;
	texture.wrapT = THREE.RepeatWrapping;
	return texture;
}

// Théo BOREL : skybox nocturne utilisee aussi comme environment map.
function buildSkyboxTexture() {
	const makeFace = (topColor, bottomColor, accentX, accentY) =>
		makeCanvasTexture(512, 512, (ctx, w, h) => {
			const base = ctx.createLinearGradient(0, 0, 0, h);
			base.addColorStop(0, topColor);
			base.addColorStop(1, bottomColor);
			ctx.fillStyle = base;
			ctx.fillRect(0, 0, w, h);

			const glow = ctx.createRadialGradient(accentX, accentY, 10, accentX, accentY, w * 0.55);
			glow.addColorStop(0, "rgba(255, 195, 108, 0.42)");
			glow.addColorStop(0.4, "rgba(84, 70, 50, 0.18)");
			glow.addColorStop(1, "rgba(0, 0, 0, 0)");
			ctx.fillStyle = glow;
			ctx.fillRect(0, 0, w, h);

			for (let i = 0; i < 140; i += 1) {
				const x = seededRandom() * w;
				const y = seededRandom() * h;
				const size = 1 + seededRandom() * 2;
				ctx.fillStyle = `rgba(255, 245, 225, ${0.02 + seededRandom() * 0.06})`;
				ctx.fillRect(x, y, size, size);
			}
		}).image;

	const faces = [
		makeFace("#0f1625", "#020305", 380, 180),
		makeFace("#111a26", "#020305", 120, 200),
		makeFace("#102236", "#0a0b0f", 260, 80),
		makeFace("#050507", "#140e07", 280, 420),
		makeFace("#101828", "#030406", 240, 180),
		makeFace("#09111b", "#020305", 280, 220)
	];

	const cubeTexture = new THREE.CubeTexture(faces);
	cubeTexture.colorSpace = THREE.SRGBColorSpace;
	cubeTexture.needsUpdate = true;
	return cubeTexture;
}

// Asya ELIK : petit halo pour les reflets et les poussieres.
function makeGlowSpriteTexture() {
	return makeCanvasTexture(256, 256, (ctx, w, h) => {
		const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.5);
		glow.addColorStop(0, "rgba(255,255,255,1)");
		glow.addColorStop(0.24, "rgba(255,246,206,0.96)");
		glow.addColorStop(0.6, "rgba(255,210,118,0.35)");
		glow.addColorStop(1, "rgba(255,210,118,0)");
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, w, h);
	});
}

// Théo BOREL : bibliotheque de textures procedurales du projet.
const skyboxTexture = buildSkyboxTexture();
scene.background = skyboxTexture;
scene.environment = skyboxTexture;
scene.fog = new THREE.Fog(0x080808, guiState.fogNear, guiState.fogFar);

const textures = {
	floor: makeCanvasTexture(1024, 1024, (ctx, w, h) => {
		const gradient = ctx.createLinearGradient(0, 0, w, h);
		gradient.addColorStop(0, "#d8dbd7");
		gradient.addColorStop(0.5, "#c5cac9");
		gradient.addColorStop(1, "#b3b8b8");
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, w, h);

		for (let i = 0; i < 2200; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			const length = 8 + seededRandom() * 40;
			const alpha = 0.02 + seededRandom() * 0.05;

			ctx.save();
			ctx.translate(x, y);
			ctx.rotate((seededRandom() - 0.5) * 1.1);
			ctx.strokeStyle =
				seededRandom() > 0.5
					? `rgba(234,238,238,${alpha})`
					: `rgba(116,128,132,${alpha})`;
			ctx.lineWidth = 0.8 + seededRandom() * 2.4;
			ctx.beginPath();
			ctx.moveTo(-length * 0.5, 0);
			ctx.lineTo(length * 0.5, 0);
			ctx.stroke();
			ctx.restore();
		}
	}),
	floorNormal: makeNormalTextureFromHeight(1024, 1024, (ctx, w, h) => {
		ctx.fillStyle = "#808080";
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 2000; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			const length = 6 + seededRandom() * 30;
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate((seededRandom() - 0.5) * 1.2);
			ctx.strokeStyle = `rgba(255,255,255,${0.02 + seededRandom() * 0.08})`;
			ctx.lineWidth = 1 + seededRandom() * 2;
			ctx.beginPath();
			ctx.moveTo(-length * 0.5, 0);
			ctx.lineTo(length * 0.5, 0);
			ctx.stroke();
			ctx.restore();
		}
	}),
	tableTop: makeCanvasTexture(1024, 1024, (ctx, w, h) => {
		const gradient = ctx.createRadialGradient(w * 0.46, h * 0.4, 40, w * 0.5, h * 0.5, w * 0.55);
		gradient.addColorStop(0, "#eef2f4");
		gradient.addColorStop(0.55, "#d3dde2");
		gradient.addColorStop(1, "#9cadb4");
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, w, h);

		for (let i = 0; i < 1600; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			ctx.fillStyle =
				seededRandom() > 0.5
					? `rgba(255,255,255,${0.02 + seededRandom() * 0.03})`
					: `rgba(120,135,144,${0.02 + seededRandom() * 0.05})`;
			ctx.fillRect(x, y, 2 + seededRandom() * 6, 1 + seededRandom() * 2);
		}
	}),
	tableTopSpecular: makeCanvasTexture(1024, 1024, (ctx, w, h) => {
		const gradient = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.55);
		gradient.addColorStop(0, "#f6f7f9");
		gradient.addColorStop(0.45, "#c9d2d8");
		gradient.addColorStop(1, "#50595f");
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 500; i += 1) {
			ctx.fillStyle = `rgba(255,255,255,${0.05 + seededRandom() * 0.08})`;
			ctx.fillRect(seededRandom() * w, seededRandom() * h, 2 + seededRandom() * 8, 1 + seededRandom() * 3);
		}
	}),
	tableTopNormal: makeNormalTextureFromHeight(1024, 1024, (ctx, w, h) => {
		ctx.fillStyle = "#808080";
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 1800; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			const length = 8 + seededRandom() * 28;
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate((seededRandom() - 0.5) * 0.8);
			ctx.strokeStyle = `rgba(255,255,255,${0.02 + seededRandom() * 0.07})`;
			ctx.lineWidth = 1 + seededRandom() * 2;
			ctx.beginPath();
			ctx.moveTo(-length * 0.5, 0);
			ctx.lineTo(length * 0.5, 0);
			ctx.stroke();
			ctx.restore();
		}
	}, 2.5),
	fruitGlass: makeCanvasTexture(512, 512, (ctx, w, h) => {
		const base = ctx.createLinearGradient(0, 0, w, h);
		base.addColorStop(0, "rgba(255,255,255,0.92)");
		base.addColorStop(0.38, "rgba(206,222,236,0.72)");
		base.addColorStop(1, "rgba(120,148,176,0.78)");
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);

		for (let i = 0; i < 120; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			const streakW = 6 + seededRandom() * 20;
			const streakH = 38 + seededRandom() * 120;
			ctx.fillStyle = `rgba(255,255,255,${0.02 + seededRandom() * 0.045})`;
			ctx.fillRect(x, y, streakW, streakH);
		}

		const highlight = ctx.createLinearGradient(w * 0.15, 0, w * 0.55, 0);
		highlight.addColorStop(0, "rgba(255,255,255,0)");
		highlight.addColorStop(0.52, "rgba(255,255,255,0.48)");
		highlight.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = highlight;
		ctx.fillRect(0, 0, w, h);

		ctx.strokeStyle = "rgba(255,255,255,0.45)";
		ctx.lineWidth = 6;
		ctx.beginPath();
		ctx.arc(w * 0.52, h * 0.32, w * 0.24, Math.PI * 1.06, Math.PI * 1.78);
		ctx.stroke();
	}),
	fruitRed: makeCanvasTexture(512, 512, (ctx, w, h) => {
		const base = ctx.createRadialGradient(w * 0.32, h * 0.3, 20, w * 0.5, h * 0.55, w * 0.56);
		base.addColorStop(0, "#ffb08f");
		base.addColorStop(0.2, "#d7452e");
		base.addColorStop(0.72, "#8f1b16");
		base.addColorStop(1, "#4a0c0c");
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 1800; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			ctx.fillStyle =
				seededRandom() > 0.5
					? `rgba(255,214,186,${0.02 + seededRandom() * 0.04})`
					: `rgba(109,18,15,${0.03 + seededRandom() * 0.06})`;
			ctx.fillRect(x, y, 2 + seededRandom() * 5, 2 + seededRandom() * 5);
		}
	}),
	fruitOrange: makeCanvasTexture(512, 512, (ctx, w, h) => {
		const base = ctx.createRadialGradient(w * 0.32, h * 0.28, 16, w * 0.48, h * 0.52, w * 0.56);
		base.addColorStop(0, "#ffe0a3");
		base.addColorStop(0.25, "#ef9b2a");
		base.addColorStop(0.76, "#b95a12");
		base.addColorStop(1, "#65310d");
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 2200; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			ctx.fillStyle =
				seededRandom() > 0.45
					? `rgba(255,223,151,${0.02 + seededRandom() * 0.03})`
					: `rgba(147,72,8,${0.03 + seededRandom() * 0.05})`;
			ctx.beginPath();
			ctx.arc(x, y, 1 + seededRandom() * 2, 0, Math.PI * 2);
			ctx.fill();
		}
	}),
	fruitYellow: makeCanvasTexture(512, 512, (ctx, w, h) => {
		const base = ctx.createRadialGradient(w * 0.32, h * 0.28, 14, w * 0.5, h * 0.54, w * 0.56);
		base.addColorStop(0, "#fff2b0");
		base.addColorStop(0.26, "#f0c84a");
		base.addColorStop(0.72, "#c08918");
		base.addColorStop(1, "#734f10");
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 1700; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			ctx.fillStyle =
				seededRandom() > 0.5
					? `rgba(255,244,184,${0.025 + seededRandom() * 0.03})`
					: `rgba(163,108,10,${0.02 + seededRandom() * 0.04})`;
			ctx.fillRect(x, y, 2 + seededRandom() * 4, 2 + seededRandom() * 4);
		}
	}),
	windowTint: makeCanvasTexture(1024, 1024, (ctx, w, h) => {
		const base = ctx.createLinearGradient(0, 0, 0, h);
		base.addColorStop(0, "#182235");
		base.addColorStop(0.55, "#090c12");
		base.addColorStop(1, "#030405");
		ctx.fillStyle = base;
		ctx.fillRect(0, 0, w, h);

		for (let i = 0; i < 1000; i += 1) {
			ctx.fillStyle = `rgba(255,255,255,${0.01 + seededRandom() * 0.03})`;
			ctx.fillRect(seededRandom() * w, seededRandom() * h, 1 + seededRandom() * 3, 1 + seededRandom() * 3);
		}
	}),
	windowAlpha: makeCanvasTexture(1024, 1024, (ctx, w, h) => {
		ctx.fillStyle = "rgba(255,255,255,0.86)";
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 300; i += 1) {
			const x = seededRandom() * w;
			const y = seededRandom() * h;
			const length = 20 + seededRandom() * 90;
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate((seededRandom() - 0.5) * 1.2);
			ctx.strokeStyle = `rgba(0,0,0,${0.04 + seededRandom() * 0.08})`;
			ctx.lineWidth = 1 + seededRandom() * 2;
			ctx.beginPath();
			ctx.moveTo(-length * 0.5, 0);
			ctx.lineTo(length * 0.5, 0);
			ctx.stroke();
			ctx.restore();
		}
	}),
	glow: makeGlowSpriteTexture()
};

textures.floor.repeat.set(3.5, 3.5);
textures.floorNormal.repeat.set(3.5, 3.5);
textures.tableTop.repeat.set(1.4, 1.4);
textures.tableTopSpecular.repeat.set(1.4, 1.4);
textures.tableTopNormal.repeat.set(1.4, 1.4);

// Asya ELIK : materiaux principaux de la scene.
const materials = {
	floor: new THREE.MeshStandardMaterial({
		map: textures.floor,
		normalMap: textures.floorNormal,
		normalScale: new THREE.Vector2(0.45, 0.45),
		roughness: 0.96,
		metalness: 0.02
	}),
	leftWall: new THREE.MeshStandardMaterial({ color: 0x231d16, roughness: 0.95 }),
	rightWall: new THREE.MeshStandardMaterial({ color: 0x171310, roughness: 0.95 }),
	ceiling: new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.92 }),
	sill: new THREE.MeshStandardMaterial({ color: 0xc7c3bc, roughness: 0.88 }),
	frame: new THREE.MeshStandardMaterial({ color: 0xe7ddd0, roughness: 0.82 }),
	blackFrame: new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.72 }),
	wainscot: new THREE.MeshStandardMaterial({ color: 0xa96f3d, roughness: 0.8 }),
	baseboard: new THREE.MeshStandardMaterial({ color: 0xa63b2f, roughness: 0.68 }),
	radiator: new THREE.MeshStandardMaterial({ color: 0xb88238, roughness: 0.66, metalness: 0.25, envMapIntensity: 0.35 }),
	tableTop: new THREE.MeshPhongMaterial({
		map: textures.tableTop,
		normalMap: textures.tableTopNormal,
		normalScale: new THREE.Vector2(0.3, 0.3),
		specularMap: textures.tableTopSpecular,
		specular: new THREE.Color(0x9fb0b7),
		shininess: 45
	}),
	tableEdge: new THREE.MeshStandardMaterial({ color: 0x202020, roughness: 0.88 }),
	chairWood: new THREE.MeshStandardMaterial({ color: 0xa36a32, roughness: 0.86, envMapIntensity: 0.2 }),
	chairShadow: new THREE.MeshStandardMaterial({ color: 0x6a431d, roughness: 0.88 }),
	cup: new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.48, envMapIntensity: 0.15 }),
	saucer: new THREE.MeshStandardMaterial({ color: 0xe5e5df, roughness: 0.4, envMapIntensity: 0.15 }),
	fruitBowl: new THREE.MeshPhysicalMaterial({
		map: textures.fruitGlass,
		color: 0xf1f5fb,
		roughness: 0.08,
		metalness: 0.0,
		transmission: 0.95,
		thickness: 0.85,
		ior: 1.43,
		clearcoat: 1,
		clearcoatRoughness: 0.05,
		transparent: true,
		opacity: 0.9,
		envMapIntensity: 1.2
	}),
	fruitRed: new THREE.MeshStandardMaterial({ map: textures.fruitRed, roughness: 0.5, metalness: 0.02 }),
	fruitOrange: new THREE.MeshStandardMaterial({ map: textures.fruitOrange, roughness: 0.58, metalness: 0.02 }),
	fruitYellow: new THREE.MeshStandardMaterial({ map: textures.fruitYellow, roughness: 0.56, metalness: 0.02 }),
	fruitStem: new THREE.MeshStandardMaterial({ color: 0x5b3920, roughness: 0.88 }),
	fruitLeaf: new THREE.MeshStandardMaterial({ color: 0x4a6e2a, roughness: 0.82 }),
	mirrorTint: new THREE.MeshPhysicalMaterial({
		map: textures.windowTint,
		alphaMap: textures.windowAlpha,
		color: 0x090b10,
		transparent: true,
		opacity: guiState.mirrorOpacity,
		roughness: 0.1,
		metalness: 0.14,
		transmission: 0.1,
		clearcoat: 1,
		clearcoatRoughness: 0.08,
		envMapIntensity: 1
		})
	};

// Théo BOREL : helper de creation de mesh avec position, rotation et ombres.
function createMesh(geometry, material, options = {}) {
	const mesh = new THREE.Mesh(geometry, material);
	if (options.position) {
		mesh.position.copy(options.position);
	}
	if (options.rotation) {
		mesh.rotation.set(options.rotation.x, options.rotation.y, options.rotation.z);
	}
	if (options.scale) {
		mesh.scale.copy(options.scale);
	}
	mesh.castShadow = options.castShadow !== false;
	mesh.receiveShadow = options.receiveShadow !== false;
	scene.add(mesh);
	return mesh;
}

// Asya ELIK : eclairage principal de la scene.
function addLights() {
	sceneRefs.ambient = new THREE.AmbientLight(0xf4dfbf, 0.55);
	scene.add(sceneRefs.ambient);

	sceneRefs.spot = new THREE.SpotLight(0xfbe0aa, 18, 140, Math.PI * 0.42, 0.35, 1.5);
	sceneRefs.spot.position.set(-8, 31, 12);
	sceneRefs.spot.target.position.set(6, 9, 4);
	sceneRefs.spot.castShadow = true;
	sceneRefs.spot.shadow.mapSize.set(2048, 2048);
	sceneRefs.spot.shadow.bias = -0.0002;
	scene.add(sceneRefs.spot, sceneRefs.spot.target);

	sceneRefs.ceilingGlow = new THREE.PointLight(0xffdda4, 1.6, 70, 2);
	sceneRefs.ceilingGlow.position.set(-5, 28, -10);
	scene.add(sceneRefs.ceilingGlow);

	const frontFill = new THREE.DirectionalLight(0xd8e1ea, 0.7);
	frontFill.position.set(20, 20, 32);
	scene.add(frontFill);

	const leftFill = new THREE.PointLight(0xd99547, 0.65, 42, 2);
	leftFill.position.set(-26, 12, 10);
	scene.add(leftFill);
}

// Théo BOREL : fenetre du fond avec reflet et couche teintee.
function addMirrorWindow(windowWidth, windowHeight, windowZ) {
	const reflector = new Reflector(new THREE.PlaneGeometry(windowWidth, windowHeight), {
		textureWidth: 1024,
		textureHeight: 1024,
		color: 0x090909,
		clipBias: 0.003
	});
	reflector.position.set(4.8, 18.5, windowZ - 0.02);
	reflector.receiveShadow = false;
	scene.add(reflector);

	sceneRefs.mirrorTint = new THREE.Mesh(new THREE.PlaneGeometry(windowWidth, windowHeight), materials.mirrorTint);
	sceneRefs.mirrorTint.position.set(4.8, 18.5, windowZ + 0.02);
	sceneRefs.mirrorTint.renderOrder = 2;
	scene.add(sceneRefs.mirrorTint);

	addWindowSprites(windowZ + 0.12);
}

// Asya ELIK : reflets de lampes et poussieres devant la vitre.
function addWindowSprites(z) {
	const reflectedRows = [
		{ startX: -12, startY: 31.7, offsetX: 3.2, offsetY: -0.64, count: 7 },
		{ startX: -3.8, startY: 31.7, offsetX: 3.2, offsetY: -0.64, count: 7 }
	];

	reflectedRows.forEach((row, rowIndex) => {
		for (let i = 0; i < row.count; i += 1) {
			const material = new THREE.SpriteMaterial({
				map: textures.glow,
				color: 0xffefb3,
				transparent: true,
				opacity: guiState.spriteOpacity,
				depthWrite: false
			});
			const sprite = new THREE.Sprite(material);
			sprite.position.set(row.startX + i * row.offsetX, row.startY + i * row.offsetY, z);
			sprite.scale.set(3.6, 1.3, 1);
			sprite.userData = {
				baseScaleX: 3.6,
				baseScaleY: 1.3,
				baseOpacity: guiState.spriteOpacity,
				pulse: i * 0.55 + rowIndex * 0.8
			};
			scene.add(sprite);
			spriteGlows.push(sprite);
		}
	});

	for (let i = 0; i < 6; i += 1) {
		const dust = new THREE.Sprite(
			new THREE.SpriteMaterial({
				map: textures.glow,
				color: 0xc5c7ce,
				transparent: true,
				opacity: 0.06,
				depthWrite: false
			})
		);
		dust.position.set(-10 + i * 6, 11 + seededRandom() * 12, -8 + seededRandom() * 10);
		dust.scale.set(1.4 + seededRandom(), 1.4 + seededRandom(), 1);
		dust.userData = {
			baseY: dust.position.y,
			baseX: dust.position.x,
			speed: 0.4 + seededRandom() * 0.35,
			phase: seededRandom() * Math.PI * 2
		};
		scene.add(dust);
			animatedDust.push(dust);
		}
	}

// Théo BOREL : construction generale de la salle.
function addRoom() {
	createMesh(
		new THREE.PlaneGeometry(ROOM.width, ROOM.depth),
		materials.floor,
		{
			position: new THREE.Vector3(0, 0, 0),
			rotation: new THREE.Vector3(-Math.PI / 2, 0, 0)
		}
	);

	createMesh(
		new THREE.BoxGeometry(1.4, ROOM.height, ROOM.depth),
		materials.leftWall,
		{ position: new THREE.Vector3(-ROOM.width * 0.5, ROOM.height * 0.5, 0) }
	);

	createMesh(
		new THREE.BoxGeometry(1.4, ROOM.height, ROOM.depth),
		materials.rightWall,
		{ position: new THREE.Vector3(ROOM.width * 0.5, ROOM.height * 0.5, 0) }
	);

	createMesh(
		new THREE.BoxGeometry(ROOM.width, 1.2, ROOM.depth),
		materials.ceiling,
		{ position: new THREE.Vector3(0, ROOM.height - 0.6, 0), castShadow: false }
	);

	createMesh(
		new THREE.BoxGeometry(ROOM.width, 9, 1),
		materials.wainscot,
		{ position: new THREE.Vector3(0, 5.1, -ROOM.depth * 0.5 + 0.6) }
	);

	createMesh(
		new THREE.BoxGeometry(ROOM.width, 0.7, 0.8),
		materials.baseboard,
		{ position: new THREE.Vector3(0, 0.9, -ROOM.depth * 0.5 + 1) }
	);

	const windowWidth = 53;
	const windowHeight = 23;
	const windowZ = -ROOM.depth * 0.5 + 0.08;
	addMirrorWindow(windowWidth, windowHeight, windowZ);

	const frameParts = [
		{ w: windowWidth + 2.8, h: 1.15, x: 4.8, y: 30.25 },
		{ w: windowWidth + 2.8, h: 1.15, x: 4.8, y: 6.7 },
		{ w: 1.15, h: windowHeight + 2.4, x: -22.2, y: 18.5 },
		{ w: 1.15, h: windowHeight + 2.4, x: 31.8, y: 18.5 }
	];

	frameParts.forEach((part) => {
		const piece = new THREE.Mesh(new THREE.BoxGeometry(part.w, part.h, 0.75), materials.frame);
		piece.position.set(part.x, part.y, windowZ + 0.18);
		piece.castShadow = true;
		piece.receiveShadow = true;
		scene.add(piece);
	});

	createMesh(
		new THREE.BoxGeometry(2.4, windowHeight + 4.6, 1.1),
		materials.blackFrame,
		{ position: new THREE.Vector3(-26.7, 18.5, windowZ + 0.35) }
	);

	createMesh(
		new THREE.BoxGeometry(1.05, windowHeight + 4.6, 1.15),
		new THREE.MeshStandardMaterial({ color: 0xc15b24, roughness: 0.8 }),
		{ position: new THREE.Vector3(-25.1, 18.5, windowZ + 0.32) }
	);

	createMesh(
		new THREE.BoxGeometry(windowWidth + 6, 1.8, 6.6),
		materials.sill,
		{ position: new THREE.Vector3(2.9, 7.55, -20.2) }
	);

	addRadiator();
}

// Asya ELIK : radiateur place sur le cote gauche.
function addRadiator() {
	const radiator = new THREE.Group();
	scene.add(radiator);

	const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 6.8, 6.8), materials.radiator);
	body.position.set(-25.5, 3.5, 8.5);
	radiator.add(body);

	for (let i = 0; i < 4; i += 1) {
		const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 6.3, 7.2), materials.radiator);
		fin.position.set(-26.25 + i * 0.5, 3.5, 8.5);
		radiator.add(fin);
	}

	const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 7.6), materials.radiator);
	top.position.set(-24.6, 7.2, 8.5);
	radiator.add(top);

	radiator.traverse((child) => {
		if (!child.isMesh) {
			return;
		}
		child.castShadow = true;
			child.receiveShadow = true;
	});
}

// Théo BOREL : table ronde utilisee pour le premier et l'arriere-plan.
function addTable(position, scale = new THREE.Vector3(1, 1, 1)) {
	const group = new THREE.Group();
	scene.add(group);

	const top = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 8.3, 1.1, 64), materials.tableTop);
	top.scale.set(1.35, 1, 1);
	top.position.y = 7.5;
	group.add(top);

	const rim = new THREE.Mesh(new THREE.CylinderGeometry(8.25, 8.25, 1.9, 64), materials.tableEdge);
	rim.scale.set(1.37, 1, 1.02);
	rim.position.y = 6.8;
	group.add(rim);

	const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 5.9, 28), materials.tableEdge);
	pedestal.position.y = 3.55;
	group.add(pedestal);

	const base = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.7, 0.8, 28), materials.tableEdge);
	base.position.y = 0.45;
	group.add(base);

	group.position.copy(position);
	group.scale.copy(scale);
	group.traverse((child) => {
		if (child.isMesh) {
			child.castShadow = true;
			child.receiveShadow = true;
			}
	});
}

// Asya ELIK : chaise en volumes simples pour garder un code lisible.
function addChair(position, rotationY, scale = 1) {
	const group = new THREE.Group();
	scene.add(group);

	const seat = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 4.4), materials.chairWood);
	seat.position.y = 4.5;
	group.add(seat);

	const backTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 0.85), materials.chairWood);
	backTop.position.set(0, 8.4, -1.9);
	group.add(backTop);

	const backMid = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.35, 0.75), materials.chairWood);
	backMid.position.set(0, 7.1, -1.85);
	group.add(backMid);

	const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.8, 0.45), materials.chairWood);
	leftPost.position.set(-1.9, 6.25, -1.85);
	group.add(leftPost);

	const rightPost = leftPost.clone();
	rightPost.position.x = 1.9;
	group.add(rightPost);

	[
		[-1.6, 2.15, -1.45],
		[1.6, 2.15, -1.45],
		[-1.55, 2.15, 1.45],
		[1.55, 2.15, 1.45]
	].forEach(([x, y, z]) => {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.3, 0.42), materials.chairShadow);
		leg.position.set(x, y, z);
		group.add(leg);
	});

	group.position.copy(position);
	group.rotation.y = rotationY;
	group.scale.setScalar(scale);
	group.traverse((child) => {
		if (child.isMesh) {
			child.castShadow = true;
			child.receiveShadow = true;
			}
	});
}

// Théo BOREL : tasse et soucoupe du premier plan.
function addCupAndPlate() {
	const plate = createMesh(
		new THREE.CylinderGeometry(1.8, 1.8, 0.18, 32),
		materials.saucer,
		{ position: new THREE.Vector3(9.2, 8.2, 2.55) }
	);
	plate.rotation.x = Math.PI * 0.03;

	const cup = createMesh(
		new THREE.CylinderGeometry(0.78, 0.62, 1.2, 24, 1, true),
		materials.cup,
		{ position: new THREE.Vector3(9.2, 8.8, 2.5) }
	);
	cup.rotation.z = -0.12;

	const cupBase = createMesh(
		new THREE.CylinderGeometry(0.56, 0.56, 0.18, 20),
		materials.cup,
		{ position: new THREE.Vector3(9.2, 8.28, 2.5) }
	);
	cupBase.rotation.z = -0.12;

	const handle = createMesh(
		new THREE.TorusGeometry(0.28, 0.08, 10, 20, Math.PI * 1.4),
		materials.cup,
		{ position: new THREE.Vector3(9.78, 8.85, 2.54), rotation: new THREE.Vector3(0, Math.PI / 2, 0) }
	);
	handle.castShadow = false;
}

// Asya ELIK : bocal a fruits avec verre et fruits textures.
function addFruitBowl() {
	sceneRefs.fruitBowlGroup = new THREE.Group();
	sceneRefs.fruitBowlGroup.position.set(3.5, 8.7, -18.3);
	scene.add(sceneRefs.fruitBowlGroup);

	sceneRefs.fruitBowlGlass = new THREE.Mesh(
		new THREE.SphereGeometry(2.15, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.68),
		materials.fruitBowl
	);
	sceneRefs.fruitBowlGlass.rotation.x = Math.PI;
	sceneRefs.fruitBowlGlass.scale.set(1.12, 1, 0.96);
	sceneRefs.fruitBowlGroup.add(sceneRefs.fruitBowlGlass);

	sceneRefs.fruitBowlInner = new THREE.Mesh(
		new THREE.SphereGeometry(1.95, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.68),
		materials.fruitBowl.clone()
	);
	sceneRefs.fruitBowlInner.material.side = THREE.BackSide;
	sceneRefs.fruitBowlInner.material.opacity = 0.28;
	sceneRefs.fruitBowlInner.material.depthWrite = false;
	sceneRefs.fruitBowlInner.rotation.x = Math.PI;
	sceneRefs.fruitBowlInner.scale.set(1.08, 0.94, 0.92);
	sceneRefs.fruitBowlGroup.add(sceneRefs.fruitBowlInner);

	const rim = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.085, 14, 44), materials.fruitBowl);
	rim.position.y = -0.05;
	rim.rotation.x = Math.PI / 2;
	rim.scale.set(1.07, 1, 0.96);
	sceneRefs.fruitBowlGroup.add(rim);

	const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 1.65, 18), materials.fruitBowl);
	stem.position.y = -2.05;
	sceneRefs.fruitBowlGroup.add(stem);

	const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.58, 0.34, 24), materials.fruitBowl);
	base.position.y = -2.98;
	sceneRefs.fruitBowlGroup.add(base);

	const fruitSpecs = [
		{ material: materials.fruitRed, position: [-1.0, 1.0, 0.18], scale: [0.96, 0.92, 1.02], rotationY: 0.2 },
		{ material: materials.fruitYellow, position: [-0.28, 1.28, -0.38], scale: [0.9, 0.9, 0.92], rotationY: -0.3 },
		{ material: materials.fruitOrange, position: [0.36, 0.88, 0.38], scale: [0.98, 0.94, 0.98], rotationY: 0.45 },
		{ material: materials.fruitRed, position: [0.9, 1.02, -0.02], scale: [0.92, 1.0, 0.88], rotationY: -0.2 },
		{ material: materials.fruitYellow, position: [0.02, 1.62, 0.06], scale: [0.92, 0.88, 1.0], rotationY: 0.4 },
		{ material: materials.fruitOrange, position: [-0.55, 0.62, 0.88], scale: [0.94, 0.9, 1.02], rotationY: 0.1 },
		{ material: materials.fruitRed, position: [0.48, 1.56, 0.72], scale: [0.86, 0.84, 0.9], rotationY: -0.55 }
	];

	fruitSpecs.forEach((spec, index) => {
		const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 20), spec.material);
		fruit.position.set(spec.position[0], spec.position[1], spec.position[2]);
		fruit.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
		fruit.rotation.y = spec.rotationY;
		sceneRefs.fruitBowlGroup.add(fruit);

		if (index < 5) {
			const stemPiece = new THREE.Mesh(
				new THREE.CylinderGeometry(0.05, 0.06, 0.24, 10),
				materials.fruitStem
			);
			stemPiece.position.set(spec.position[0], spec.position[1] + 0.62, spec.position[2]);
			stemPiece.rotation.z = (index % 2 === 0 ? 1 : -1) * 0.25;
			sceneRefs.fruitBowlGroup.add(stemPiece);
		}

		if (index === 1 || index === 4) {
			const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), materials.fruitLeaf);
			leaf.position.set(spec.position[0] + 0.12, spec.position[1] + 0.58, spec.position[2] + 0.1);
			leaf.scale.set(1.7, 0.38, 0.9);
			leaf.rotation.set(0.3, spec.rotationY, 0.45);
			sceneRefs.fruitBowlGroup.add(leaf);
		}
	});

	sceneRefs.fruitBowlGroup.traverse((child) => {
		if (!child.isMesh) {
			return;
		}
		child.castShadow = true;
		child.receiveShadow = true;
	});
}

// Théo BOREL : la femme est decoupee en deux panneaux pour laisser passer les jambes sous la table.
function addWomanDecal() {
	textureLoader.load("../assets/woman.png", (upperTexture) => {
		upperTexture.colorSpace = THREE.SRGBColorSpace;

		const height = 12.9;
		const width = height * (upperTexture.image.width / upperTexture.image.height);
		womanDecal = new THREE.Mesh(
			new THREE.PlaneGeometry(width, height),
			new THREE.MeshBasicMaterial({
				map: upperTexture,
				transparent: true,
				opacity: 1,
				alphaTest: 0.04,
				depthWrite: false,
				side: THREE.DoubleSide
			})
		);

		womanDecal.position.set(9.55, 11.95, 2.76);
		womanDecal.renderOrder = 10;
		scene.add(womanDecal);
		orientWomanDecal();
	});

	textureLoader.load("../assets/woman-legs.png", (legsTexture) => {
		legsTexture.colorSpace = THREE.SRGBColorSpace;

		const height = 10.3;
		const width = height * (legsTexture.image.width / legsTexture.image.height);
		womanLegsDecal = new THREE.Mesh(
			new THREE.PlaneGeometry(width, height),
			new THREE.MeshBasicMaterial({
				map: legsTexture,
				transparent: true,
				opacity: 1,
				alphaTest: 0.05,
				depthWrite: false,
				side: THREE.DoubleSide
			})
		);

		womanLegsDecal.position.set(9.48, 5.0, 2.02);
		womanLegsDecal.renderOrder = 1;
		scene.add(womanLegsDecal);
		orientWomanDecal();
	});
}

// Asya ELIK : oriente les panneaux de la femme vers la camera.
function orientWomanDecal() {
	if (womanDecal) {
		womanDecal.lookAt(camera.position.x, womanDecal.position.y, camera.position.z);
	}
	if (womanLegsDecal) {
		womanLegsDecal.lookAt(camera.position.x, womanLegsDecal.position.y, camera.position.z);
	}
}

// Théo BOREL : fond sombre derriere la vitre pour fermer la composition.
function addFrame() {
	createMesh(
		new THREE.BoxGeometry(70, 40, 1.6),
		new THREE.MeshStandardMaterial({ color: 0x0e0b08, roughness: 0.9 }),
			{ position: new THREE.Vector3(0, 17, -24.8), receiveShadow: false }
	);
}

// Asya ELIK : assemble les objets principaux de la scene.
function addFurniture() {
	addTable(new THREE.Vector3(7.7, 0, 2.4), new THREE.Vector3(1.02, 1, 0.96));
	addTable(new THREE.Vector3(29.5, 0, 4.7), new THREE.Vector3(1.04, 1, 1.02));
	addChair(new THREE.Vector3(2.1, 0, 8.4), Math.PI - 0.04, 1.15);
	addChair(new THREE.Vector3(25.4, 0, 1.6), -1.3, 1.02);
	addChair(new THREE.Vector3(11.2, 0, -6.5), 0.08, 0.98);
	addCupAndPlate();
	addFruitBowl();
	addWomanDecal();
}

// Théo BOREL : legere tache lumineuse sur le sol.
function addAtmosphere() {
	const pool = createMesh(
		new THREE.CircleGeometry(18, 48),
		new THREE.MeshBasicMaterial({ color: 0xf8d69d, transparent: true, opacity: 0.08 }),
		{
			position: new THREE.Vector3(9.5, 0.03, 2.2),
			rotation: new THREE.Vector3(-Math.PI / 2, 0, 0),
			castShadow: false
		}
	);
	pool.scale.set(1.2, 0.8, 1);
}

// Asya ELIK : applique les reglages modifies dans la GUI.
function applyGuiState() {
	scene.fog = guiState.fogEnabled ? new THREE.Fog(0x080808, guiState.fogNear, guiState.fogFar) : null;
	scene.background = guiState.showSkybox ? skyboxTexture : new THREE.Color(0x090909);
	renderer.toneMappingExposure = 1.03 * guiState.lightBoost;

	if (sceneRefs.ambient) {
		sceneRefs.ambient.intensity = 0.55 * guiState.lightBoost;
	}
	if (sceneRefs.spot) {
		sceneRefs.spot.intensity = 18 * guiState.lightBoost;
	}
	if (sceneRefs.ceilingGlow) {
		sceneRefs.ceilingGlow.intensity = 1.6 * guiState.lightBoost;
	}
	if (sceneRefs.mirrorTint) {
		sceneRefs.mirrorTint.material.opacity = guiState.mirrorOpacity;
		sceneRefs.mirrorTint.material.needsUpdate = true;
	}
	if (sceneRefs.fruitBowlGlass) {
		sceneRefs.fruitBowlGlass.material.envMapIntensity = 1.2 * guiState.environmentIntensity;
	}
	if (sceneRefs.fruitBowlInner) {
		sceneRefs.fruitBowlInner.material.envMapIntensity = 1.2 * guiState.environmentIntensity;
	}

	spriteGlows.forEach((sprite) => {
		sprite.material.opacity = sprite.userData.baseOpacity * guiState.spriteOpacity;
	});
}

// Théo BOREL : panneau de reglages interactifs.
function addGui() {
	gui = new GUI({ title: "Reglages" });
	gui.add(guiState, "animate").name("Animation");
	gui.add(guiState, "fogEnabled").name("Brouillard").onChange(applyGuiState);
	gui.add(guiState, "fogNear", 40, 110, 1).name("Fog near").onChange(applyGuiState);
	gui.add(guiState, "fogFar", 80, 170, 1).name("Fog far").onChange(applyGuiState);
	gui.add(guiState, "mirrorOpacity", 0.05, 0.55, 0.01).name("Miroir").onChange(applyGuiState);
	gui.add(guiState, "spriteOpacity", 0.2, 1.4, 0.01).name("Sprites").onChange(applyGuiState);
	gui.add(guiState, "environmentIntensity", 0.2, 1.8, 0.01).name("Env map").onChange(applyGuiState);
	gui.add(guiState, "lightBoost", 0.6, 1.4, 0.01).name("Eclairage").onChange(applyGuiState);
	gui.add(guiState, "showSkybox").name("Skybox").onChange(applyGuiState);
	gui.close();
}

// Asya ELIK : injection du canvas dans la page HTML.
function addToDOM() {
	const container = document.getElementById("webgl");
	container.replaceChildren(renderer.domElement);
}

// Théo BOREL : redimensionnement du rendu en conservant le ratio du tableau.
function onResize() {
	const maxWidth = Math.max(360, window.innerWidth - 40);
	const maxHeight = Math.max(280, window.innerHeight - 280);
	const width = Math.min(BASE_WIDTH, maxWidth, Math.round(maxHeight * PAINTING_RATIO));
	const height = Math.round(width / PAINTING_RATIO);
	renderer.setSize(width, height);
	camera.aspect = width / height;
	camera.updateProjectionMatrix();
}

// Asya ELIK : boucle d'animation principale.
function animate() {
	requestAnimationFrame(animate);
	controls.update();
	orientWomanDecal();

	const elapsed = clock.getElapsedTime();
	if (guiState.animate) {
		const glowPulse = 1 + Math.sin(elapsed * 1.7) * 0.08;
		if (sceneRefs.ceilingGlow) {
			sceneRefs.ceilingGlow.intensity = (1.5 + Math.sin(elapsed * 1.25) * 0.18) * guiState.lightBoost;
		}

		spriteGlows.forEach((sprite) => {
			const pulse = 1 + Math.sin(elapsed * 2 + sprite.userData.pulse) * 0.12;
			sprite.scale.set(
				sprite.userData.baseScaleX * pulse,
				sprite.userData.baseScaleY * glowPulse,
				1
			);
			sprite.material.opacity = sprite.userData.baseOpacity * guiState.spriteOpacity * pulse;
		});

		animatedDust.forEach((sprite, index) => {
			sprite.position.y = sprite.userData.baseY + Math.sin(elapsed * sprite.userData.speed + sprite.userData.phase) * 0.3;
			sprite.position.x = sprite.userData.baseX + Math.cos(elapsed * (0.3 + index * 0.04) + sprite.userData.phase) * 0.15;
		});

		if (sceneRefs.fruitBowlGroup) {
			sceneRefs.fruitBowlGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.02;
		}
	}

	renderer.render(scene, camera);
}

// Théo BOREL : point d'entree du projet.
addLights();
addRoom();
addFurniture();
addFrame();
addAtmosphere();
addGui();
applyGuiState();
addToDOM();
onResize();
window.addEventListener("resize", onResize);
animate();

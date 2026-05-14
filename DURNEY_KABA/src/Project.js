"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global window, document*/

// Import de la bibliothèque principale Three.js.
import * as THREE from 'three';

// OrbitControls permet de tourner autour de la scène avec la souris.
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Variables globales principales : caméra, moteur de rendu et contrôles souris.
var camera, renderer;
var windowScale;

// La scène contient tous les objets 3D, les lumières et le fond.
window.scene = new THREE.Scene();
var cameraControls, effectController;

// Clock sert à calculer le temps écoulé entre deux images.
var clock = new THREE.Clock();

// Variables prévues par le squelette du projet pour afficher/masquer des aides.
var bCube = true;
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;

function fillScene() {

	// Lumières chaudes et latérales, proches de la photo de référence.
	window.scene.add( new THREE.HemisphereLight( 0xB8A48F, 0x120806, 0.28 ) );
	window.scene.add( new THREE.AmbientLight( 0x1E1411, 0.16 ) );

	var light = new THREE.DirectionalLight( 0xFFF0D8, 1.35 );
	light.position.set( -740, 520, 900 );
	window.scene.add( light );

	light = new THREE.DirectionalLight( 0x8FB3FF, 0.28 );
	light.position.set( 420, -180, 700 );
	window.scene.add( light );

	light = new THREE.PointLight( 0xFFB56A, 0.62, 760 );
	light.position.set( -280, -100, 280 );
	window.scene.add( light );

	light = new THREE.PointLight( 0x9FC8FF, 0.16, 520 );
	light.position.set( 250, -42, 180 );
	window.scene.add( light );

	// Fond studio généré : on évite de plaquer la photo entière, sinon les objets
	// apparaissent en double et le rendu devient un collage.
	window.scene.background = createPhotographicBackdropTexture();
	window.scene.environment = createStudioEnvironmentTexture();

    // Eléments visibles pour rapprocher la scène de l'image de référence.
	createBackdropGlow();
	createTable();
	createTableReflections();
	createContactShadows();
	createAtmosphericDust();
	createDandelionGlow();
    createBottle();
	createVase();
	createDandelion();
	createBranch();
	createLeaves();
	createFallenLeaves();
}

function createLeaves() {
	var texture = createLeafTexture();

    // Positions inspirées de l'image de référence : feuilles groupées en haut de tige.
    var leaves = [
        { x: -24, y:  42, z: 8, scaleX: 0.36, scaleY: 0.58, rotation:  1.02, color: 0xC94B22 },
        { x:  16, y: 106, z: 9, scaleX: 0.30, scaleY: 0.62, rotation:  0.08, color: 0xD98629 },
        { x:  70, y: 106, z: 9, scaleX: 0.31, scaleY: 0.58, rotation: -0.42, color: 0xC9351F },
        { x: 126, y:  42, z: 8, scaleX: 0.36, scaleY: 0.54, rotation: -1.12, color: 0xBC2B1F },
        { x:  18, y:  -4, z: 10, scaleX: 0.39, scaleY: 0.50, rotation:  1.26, color: 0xD15E24 },
        { x:  78, y: -24, z: 10, scaleX: 0.35, scaleY: 0.54, rotation: -0.80, color: 0xB93622 }
    ];

    for (var i = 0; i < leaves.length; i++) {
		addLeafSprite( leaves[i], texture, 168 );
    }
}

function createFallenLeaves() {
	var texture = createLeafTexture();

	var leaves = [
		{ x: -112, y: -302, z: 22, scaleX: 0.32, scaleY: 0.23, rotation:  1.40, color: 0xFF8B72 },
		{ x:  -48, y: -326, z: 24, scaleX: 0.44, scaleY: 0.23, rotation:  1.30, color: 0xFF9F68 },
		{ x:    8, y: -318, z: 26, scaleX: 0.41, scaleY: 0.22, rotation: -1.14, color: 0xF06B4F },
		{ x:   72, y: -306, z: 23, scaleX: 0.35, scaleY: 0.22, rotation: -1.44, color: 0xFF9B62 },
		{ x:  112, y: -294, z: 24, scaleX: 0.38, scaleY: 0.21, rotation: -1.64, color: 0xFF7B65 }
	];

	for (var i = 0; i < leaves.length; i++) {
		addLeafSprite( leaves[i], texture, 168 );
	}
}

function createLeafTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 256;
	canvas.height = 256;

	var context = canvas.getContext( '2d' );
	context.translate( 128, 128 );

	var leafGradient = context.createLinearGradient( -42, -104, 56, 94 );
	leafGradient.addColorStop( 0, 'rgba(255,220,94,0.98)' );
	leafGradient.addColorStop( 0.38, 'rgba(255,112,34,0.98)' );
	leafGradient.addColorStop( 0.72, 'rgba(160,28,18,0.98)' );
	leafGradient.addColorStop( 1, 'rgba(80,12,8,0.9)' );

	context.beginPath();
	context.moveTo( 0, -112 );
	context.bezierCurveTo( 58, -72, 70, 22, 8, 112 );
	context.bezierCurveTo( -66, 34, -60, -64, 0, -112 );
	context.closePath();
	context.fillStyle = leafGradient;
	context.fill();

	context.globalCompositeOperation = 'multiply';
	var edgeGradient = context.createRadialGradient( 0, -6, 20, 0, 0, 118 );
	edgeGradient.addColorStop( 0, 'rgba(255,255,255,0)' );
	edgeGradient.addColorStop( 0.72, 'rgba(90,18,10,0.12)' );
	edgeGradient.addColorStop( 1, 'rgba(40,0,0,0.42)' );
	context.fillStyle = edgeGradient;
	context.fill();
	context.globalCompositeOperation = 'source-over';

	context.strokeStyle = 'rgba(70,22,10,0.46)';
	context.lineWidth = 2.4;
	context.beginPath();
	context.moveTo( 0, -96 );
	context.quadraticCurveTo( 8, -12, 4, 96 );
	context.stroke();

	context.lineWidth = 1.15;
	for (var i = 0; i < 20; i++) {
		var t = i / 19;
		var y = -78 + t * 154;
		var side = i % 2 === 0 ? -1 : 1;
		var width = Math.sin( t * Math.PI ) * 48;
		var x = 2 + Math.sin( t * 2.4 ) * 3;
		context.beginPath();
		context.moveTo( x, y );
		context.quadraticCurveTo(
			x + side * width * 0.32,
			y + 10,
			x + side * width,
			y + 18
		);
		context.stroke();
	}

	for (var speck = 0; speck < 160; speck++) {
		var xNoise = seededNoise( speck + 1400 );
		var yNoise = seededNoise( speck + 1500 );
		var yPos = -82 + yNoise * 164;
		var xLimit = Math.sin( ( yNoise ) * Math.PI ) * 42;
		var xPos = ( xNoise * 2 - 1 ) * xLimit;
		var alpha = 0.05 + seededNoise( speck + 1600 ) * 0.1;
		context.fillStyle = 'rgba(255,220,110,' + alpha + ')';
		context.fillRect( xPos, yPos, 1.2, 1.2 );
	}

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function addLeafSprite(leaf, texture, baseSize) {
	var shadowMaterial = new THREE.SpriteMaterial( {
		map: texture,
		color: 0x120806,
		transparent: true,
		opacity: 0.16,
		alphaTest: 0.04,
		depthWrite: false
	} );

	shadowMaterial.rotation = leaf.rotation;

	var shadow = new THREE.Sprite( shadowMaterial );
	shadow.position.set( leaf.x + 5, leaf.y - 7, leaf.z - 5 );
	shadow.scale.set( baseSize * leaf.scaleX * 1.05, baseSize * leaf.scaleY * 1.05, 1 );
	window.scene.add( shadow );

	var material = new THREE.SpriteMaterial( {
		map: texture,
		color: leaf.color,
		transparent: true,
		opacity: 0.88,
		alphaTest: 0.04,
		depthWrite: false
	} );

	material.rotation = leaf.rotation;

	var sprite = new THREE.Sprite( material );
	sprite.position.set( leaf.x, leaf.y, leaf.z );
	sprite.scale.set( baseSize * leaf.scaleX, baseSize * leaf.scaleY, 1 );

	window.scene.add( sprite );
}

function addTexturedSprite(texture, x, y, z, width, height, opacity, rotation) {
	var material = new THREE.SpriteMaterial( {
		map: texture,
		color: 0xFFFFFF,
		transparent: true,
		opacity: opacity,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );

	material.rotation = rotation;

	var sprite = new THREE.Sprite( material );
	sprite.position.set( x, y, z );
	sprite.scale.set( width, height, 1 );
	window.scene.add( sprite );
}

function createTable() {
	var tableMaterial = new THREE.SpriteMaterial( {
		map: createTableTexture(),
		transparent: true,
		depthWrite: false
	} );
	var table = new THREE.Sprite( tableMaterial );
	table.position.set( 0, -330, -88 );
	table.scale.set( 820, 218, 1 );
	window.scene.add( table );
}

function createBackdropGlow() {
	var material = new THREE.SpriteMaterial( {
		map: createSoftCircleTexture(),
		color: 0xD8B08A,
		transparent: true,
		opacity: 0.16,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );

	var glow = new THREE.Sprite( material );
	glow.position.set( -48, -8, -130 );
	glow.scale.set( 520, 520, 1 );
	window.scene.add( glow );
}

function createPhotographicBackdropTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 704;
	canvas.height = 1000;

	var context = canvas.getContext( '2d' );
	var wall = context.createLinearGradient( 0, 0, canvas.width, canvas.height );
	wall.addColorStop( 0, '#4f5652' );
	wall.addColorStop( 0.28, '#362f2b' );
	wall.addColorStop( 0.58, '#17100f' );
	wall.addColorStop( 1, '#050302' );
	context.fillStyle = wall;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	var leftBloom = context.createRadialGradient( 154, 264, 12, 154, 264, 360 );
	leftBloom.addColorStop( 0, 'rgba(205,215,200,0.62)' );
	leftBloom.addColorStop( 0.38, 'rgba(130,128,112,0.22)' );
	leftBloom.addColorStop( 1, 'rgba(0,0,0,0)' );
	context.fillStyle = leftBloom;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	var warmFalloff = context.createRadialGradient( 472, 380, 10, 472, 380, 390 );
	warmFalloff.addColorStop( 0, 'rgba(128,66,48,0.36)' );
	warmFalloff.addColorStop( 0.5, 'rgba(70,32,26,0.18)' );
	warmFalloff.addColorStop( 1, 'rgba(0,0,0,0)' );
	context.fillStyle = warmFalloff;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	var vignette = context.createRadialGradient( 338, 390, 90, 338, 430, 620 );
	vignette.addColorStop( 0, 'rgba(0,0,0,0)' );
	vignette.addColorStop( 0.64, 'rgba(0,0,0,0.08)' );
	vignette.addColorStop( 1, 'rgba(0,0,0,0.62)' );
	context.fillStyle = vignette;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	context.globalCompositeOperation = 'screen';
	for (var smear = 0; smear < 38; smear++) {
		var x = seededNoise( smear + 1020 ) * canvas.width;
		var y = 70 + seededNoise( smear + 1030 ) * 560;
		var radius = 36 + seededNoise( smear + 1040 ) * 110;
		var opacity = 0.012 + seededNoise( smear + 1050 ) * 0.035;
		var haze = context.createRadialGradient( x, y, 0, x, y, radius );
		haze.addColorStop( 0, 'rgba(235,220,198,' + opacity + ')' );
		haze.addColorStop( 1, 'rgba(235,220,198,0)' );
		context.fillStyle = haze;
		context.fillRect( x - radius, y - radius, radius * 2, radius * 2 );
	}
	context.globalCompositeOperation = 'source-over';

	for (var grain = 0; grain < 9000; grain++) {
		var value = 18 + Math.floor( seededNoise( grain + 1100 ) * 45 );
		context.fillStyle = 'rgba(' + value + ',' + value + ',' + value + ',0.035)';
		context.fillRect(
			Math.floor( seededNoise( grain + 1200 ) * canvas.width ),
			Math.floor( seededNoise( grain + 1300 ) * canvas.height ),
			1,
			1
		);
	}

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createStudioEnvironmentTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 1024;
	canvas.height = 512;

	var context = canvas.getContext( '2d' );
	var vertical = context.createLinearGradient( 0, 0, 0, canvas.height );
	vertical.addColorStop( 0, '#2c241f' );
	vertical.addColorStop( 0.28, '#7d5d45' );
	vertical.addColorStop( 0.52, '#241513' );
	vertical.addColorStop( 1, '#060403' );
	context.fillStyle = vertical;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	var warmWindow = context.createRadialGradient( 210, 190, 12, 210, 190, 260 );
	warmWindow.addColorStop( 0, 'rgba(255,223,178,0.95)' );
	warmWindow.addColorStop( 0.32, 'rgba(224,141,84,0.42)' );
	warmWindow.addColorStop( 1, 'rgba(0,0,0,0)' );
	context.fillStyle = warmWindow;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	var coolWindow = context.createRadialGradient( 845, 235, 8, 845, 235, 210 );
	coolWindow.addColorStop( 0, 'rgba(190,218,255,0.42)' );
	coolWindow.addColorStop( 0.35, 'rgba(86,121,172,0.18)' );
	coolWindow.addColorStop( 1, 'rgba(0,0,0,0)' );
	context.fillStyle = coolWindow;
	context.fillRect( 0, 0, canvas.width, canvas.height );

	context.globalAlpha = 0.28;
	for (var i = 0; i < 7; i++) {
		var x = 160 + i * 118;
		var strip = context.createLinearGradient( x - 18, 0, x + 22, 0 );
		strip.addColorStop( 0, 'rgba(255,255,255,0)' );
		strip.addColorStop( 0.5, 'rgba(255,235,208,0.35)' );
		strip.addColorStop( 1, 'rgba(255,255,255,0)' );
		context.fillStyle = strip;
		context.fillRect( x - 30, 58, 60, 310 );
	}
	context.globalAlpha = 1;

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.mapping = THREE.EquirectangularReflectionMapping;
	texture.needsUpdate = true;
	return texture;
}

function seededNoise(index) {
	var x = Math.sin( index * 127.1 + 17.31 ) * 43758.5453123;
	return x - Math.floor( x );
}

function createTableTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 512;
	canvas.height = 160;

	var context = canvas.getContext( '2d' );

	var tableGradient = context.createLinearGradient( 0, 0, 0, 160 );
	tableGradient.addColorStop( 0, 'rgba(74,45,30,0.95)' );
	tableGradient.addColorStop( 0.08, 'rgba(31,19,15,0.96)' );
	tableGradient.addColorStop( 0.55, 'rgba(18,11,9,0.98)' );
	tableGradient.addColorStop( 1, 'rgba(8,5,4,0.98)' );
	context.fillStyle = tableGradient;
	context.fillRect( 0, 0, 512, 160 );

	var rimGradient = context.createLinearGradient( 0, 0, 512, 0 );
	rimGradient.addColorStop( 0, 'rgba(65,38,27,0.1)' );
	rimGradient.addColorStop( 0.22, 'rgba(125,83,58,0.52)' );
	rimGradient.addColorStop( 0.5, 'rgba(171,112,75,0.42)' );
	rimGradient.addColorStop( 0.78, 'rgba(92,56,38,0.36)' );
	rimGradient.addColorStop( 1, 'rgba(34,20,14,0.08)' );
	context.fillStyle = rimGradient;
	context.fillRect( 0, 0, 512, 4 );

	context.globalAlpha = 0.06;
	for (var i = 0; i < 18; i++) {
		var y = 22 + i * 7;
		var shade = i % 4 === 0 ? 175 : 70;
		context.fillStyle = 'rgb(' + shade + ',' + Math.floor(shade * 0.7) + ',' + Math.floor(shade * 0.48) + ')';
		context.fillRect( 0, y, 512, 1 );
	}
	context.globalAlpha = 1;

	var vignette = context.createRadialGradient( 256, 12, 0, 256, 100, 330 );
	vignette.addColorStop( 0, 'rgba(255,180,110,0.08)' );
	vignette.addColorStop( 0.5, 'rgba(0,0,0,0)' );
	vignette.addColorStop( 1, 'rgba(0,0,0,0.3)' );
	context.fillStyle = vignette;
	context.fillRect( 0, 0, 512, 160 );

	context.globalCompositeOperation = 'screen';
	for (var scratch = 0; scratch < 44; scratch++) {
		var scratchY = 12 + seededNoise( scratch + 90 ) * 128;
		var scratchX = seededNoise( scratch + 130 ) * 512;
		var scratchLength = 42 + seededNoise( scratch + 170 ) * 190;
		context.globalAlpha = 0.025 + seededNoise( scratch + 210 ) * 0.05;
		context.strokeStyle = 'rgb(255,205,154)';
		context.lineWidth = 0.5 + seededNoise( scratch + 250 ) * 1.2;
		context.beginPath();
		context.moveTo( scratchX, scratchY );
		context.bezierCurveTo(
			scratchX + scratchLength * 0.28,
			scratchY - 1.5 + seededNoise( scratch + 290 ) * 3,
			scratchX + scratchLength * 0.72,
			scratchY - 1.5 + seededNoise( scratch + 330 ) * 3,
			scratchX + scratchLength,
			scratchY + seededNoise( scratch + 370 ) * 2
		);
		context.stroke();
	}
	context.globalAlpha = 1;
	context.globalCompositeOperation = 'source-over';

	for (var dust = 0; dust < 900; dust++) {
		var value = 38 + Math.floor( seededNoise( dust + 450 ) * 72 );
		context.fillStyle = 'rgba(' + value + ',' + Math.floor( value * 0.72 ) + ',' + Math.floor( value * 0.5 ) + ',0.035)';
		context.fillRect(
			Math.floor( seededNoise( dust + 520 ) * 512 ),
			Math.floor( seededNoise( dust + 610 ) * 160 ),
			1,
			1
		);
	}

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createSoftCircleTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 128;
	canvas.height = 128;

	var context = canvas.getContext( '2d' );
	var gradient = context.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	gradient.addColorStop( 0, 'rgba(255,255,255,1)' );
	gradient.addColorStop( 0.55, 'rgba(255,255,255,0.32)' );
	gradient.addColorStop( 1, 'rgba(255,255,255,0)' );

	context.fillStyle = gradient;
	context.fillRect( 0, 0, 128, 128 );

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createVerticalHighlightTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 64;
	canvas.height = 256;

	var context = canvas.getContext( '2d' );
	var horizontal = context.createLinearGradient( 0, 0, 64, 0 );
	horizontal.addColorStop( 0, 'rgba(255,255,255,0)' );
	horizontal.addColorStop( 0.48, 'rgba(255,255,255,0.95)' );
	horizontal.addColorStop( 1, 'rgba(255,255,255,0)' );

	context.fillStyle = horizontal;
	context.fillRect( 0, 0, 64, 256 );

	context.globalCompositeOperation = 'destination-in';
	var vertical = context.createLinearGradient( 0, 0, 0, 256 );
	vertical.addColorStop( 0, 'rgba(255,255,255,0)' );
	vertical.addColorStop( 0.18, 'rgba(255,255,255,0.78)' );
	vertical.addColorStop( 0.72, 'rgba(255,255,255,0.9)' );
	vertical.addColorStop( 1, 'rgba(255,255,255,0)' );
	context.fillStyle = vertical;
	context.fillRect( 0, 0, 64, 256 );

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createWaterTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 160;
	canvas.height = 64;

	var context = canvas.getContext( '2d' );
	var gradient = context.createRadialGradient( 80, 32, 4, 80, 32, 74 );
	gradient.addColorStop( 0, 'rgba(230,255,255,0.38)' );
	gradient.addColorStop( 0.45, 'rgba(125,190,205,0.24)' );
	gradient.addColorStop( 1, 'rgba(40,75,88,0)' );

	context.fillStyle = gradient;
	context.beginPath();
	context.ellipse( 80, 32, 70, 22, 0, 0, Math.PI * 2 );
	context.fill();

	context.strokeStyle = 'rgba(235,255,255,0.34)';
	context.lineWidth = 2;
	context.beginPath();
	context.ellipse( 80, 31, 62, 18, 0, 0, Math.PI * 2 );
	context.stroke();

	var shine = context.createLinearGradient( 20, 0, 140, 0 );
	shine.addColorStop( 0, 'rgba(255,255,255,0)' );
	shine.addColorStop( 0.46, 'rgba(255,255,255,0.25)' );
	shine.addColorStop( 0.58, 'rgba(255,255,255,0.08)' );
	shine.addColorStop( 1, 'rgba(255,255,255,0)' );
	context.fillStyle = shine;
	context.beginPath();
	context.ellipse( 76, 27, 48, 8, -0.06, 0, Math.PI * 2 );
	context.fill();

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createSeedTuftTexture() {
	var canvas = document.createElement( 'canvas' );
	canvas.width = 96;
	canvas.height = 96;

	var context = canvas.getContext( '2d' );
	var gradient = context.createRadialGradient( 48, 48, 0, 48, 48, 36 );
	gradient.addColorStop( 0, 'rgba(255,255,245,0.72)' );
	gradient.addColorStop( 0.22, 'rgba(255,248,222,0.34)' );
	gradient.addColorStop( 1, 'rgba(255,255,255,0)' );
	context.fillStyle = gradient;
	context.fillRect( 0, 0, 96, 96 );

	context.strokeStyle = 'rgba(255,250,230,0.46)';
	context.lineWidth = 0.85;
	for (var i = 0; i < 26; i++) {
		var angle = i * 0.77 + seededNoise( i + 920 ) * 0.3;
		var inner = 3 + seededNoise( i + 930 ) * 6;
		var outer = 18 + seededNoise( i + 940 ) * 25;
		context.beginPath();
		context.moveTo( 48 + Math.cos( angle ) * inner, 48 + Math.sin( angle ) * inner );
		context.lineTo( 48 + Math.cos( angle ) * outer, 48 + Math.sin( angle ) * outer );
		context.stroke();
	}

	var texture = new THREE.CanvasTexture( canvas );
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}

function createContactShadows() {
	var shadowMaterial = new THREE.MeshBasicMaterial( {
		map: createSoftCircleTexture(),
		color: 0x000000,
		transparent: true,
		opacity: 0.36,
		depthWrite: false
	} );

	function addShadow(x, y, scaleX, scaleY, opacity) {
		var shadow = new THREE.Sprite( new THREE.SpriteMaterial( {
			map: shadowMaterial.map,
			color: 0x000000,
			transparent: true,
			opacity: opacity,
			depthWrite: false
		} ) );
		shadow.material.opacity = opacity;
		shadow.position.set( x, y, -72 );
		shadow.scale.set( scaleX, scaleY, 1 );
		window.scene.add( shadow );
	}

	addShadow( 48, -307, 140, 36, 0.42 );
	addShadow( -52, -300, 104, 28, 0.34 );
	addShadow( -98, -206, 108, 22, 0.18 );
	addShadow( -70, -322, 84, 20, 0.22 );
	addShadow( 92, -306, 90, 20, 0.2 );
}

function createTableReflections() {
	var texture = createSoftCircleTexture();

	function addReflection(x, y, z, scaleX, scaleY, color, opacity) {
		var reflection = new THREE.Sprite( new THREE.SpriteMaterial( {
			map: texture,
			color: color,
			transparent: true,
			opacity: opacity,
			blending: THREE.AdditiveBlending,
			depthWrite: false
		} ) );
		reflection.position.set( x, y, z );
		reflection.scale.set( scaleX, scaleY, 1 );
		window.scene.add( reflection );
	}

	addReflection(  36, -305, -58, 132, 22, 0xFFC48E, 0.075 );
	addReflection( -50, -300, -56, 126, 24, 0xE7F7FF, 0.06 );
	addReflection(  82, -300, -58, 100, 18, 0xFF8D5F, 0.04 );
	addReflection( -112, -296, -59, 76, 14, 0xFFD0A0, 0.035 );
}

function createAtmosphericDust() {
	var texture = createSoftCircleTexture();

	for (var i = 0; i < 54; i++) {
		var dustMaterial = new THREE.SpriteMaterial( {
			map: texture,
			color: i % 3 === 0 ? 0xFFE0B5 : 0xFFF6DC,
			transparent: true,
			opacity: 0.014 + seededNoise( i + 700 ) * 0.04,
			blending: THREE.AdditiveBlending,
			depthWrite: false
		} );

		var dust = new THREE.Sprite( dustMaterial );
		var sideBias = seededNoise( i + 710 ) < 0.64 ? -1 : 1;
		dust.position.set(
			sideBias * ( 105 + seededNoise( i + 720 ) * 235 ),
			-248 + seededNoise( i + 730 ) * 410,
			-42 + seededNoise( i + 740 ) * 112
		);
		var size = 2.6 + seededNoise( i + 750 ) * 9.5;
		dust.scale.set( size, size, 1 );
		window.scene.add( dust );
	}
}

function createDandelionGlow() {
	var material = new THREE.SpriteMaterial( {
		map: createSoftCircleTexture(),
		color: 0xFFF2BF,
		transparent: true,
		opacity: 0.12,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );

	var glow = new THREE.Sprite( material );
	glow.position.set( -108, -104, -46 );
	glow.scale.set( 138, 138, 1 );
	window.scene.add( glow );
}

function createBranch() {
    var material = new THREE.MeshStandardMaterial( {
		color: 0x5A2C12,
		roughness: 0.86,
		metalness: 0,
		envMapIntensity: 0.18,
		emissive: 0x160804,
		emissiveIntensity: 0.12
	} );

	function addStemCurve(points, radius) {
		var curve = new THREE.CatmullRomCurve3( points );
		var geometry = new THREE.TubeGeometry( curve, 28, radius, 8, false );
		var stem = new THREE.Mesh( geometry, material );
		stem.castShadow = true;
		window.scene.add( stem );
	}

	addStemCurve( [
		new THREE.Vector3( 24, -178, -9 ),
		new THREE.Vector3( 35, -70, -10 ),
		new THREE.Vector3( 42,  34, -11 ),
		new THREE.Vector3( 50, 138, -12 )
	], 1.9 );

	addStemCurve( [
		new THREE.Vector3( 41, 58, -10 ),
		new THREE.Vector3( 14, 66, -10 ),
		new THREE.Vector3( -30, 56, -9 )
	], 0.78 );

	addStemCurve( [
		new THREE.Vector3( 48, 52, -10 ),
		new THREE.Vector3( 82, 56, -10 ),
		new THREE.Vector3( 126, 40, -9 )
	], 0.78 );

	addStemCurve( [
		new THREE.Vector3( 36, -28, -10 ),
		new THREE.Vector3( 20, -18, -9 ),
		new THREE.Vector3( 14, 0, -9 )
	], 0.68 );

	addStemCurve( [
		new THREE.Vector3( 44, -20, -10 ),
		new THREE.Vector3( 64, -20, -9 ),
		new THREE.Vector3( 80, -26, -9 )
	], 0.68 );
}

function createBottle(){

    var points = [];

    // Profil 2D de la bouteille (X = rayon, Y = hauteur).
    // LatheGeometry fera tourner ce profil autour de l'axe Y.

    points.push(new THREE.Vector2(23,   0)); // pied large, posé sur la table
    points.push(new THREE.Vector2(34,   5));
    points.push(new THREE.Vector2(37,  14));
    points.push(new THREE.Vector2(34,  26));
    points.push(new THREE.Vector2(37,  56));
    points.push(new THREE.Vector2(39,  92)); // ventre légèrement bombé
    points.push(new THREE.Vector2(35, 130));
    points.push(new THREE.Vector2(28, 160)); // corps fuselé
    points.push(new THREE.Vector2(18, 179)); // épaule
    points.push(new THREE.Vector2(10, 196)); // col étroit
    points.push(new THREE.Vector2( 9, 226));
    points.push(new THREE.Vector2(14, 236)); // rebord du goulot
    points.push(new THREE.Vector2(11, 246));

    var geometry = new THREE.LatheGeometry(points, 64);
	geometry.computeVertexNormals();

    var material = new THREE.MeshPhongMaterial({
        color: 0x030202,
		specular: 0x4D382D,
		shininess: 64
    });

    var bottle = new THREE.Mesh(geometry, material);

    // La bouteille est placée derrière la branche, comme dans la photo.
    bottle.position.set(42, -230, -28);
	bottle.castShadow = true;
	bottle.receiveShadow = true;

    window.scene.add(bottle);

	var openingMaterial = new THREE.MeshBasicMaterial( {
		color: 0x010101,
		transparent: true,
		opacity: 0.86,
		depthWrite: false
	} );
	var opening = new THREE.Mesh( new THREE.SphereGeometry( 1, 32, 12 ), openingMaterial );
	opening.position.set( 42, 8, 5 );
	opening.scale.set( 12.5, 3, 1 );
	window.scene.add( opening );

	var highlightTexture = createVerticalHighlightTexture();
	addTexturedSprite( highlightTexture, 49, -112, 18, 13, 176, 0.16, -0.04 );
	addTexturedSprite( highlightTexture, 77, -126, 10, 5, 184, 0.09, -0.05 );
	addTexturedSprite( highlightTexture, 18, -126, 12, 5, 148, 0.065, 0.08 );

	var baseGlow = new THREE.Sprite( new THREE.SpriteMaterial( {
		map: createSoftCircleTexture(),
		color: 0xFFC084,
		transparent: true,
		opacity: 0.045,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} ) );
	baseGlow.position.set( 46, -222, 8 );
	baseGlow.scale.set( 104, 30, 1 );
	window.scene.add( baseGlow );
}

function createDandelion() {
    // Pissenlit simplifié : une tige fine et une boule d'aigrettes blanches.
    var stemMaterial = new THREE.MeshStandardMaterial( {
		color: 0x4E3A1B,
		roughness: 0.82,
		envMapIntensity: 0.18
	} );
    var seedMaterial = new THREE.MeshBasicMaterial( { color: 0xFFFBEA, transparent: true, opacity: 0.42 } );
    var softSeedMaterial = new THREE.MeshBasicMaterial( { color: 0xFFF6D6, transparent: true, opacity: 0.18, depthWrite: false } );
    var centerMaterial = new THREE.MeshStandardMaterial( {
		color: 0xD6BD74,
		roughness: 0.74,
		envMapIntensity: 0.2
	} );
	var tuftMaterial = new THREE.SpriteMaterial( {
		map: createSeedTuftTexture(),
		color: 0xFFF8DE,
		transparent: true,
		opacity: 0.24,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );
	var filamentPositions = [];

    function addCylinderBetween(start, end, radius, material) {
        var direction = new THREE.Vector3().subVectors(end, start);
        var geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), 8);
        var cylinder = new THREE.Mesh(geometry, material);

        cylinder.position.copy(start).add(end).multiplyScalar(0.5);
        cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());

        window.scene.add(cylinder);
    }

    var center = new THREE.Vector3(-108, -104, 58);
    var base = new THREE.Vector3(-50, -192, 88);

    addCylinderBetween(base, center, 1.4, stemMaterial);

    var centerGeometry = new THREE.SphereGeometry(8, 16, 12);
    var centerMesh = new THREE.Mesh(centerGeometry, centerMaterial);
    centerMesh.position.copy(center);
    window.scene.add(centerMesh);

    // Répartition dense sur une sphère, moins régulière qu'une grille latitude/longitude.
    var seedGeometry = new THREE.SphereGeometry(1.18, 8, 6);
    var softSeedGeometry = new THREE.SphereGeometry(1.05, 8, 6);
    var goldenAngle = Math.PI * (3 - Math.sqrt(5));
    var seedCount = 270;

    for (var i = 0; i < seedCount; i++) {
        var y = 1 - (i / (seedCount - 1)) * 2;
        var horizontalRadius = Math.sqrt(1 - y * y);
        var angle = i * goldenAngle;
        var direction = new THREE.Vector3(
            Math.cos(angle) * horizontalRadius,
            y,
            Math.sin(angle) * horizontalRadius
        ).normalize();

        // Longueurs volontairement irrégulières pour éviter un cercle trop parfait.
        var length = 34 + seededNoise( i + 40 ) * 22 + (i % 7) * 1.2;

        // Plusieurs petits points dans l'épaisseur créent l'effet cotonneux du pissenlit.
        if (i % 2 === 0) {
            var innerSeed = new THREE.Mesh(softSeedGeometry, softSeedMaterial);
            innerSeed.position.copy(center).add(direction.clone().multiplyScalar(16 + (i % 5) * 3));
            window.scene.add(innerSeed);
        }

        if (i % 3 === 0) {
            var middleSeed = new THREE.Mesh(softSeedGeometry, softSeedMaterial);
            middleSeed.position.copy(center).add(direction.clone().multiplyScalar(27 + (i % 4) * 4));
            window.scene.add(middleSeed);
        }

        var start = center.clone().add(direction.clone().multiplyScalar(6));
        var end = center.clone().add(direction.clone().multiplyScalar(length));

		filamentPositions.push( start.x, start.y, start.z, end.x, end.y, end.z );

        if (i % 2 === 0) {
			addCylinderBetween(start, end, 0.13, seedMaterial);
		}

        var seed = new THREE.Mesh(seedGeometry, seedMaterial);
        seed.position.copy(end);
        window.scene.add(seed);

		if (i % 2 === 0 || i % 5 === 0) {
			var tuft = new THREE.Sprite( tuftMaterial );
			tuft.position.copy( end );
			var tuftScale = 5.5 + seededNoise( i + 80 ) * 6.5;
			tuft.scale.set( tuftScale, tuftScale, 1 );
			window.scene.add( tuft );
		}

        // Points internes : ils remplissent la boule et donnent un aspect plus cotonneux.
        if (i % 2 === 0) {
            var softSeed = new THREE.Mesh(softSeedGeometry, softSeedMaterial);
            softSeed.position.copy(center).add(direction.clone().multiplyScalar(length * 0.62));
            window.scene.add(softSeed);
        }

        // Petits brins secondaires au bout pour éviter l'effet "rayons trop propres".
        if (i % 2 === 0) {
            var tangent = new THREE.Vector3(-direction.y, direction.x, 0);
            if (tangent.length() < 0.1) {
                tangent.set(1, 0, 0);
            }
            tangent.normalize();

            var sideStart = end.clone().add(direction.clone().multiplyScalar(-5));
            var sideEndA = end.clone().add(tangent.clone().multiplyScalar(5.5));
            var sideEndB = end.clone().add(tangent.clone().multiplyScalar(-5.5));

			filamentPositions.push( sideStart.x, sideStart.y, sideStart.z, sideEndA.x, sideEndA.y, sideEndA.z );
			filamentPositions.push( sideStart.x, sideStart.y, sideStart.z, sideEndB.x, sideEndB.y, sideEndB.z );

            addCylinderBetween(sideStart, sideEndA, 0.09, seedMaterial);
            addCylinderBetween(sideStart, sideEndB, 0.09, seedMaterial);
        }

        // Une deuxième orientation de petits brins sur une partie des graines épaissit le contour.
        if (i % 5 === 0) {
            var secondTangent = new THREE.Vector3(
                direction.z,
                0,
                -direction.x
            );
            if (secondTangent.length() < 0.1) {
                secondTangent.set(0, 0, 1);
            }
            secondTangent.normalize();

            var secondStart = end.clone().add(direction.clone().multiplyScalar(-4));
            var secondEndA = end.clone().add(secondTangent.clone().multiplyScalar(4.5));
            var secondEndB = end.clone().add(secondTangent.clone().multiplyScalar(-4.5));

			filamentPositions.push( secondStart.x, secondStart.y, secondStart.z, secondEndA.x, secondEndA.y, secondEndA.z );
			filamentPositions.push( secondStart.x, secondStart.y, secondStart.z, secondEndB.x, secondEndB.y, secondEndB.z );

            addCylinderBetween(secondStart, secondEndA, 0.08, seedMaterial);
            addCylinderBetween(secondStart, secondEndB, 0.08, seedMaterial);
        }
    }

	var filamentGeometry = new THREE.BufferGeometry();
	filamentGeometry.setAttribute( 'position', new THREE.Float32BufferAttribute( filamentPositions, 3 ) );
	var filaments = new THREE.LineSegments( filamentGeometry, new THREE.LineBasicMaterial( {
		color: 0xFFF7DC,
		transparent: true,
		opacity: 0.26,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} ) );
	window.scene.add( filaments );
}

function createVase() {
	var points = [];

	points.push( new THREE.Vector2( 18,   0 ) );
	points.push( new THREE.Vector2( 34,   8 ) );
	points.push( new THREE.Vector2( 43,  26 ) );
	points.push( new THREE.Vector2( 41,  54 ) );
	points.push( new THREE.Vector2( 30,  75 ) );
	points.push( new THREE.Vector2( 17,  86 ) );
	points.push( new THREE.Vector2( 15, 104 ) );
	points.push( new THREE.Vector2( 23, 110 ) );
	points.push( new THREE.Vector2( 21, 116 ) );

	var glassMaterial = new THREE.MeshPhysicalMaterial( {
		color: 0x5B5A55,
		roughness: 0.2,
		metalness: 0,
		clearcoat: 0.85,
		clearcoatRoughness: 0.12,
		transmission: 0.18,
		thickness: 26,
		ior: 1.46,
		attenuationColor: 0x3F3B34,
		attenuationDistance: 90,
		specularIntensity: 0.72,
		envMapIntensity: 0.8,
		transparent: true,
		opacity: 0.42,
		side: THREE.DoubleSide,
		depthWrite: false
	} );

	var vase = new THREE.Mesh( new THREE.LatheGeometry( points, 64 ), glassMaterial );
	vase.position.set( -50, -258, 94 );
	vase.scale.set( 1.16, 1.16, 1.16 );
	vase.castShadow = true;
	window.scene.add( vase );

}

function init() {
	var canvasSize = getCanvasSize();

	// Caméra en perspective : angle de vue, ratio largeur/hauteur, plans proche/lointain.
	camera = new THREE.PerspectiveCamera( 43, canvasSize.width / canvasSize.height, 100, 20000 );
	camera.position.set( 8, -70, 680);

	// Renderer WebGL : il crée le canvas et dessine la scène dedans.
	renderer = new THREE.WebGLRenderer( {
		antialias: true,
		powerPreference: 'high-performance'
	} );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	renderer.setSize( canvasSize.width, canvasSize.height, false );
	renderer.setClearColor( 0xAAAAAA, 1.0 );
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 0.96;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;

	// Contrôles caméra : rotation autour du point cible avec la souris.
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(8, -82, 0);
	cameraControls.enableRotate = true;
	cameraControls.enablePan = false;
	cameraControls.enableDamping = true;
	cameraControls.dampingFactor = 0.06;
	cameraControls.minDistance = 600;
	cameraControls.maxDistance = 780;
	cameraControls.minAzimuthAngle = -0.62;
	cameraControls.maxAzimuthAngle = 0.62;
	cameraControls.minPolarAngle = Math.PI / 2 - 0.7;
	cameraControls.maxPolarAngle = Math.PI / 2 + 0.7;
	cameraControls.rotateSpeed = 0.65;

}

function getCanvasSize() {
	var container = document.getElementById( 'webGL' );
	var width = container ? container.clientWidth : 704;
	var height = container ? container.clientHeight : 1000;

	return {
		width: width || 704,
		height: height || 1000
	};
}

function resizeRendererToDisplaySize() {
	if (!renderer || !camera) {
		return;
	}

	var canvasSize = getCanvasSize();
	var pixelRatio = Math.min( window.devicePixelRatio || 1, 2 );
	var canvas = renderer.domElement;
	var expectedWidth = Math.floor( canvasSize.width * pixelRatio );
	var expectedHeight = Math.floor( canvasSize.height * pixelRatio );

	if (canvas.width !== expectedWidth || canvas.height !== expectedHeight) {
		renderer.setPixelRatio( pixelRatio );
		renderer.setSize( canvasSize.width, canvasSize.height, false );
		camera.aspect = canvasSize.width / canvasSize.height;
		camera.updateProjectionMatrix();
	}
}

function addToDOM() {
	// Récupère le conteneur HTML prévu dans index.html.
	var container = document.getElementById( 'webGL');

	// Si un ancien canvas existe déjà, on le retire avant d'ajouter le nouveau.
	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length>0) {
		container.removeChild(canvas[0]);
	}

	// Ajoute le canvas généré par Three.js dans la page.
	container.appendChild( renderer.domElement );
}

function animate() {
	// requestAnimationFrame rappelle animate avant chaque nouvelle image.
	requestAnimationFrame( animate );
	render();
}

function render() {
	// Met à jour les contrôles caméra, puis dessine la scène courante.
	var delta = clock.getDelta();
	resizeRendererToDisplaySize();
	cameraControls.update( delta );

	renderer.render( window.scene, camera );
}

try {
	// Ordre de démarrage : initialisation, création de la scène, insertion dans la page.
	init();
	fillScene();
	addToDOM();
	animate();
} catch(e) {
	// Affiche l'erreur dans la page si l'initialisation WebGL échoue.
	var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
	document.getElementById('webGL').innerHTML = errorReport+e;
}

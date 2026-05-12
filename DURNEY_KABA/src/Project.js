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
	window.scene.add( new THREE.HemisphereLight( 0x8F887C, 0x130B08, 0.36 ) );
	window.scene.add( new THREE.AmbientLight( 0x241A16, 0.22 ) );

	var light = new THREE.DirectionalLight( 0xFFF0D8, 1.15 );
	light.position.set( -740, 520, 900 );
	window.scene.add( light );

	light = new THREE.DirectionalLight( 0x8FB3FF, 0.28 );
	light.position.set( 420, -180, 700 );
	window.scene.add( light );

	light = new THREE.PointLight( 0xFFB56A, 0.5, 700 );
	light.position.set( -280, -100, 280 );
	window.scene.add( light );

    // Fond de scène : on utilise l'image disponible dans assets.
    // Cela remplace l'ancienne skybox, car les six images de skybox n'existent pas.
	var backgroundTexture = new THREE.TextureLoader().load('../assets/background.jpg');
	backgroundTexture.colorSpace = THREE.SRGBColorSpace;
	window.scene.background = backgroundTexture;

    // Eléments visibles pour rapprocher la scène de l'image de référence.
	createTable();
	createContactShadows();
	createDandelionGlow();
    createBottle();
	createVase();
	createDandelion();
	createBranch();
	createLeaves();
	createFallenLeaves();
}

function createLeaves() {
    // La texture est dans assets depuis la réorganisation du dépôt.
    var textureLoader = new THREE.TextureLoader();
    var texture = textureLoader.load('../assets/feuille.png');
	texture.colorSpace = THREE.SRGBColorSpace;

    // Positions inspirées de l'image de référence : feuilles groupées en haut de tige.
    var leaves = [
        { x: -78, y:  52, z: 0, scaleX: 0.48, scaleY: 0.58, rotation:  1.05, color: 0xFFC18A },
        { x: -36, y: 116, z: 2, scaleX: 0.39, scaleY: 0.64, rotation:  0.08, color: 0xFFD08A },
        { x:  22, y: 112, z: 1, scaleX: 0.42, scaleY: 0.58, rotation: -0.45, color: 0xFF9A76 },
        { x:  90, y:  45, z: 0, scaleX: 0.49, scaleY: 0.52, rotation: -1.20, color: 0xFF7562 },
        { x: -34, y:   4, z: 3, scaleX: 0.54, scaleY: 0.50, rotation:  1.34, color: 0xFF925E },
        { x:  34, y: -20, z: 2, scaleX: 0.49, scaleY: 0.55, rotation: -0.86, color: 0xFF6F62 }
    ];

    for (var i = 0; i < leaves.length; i++) {
		addLeafSprite( leaves[i], texture, 200 );
    }
}

function createFallenLeaves() {
	var texture = new THREE.TextureLoader().load('../assets/feuille.png');
	texture.colorSpace = THREE.SRGBColorSpace;

	var leaves = [
		{ x: -158, y: -280, z: 14, scaleX: 0.32, scaleY: 0.23, rotation:  1.40, color: 0xFF8B72 },
		{ x:  -84, y: -316, z: 15, scaleX: 0.44, scaleY: 0.23, rotation:  1.30, color: 0xFF9F68 },
		{ x:   74, y: -308, z: 16, scaleX: 0.41, scaleY: 0.22, rotation: -1.14, color: 0xF06B4F },
		{ x:  150, y: -286, z: 14, scaleX: 0.35, scaleY: 0.22, rotation: -1.44, color: 0xFF9B62 },
		{ x:  130, y: -300, z: 17, scaleX: 0.38, scaleY: 0.21, rotation: -1.64, color: 0xFF7B65 }
	];

	for (var i = 0; i < leaves.length; i++) {
		addLeafSprite( leaves[i], texture, 200 );
	}
}

function addLeafSprite(leaf, texture, baseSize) {
	var material = new THREE.SpriteMaterial( {
		map: texture,
		color: leaf.color,
		transparent: true,
		alphaTest: 0.04,
		depthWrite: false
	} );

	material.rotation = leaf.rotation;

	var sprite = new THREE.Sprite( material );
	sprite.position.set( leaf.x, leaf.y, leaf.z );
	sprite.scale.set( baseSize * leaf.scaleX, baseSize * leaf.scaleY, 1 );

	window.scene.add( sprite );
}

function createTable() {
	var tableMaterial = new THREE.MeshPhongMaterial( {
		color: 0x1A100D,
		specular: 0x3C2921,
		shininess: 14,
		side: THREE.DoubleSide
	} );

	var table = new THREE.Mesh( new THREE.PlaneGeometry( 820, 210 ), tableMaterial );
	table.position.set( 0, -330, -86 );
	window.scene.add( table );

	var glowMaterial = new THREE.MeshBasicMaterial( {
		color: 0x594032,
		transparent: true,
		opacity: 0.18,
		side: THREE.DoubleSide
	} );
	var glow = new THREE.Mesh( new THREE.PlaneGeometry( 720, 34 ), glowMaterial );
	glow.position.set( -20, -265, -84 );
	window.scene.add( glow );

	var edgeMaterial = new THREE.MeshBasicMaterial( {
		color: 0x6B4936,
		transparent: true,
		opacity: 0.5,
		side: THREE.DoubleSide
	} );
	var edge = new THREE.Mesh( new THREE.PlaneGeometry( 820, 4 ), edgeMaterial );
	edge.position.set( 0, -226, -80 );
	window.scene.add( edge );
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

function createContactShadows() {
	var shadowMaterial = new THREE.MeshBasicMaterial( {
		map: createSoftCircleTexture(),
		color: 0x000000,
		transparent: true,
		opacity: 0.36,
		depthWrite: false
	} );

	function addShadow(x, y, scaleX, scaleY, opacity) {
		var shadow = new THREE.Mesh( new THREE.PlaneGeometry( 1, 1 ), shadowMaterial.clone() );
		shadow.material.opacity = opacity;
		shadow.position.set( x, y, -74 );
		shadow.scale.set( scaleX, scaleY, 1 );
		window.scene.add( shadow );
	}

	addShadow( 18, -307, 130, 36, 0.42 );
	addShadow( -36, -310, 88, 28, 0.32 );
	addShadow( -88, -206, 120, 22, 0.18 );
	addShadow( -80, -318, 76, 20, 0.22 );
	addShadow( 176, -305, 86, 20, 0.2 );
}

function createDandelionGlow() {
	var material = new THREE.SpriteMaterial( {
		map: createSoftCircleTexture(),
		color: 0xFFF2BF,
		transparent: true,
		opacity: 0.28,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );

	var glow = new THREE.Sprite( material );
	glow.position.set( -104, -104, -46 );
	glow.scale.set( 160, 160, 1 );
	window.scene.add( glow );
}

function createBranch() {
    // Tige principale et petites ramifications, toutes faites avec des cylindres.
    var material = new THREE.MeshPhongMaterial( {
		color: 0x4A2A12,
		specular: 0x1A0F08,
		shininess: 18
	} );

    function addStem(length, radius, x, y, z, rotationZ) {
        var geometry = new THREE.CylinderGeometry( radius, radius * 1.25, length, 12 );
        var stem = new THREE.Mesh( geometry, material );

        // Les cylindres sont verticaux par défaut ; rotationZ les incline dans le plan XY.
        stem.position.set( x, y, z );
        stem.rotation.z = rotationZ;

        window.scene.add( stem );
    }

    addStem( 230, 4, -20, -40, -4, -0.18 ); // tige principale
    addStem(  55, 2, -40,  50, -3,  1.77 ); // branche vers la gauche
    addStem(  70, 2,  32,  50, -3, -1.90 ); // branche vers la droite
    addStem(  35, 2, -30, -20, -3,  0.78 ); // petite branche basse gauche
    addStem(  50, 2,  10, -20, -3, -1.57 ); // petite branche basse droite
}

function createBottle(){

    var points = [];

    // Profil 2D de la bouteille (X = rayon, Y = hauteur).
    // LatheGeometry fera tourner ce profil autour de l'axe Y.

    points.push(new THREE.Vector2(22,   0)); // base
    points.push(new THREE.Vector2(30,  12));
    points.push(new THREE.Vector2(34,  35));
    points.push(new THREE.Vector2(32,  85));
    points.push(new THREE.Vector2(27, 125));
    points.push(new THREE.Vector2(17, 155)); // épaule
    points.push(new THREE.Vector2(10, 180)); // col
    points.push(new THREE.Vector2( 9, 225));
    points.push(new THREE.Vector2(13, 232)); // goulot
    points.push(new THREE.Vector2(11, 240));

    var geometry = new THREE.LatheGeometry(points, 64);

    var material = new THREE.MeshPhysicalMaterial({
        color: 0x070706,
        roughness: 0.28,
		clearcoat: 0.9,
		clearcoatRoughness: 0.2
    });

    var bottle = new THREE.Mesh(geometry, material);

    // La bouteille est placée derrière la branche, comme dans la photo.
    bottle.position.set(8, -230, -28);

    window.scene.add(bottle);

	var highlightMaterial = new THREE.MeshBasicMaterial( {
		map: createVerticalHighlightTexture(),
		color: 0xFFFFFF,
		transparent: true,
		opacity: 0.16,
		blending: THREE.AdditiveBlending,
		depthWrite: false
	} );

	var highlight = new THREE.Mesh( new THREE.PlaneGeometry( 12, 172 ), highlightMaterial );
	highlight.position.set( 20, -112, 18 );
	highlight.rotation.z = -0.04;
	window.scene.add( highlight );

	var rim = new THREE.Mesh( new THREE.PlaneGeometry( 4, 188 ), highlightMaterial.clone() );
	rim.material.opacity = 0.1;
	rim.position.set( 48, -128, 10 );
	rim.rotation.z = -0.05;
	window.scene.add( rim );
}


function createDandelion() {
    // Pissenlit simplifié : une tige fine et une boule d'aigrettes blanches.
    var stemMaterial = new THREE.MeshPhongMaterial( { color: 0x4E3A1B } );
    var seedMaterial = new THREE.MeshBasicMaterial( { color: 0xFFFBEA, transparent: true, opacity: 0.82 } );
    var softSeedMaterial = new THREE.MeshBasicMaterial( { color: 0xFFF6D6, transparent: true, opacity: 0.42 } );
    var centerMaterial = new THREE.MeshBasicMaterial( { color: 0xE0C98A } );

    function addCylinderBetween(start, end, radius, material) {
        var direction = new THREE.Vector3().subVectors(end, start);
        var geometry = new THREE.CylinderGeometry(radius, radius, direction.length(), 8);
        var cylinder = new THREE.Mesh(geometry, material);

        cylinder.position.copy(start).add(end).multiplyScalar(0.5);
        cylinder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());

        window.scene.add(cylinder);
    }

    var center = new THREE.Vector3(-104, -104, 30);
    var base = new THREE.Vector3(-34, -200, 32);

    addCylinderBetween(base, center, 1.4, stemMaterial);

    var centerGeometry = new THREE.SphereGeometry(8, 16, 12);
    var centerMesh = new THREE.Mesh(centerGeometry, centerMaterial);
    centerMesh.position.copy(center);
    window.scene.add(centerMesh);

    // Répartition dense sur une sphère, moins régulière qu'une grille latitude/longitude.
    var seedGeometry = new THREE.SphereGeometry(1.7, 8, 6);
    var softSeedGeometry = new THREE.SphereGeometry(1.35, 8, 6);
    var goldenAngle = Math.PI * (3 - Math.sqrt(5));
    var seedCount = 310;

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
        var length = 41 + (i % 13) * 2.1;

        // Plusieurs petits points dans l'épaisseur créent l'effet cotonneux du pissenlit.
        if (i % 2 === 0) {
            var innerSeed = new THREE.Mesh(softSeedGeometry, softSeedMaterial);
            innerSeed.position.copy(center).add(direction.clone().multiplyScalar(18 + (i % 5) * 3));
            window.scene.add(innerSeed);
        }

        if (i % 3 === 0) {
            var middleSeed = new THREE.Mesh(softSeedGeometry, softSeedMaterial);
            middleSeed.position.copy(center).add(direction.clone().multiplyScalar(30 + (i % 4) * 4));
            window.scene.add(middleSeed);
        }

        var start = center.clone().add(direction.clone().multiplyScalar(6));
        var end = center.clone().add(direction.clone().multiplyScalar(length));

        addCylinderBetween(start, end, 0.22, seedMaterial);

        var seed = new THREE.Mesh(seedGeometry, seedMaterial);
        seed.position.copy(end);
        window.scene.add(seed);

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

            addCylinderBetween(sideStart, sideEndA, 0.18, seedMaterial);
            addCylinderBetween(sideStart, sideEndB, 0.18, seedMaterial);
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

            addCylinderBetween(secondStart, secondEndA, 0.16, seedMaterial);
            addCylinderBetween(secondStart, secondEndB, 0.16, seedMaterial);
        }
    }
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
		color: 0xC9E8F2,
		roughness: 0.04,
		metalness: 0,
		clearcoat: 1,
		clearcoatRoughness: 0.04,
		transparent: true,
		opacity: 0.3,
		side: THREE.DoubleSide,
		depthWrite: false
	} );

	var vase = new THREE.Mesh( new THREE.LatheGeometry( points, 64 ), glassMaterial );
	vase.position.set( -36, -300, 20 );
	vase.scale.set( 0.78, 0.78, 0.78 );
	window.scene.add( vase );

	var highlightMaterial = new THREE.MeshBasicMaterial( {
		color: 0xFFFFFF,
		transparent: true,
		opacity: 0.46,
		depthWrite: false
	} );

	for (var i = -4; i <= 4; i++) {
		var height = 50 - Math.abs(i) * 4;
		var rib = new THREE.Mesh(
			new THREE.CylinderGeometry( 0.55, 1.25, height, 8 ),
			highlightMaterial
		);
		rib.position.set( -36 + i * 5.6, -260 + Math.abs(i) * 1.3, 44 - Math.abs(i) * 2.3 );
		window.scene.add( rib );
	}

	var neckMaterial = new THREE.MeshBasicMaterial( {
		color: 0xE9FBFF,
		transparent: true,
		opacity: 0.42,
		depthWrite: false
	} );

	var neckRing = new THREE.Mesh( new THREE.TorusGeometry( 18, 1.0, 8, 64 ), neckMaterial );
	neckRing.position.set( -36, -210, 22 );
	window.scene.add( neckRing );

	var leftShine = new THREE.Mesh( new THREE.PlaneGeometry( 4, 58 ), highlightMaterial );
	leftShine.position.set( -54, -258, 52 );
	leftShine.rotation.z = -0.12;
	window.scene.add( leftShine );

}

function init() {
	var canvasWidth = 704;
	var canvasHeight = 1000;

	// Caméra en perspective : angle de vue, ratio largeur/hauteur, plans proche/lointain.
	camera = new THREE.PerspectiveCamera( 45, canvasWidth/ canvasHeight, 100, 20000 );
	camera.position.set( 0, -54, 720);

	// Renderer WebGL : il crée le canvas et dessine la scène dedans.
	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	renderer.setSize( canvasWidth, canvasHeight );
	renderer.setClearColor( 0xAAAAAA, 1.0 );
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.08;

	// Contrôles caméra : rotation autour du point cible avec la souris.
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0, -72, 0);
	cameraControls.enableRotate = true;
	cameraControls.enablePan = false;
	cameraControls.minDistance = 620;
	cameraControls.maxDistance = 840;
	cameraControls.minPolarAngle = Math.PI / 2 - 0.7;
	cameraControls.maxPolarAngle = Math.PI / 2 + 0.7;
	cameraControls.rotateSpeed = 0.65;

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

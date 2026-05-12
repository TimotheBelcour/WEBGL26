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

	// Lumière ambiante : éclaire légèrement toute la scène.
	window.scene.add( new THREE.AmbientLight( 0x333333 ) );

	// Première lumière directionnelle, placée en hauteur et sur le côté.
	var light = new THREE.DirectionalLight( 0xFFFFFF, 0.9 );
	light.position.set( -1300, 700, 1240 );

	window.scene.add( light );

	// Deuxième lumière directionnelle pour éviter une scène trop sombre.
	light = new THREE.DirectionalLight( 0xFFFFFF, 0.7 );
	light.position.set( 1000, -500, -1200 );

	window.scene.add( light );

    // Fond de scène : on utilise l'image disponible dans assets.
    // Cela remplace l'ancienne skybox, car les six images de skybox n'existent pas.
	window.scene.background = new THREE.TextureLoader().load('../assets/background.jpg');

    // Un seul objet est activé pour cette première étape stable : la feuille.
    //createBottle();
	//createDandelion();
	createLeaves();
}

function createLeaves() {

    // Plan plat sur lequel on applique la texture transparente de feuille.
    var geometry = new THREE.PlaneGeometry( 200, 200 );

    // La texture est dans assets depuis la réorganisation du dépôt.
    var textureLoader = new THREE.TextureLoader();
    var texture = textureLoader.load('../assets/feuille.png');

    // DoubleSide affiche la feuille même si la caméra voit l'arrière du plan.
    var material = new THREE.MeshPhongMaterial( { map: texture, side: THREE.DoubleSide, transparent: true } );

    // Création du mesh final : géométrie + matériau.
    var plane = new THREE.Mesh( geometry, material );
    plane.position.set( 0, 0, 0 );
    window.scene.add( plane );
}

function createBranch() {
    // Simple tige composée de plusieurs cylindres

}

function createBottle(){

    const points = [];

    // Profil 2D de la bouteille (X = rayon, Y = hauteur).
    // LatheGeometry fera tourner ce profil autour de l'axe Y.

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
    // Discrétisation sur une sphère, puis ajout des graines à ces points.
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

	// Caméra en perspective : angle de vue, ratio largeur/hauteur, plans proche/lointain.
	camera = new THREE.PerspectiveCamera( 45, canvasWidth/ canvasHeight, 100, 20000 );
	camera.position.set( 200, 200, 500);

	// Renderer WebGL : il crée le canvas et dessine la scène dedans.
	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.setSize( canvasWidth, canvasHeight );
	renderer.setClearColor( 0xAAAAAA, 1.0 );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;

	// Contrôles caméra : rotation autour du point cible avec la souris.
	cameraControls = new OrbitControls( camera, renderer.domElement );
	cameraControls.target.set(0, 0, 0);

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

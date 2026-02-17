"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from '../lib/dat.gui.min.js';
import Stats from 'three/addons/libs/stats.module.js';
var stats;


var camera, renderer;

window.scene = new THREE.Scene();
import {Coordinates} from '../lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
var cylinder, cube;

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;
    var canvasRatio = canvasWidth / canvasHeight;

    // RENDERER
	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0x0, 1.0 );
	renderer.shadowMap.enabled = true;

    // CAMERA
	camera = new THREE.PerspectiveCamera( 35, window.innerWidth / window.innerHeight, 1, 20000 );
	camera.position.set( 1100, 2000, -1000);

    	// STATS
	stats = new Stats();
	stats.setMode( 0 );
	stats.domElement.style.position = 'absolute';
	stats.domElement.style.top = '0px';
	stats.domElement.style.zIndex = 100;


       // CONTROLS
	cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(220,220,400);

    DrawChest();

}

function createSol(bsol) {

	var murMaterial = new THREE.MeshPhongMaterial( { color: 0xFFFFFF, shininess: 30 } );
		murMaterial.specular.setRGB( 0.5, 0.5, 0.5 );

	cube = new THREE.Mesh(
		new THREE.BoxGeometry( 1000, 4, 1000  ), murMaterial );
	cube.position.x = 0;	
	cube.position.y = 0;	
	cube.position.z = 0;	
	bsol.add( cube );
}

function createMur (bmur) {
	var murMaterial = new THREE.MeshPhongMaterial( { color: 0xFFFFFF, shininess: 30 } );
	murMaterial.specular.setRGB( 0.5, 0.5, 0.5 );

	cube = new THREE.Mesh(
		new THREE.BoxGeometry( 20, 1000, 1000  ), murMaterial );
	cube.position.x = 500;	
	cube.position.y = 500;	
	cube.position.z = 0;	
	bmur.add( cube );

	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 20, 1000, 1000  ), murMaterial );
	cube.position.x = -500;	
	cube.position.y = 500;	
	cube.position.z = 0;	
	bmur.add( cube );


	// MUR A GAUCHE DE LA FENETRE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 80, 1000, 100  ), murMaterial );
	cube.position.x = 460;	
	cube.position.y = 500;	
	cube.position.z = 500;	
	bmur.add( cube );
	
	// MUR A DROITE DE LA FENETRE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 600, 1000, 100  ), murMaterial );
	cube.position.x = -220;	
	cube.position.y = 500;	
	cube.position.z = 500;	
	bmur.add( cube );

	//MUR AU DESSUS DE LA FENETRE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 1000, 100, 100  ), murMaterial );
	cube.position.x = 0;	
	cube.position.y = 950;	
	cube.position.z = 500;	
	bmur.add( cube );

		//MUR EN DESSOUS DE LA FENETRE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 1000, 500, 100  ), murMaterial );
	cube.position.x = 0;	
	cube.position.y = 0;	
	cube.position.z = 500;	
	bmur.add( cube );

	/*
	
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 1000, 1000, 20  ), murMaterial );
	cube.position.x = 0;	
	cube.position.y = 500;	
	cube.position.z = -500;	
	bmur.add( cube );*/

}

function createWindow (bwindow) {
	var windowMaterial = new THREE.MeshPhongMaterial( { color: 0x5b3c11, shininess: 30 } );
	windowMaterial.specular.setRGB( 0.5, 0.5, 0.5 );

	var glassMaterial = new THREE.MeshPhongMaterial( { color: 0x0, specular: 0xFFFFFF, shininess: 100, opacity: 0.1, transparent: true } );
	

	//CADRE DE LA FENETRE
	//BAS
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 400, 50, 50  ), windowMaterial );
	cube.position.x = 240;	
	cube.position.y = 270;	
	cube.position.z = 500;	
	bwindow.add( cube );

	//HAUT
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 400, 50, 50  ), windowMaterial );
	cube.position.x = 240;	
	cube.position.y = 875;	
	cube.position.z = 500;	
	bwindow.add( cube );

	//GAUCHE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 50, 600, 50  ), windowMaterial );
	cube.position.x = 400;	
	cube.position.y = 550;	
	cube.position.z = 500;	
	bwindow.add( cube );

	//DROITE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 50, 600, 50  ), windowMaterial );
	cube.position.x = 100;	
	cube.position.y = 550;	
	cube.position.z = 500;	
	bwindow.add( cube );

	//CYLINDRE HORIZONTAL EN BAS
	cylinder = new THREE.Mesh(
		new THREE.CylinderGeometry( 5, 5, 300, 50 ), windowMaterial );
	cylinder.position.x = 250;
	cylinder.position.y = 475;
	cylinder.position.z = 500;
	cylinder.rotation.z = 90 * Math.PI / 180.0;
	bwindow.add( cylinder );

	//CYLINDRE HORIZONTAL EN HAUT
	cylinder = new THREE.Mesh(
		new THREE.CylinderGeometry( 5, 5, 300, 50 ), windowMaterial );
	cylinder.position.x = 250;
	cylinder.position.y = 675;
	cylinder.position.z = 500;
	cylinder.rotation.z = 90 * Math.PI / 180.0;
	bwindow.add( cylinder );

	//CYLINDRE VERTICAL
	cylinder = new THREE.Mesh(
		new THREE.CylinderGeometry( 5, 5, 600, 50 ), windowMaterial );
	cylinder.position.x = 250;
	cylinder.position.y = 590;
	cylinder.position.z = 500;
	cylinder.rotation.y = 90 * Math.PI / 180.0;
	bwindow.add( cylinder );

	//CARREAU MILIEU GAUCHE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 315;
	cube.position.y = 575;
	cube.position.z = 500;
	bwindow.add( cube );

	//CARREAU MILIEU DROIT
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 180;
	cube.position.y = 575;
	cube.position.z = 500;
	bwindow.add( cube );

	//CARREAU HAUT GAUCHE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 315;
	cube.position.y = 775;
	cube.position.z = 500;
	bwindow.add( cube );

	//CARREAU HAUT DROIT
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 180;
	cube.position.y = 775;
	cube.position.z = 500;
	bwindow.add( cube );

	//CARREAU BAS GAUCHE
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 315;
	cube.position.y = 375;
	cube.position.z = 500;
	bwindow.add( cube );

	//CARREAU BAS DROIT
	cube = new THREE.Mesh(
	new THREE.BoxGeometry( 130,  200, 1 ), glassMaterial );
	cube.position.x = 180;
	cube.position.y = 375;
	cube.position.z = 500;
	bwindow.add( cube );
}

function createPlafond () {}

function createMaison (bmaison) {
	var mur = new THREE.Object3D();
	var sol = new THREE.Object3D();
	var plafond = new THREE.Object3D();
	var window = new THREE.Object3D();

	createSol(sol);
	createMur(mur);
	createWindow(window);

	bmaison.add(sol);
	bmaison.add(mur);
	bmaison.add(window);
}


function fillScene() {

    //window.scene.fog = new THREE.Fog( 0x0, 2000, 4000 );

	// LIGHTS
	window.scene.add( new THREE.AmbientLight( 0xFFFFFF ) );
    window.scene.background = new THREE.Color(0xdddddd);

		var light = new THREE.DirectionalLight( 0xFFFFFF, 1);
		light.position.set( 0, 20000, 0 );
		window.scene.add( light );

		var maison = new THREE.Object3D();
		createMaison( maison );
		window.scene.add( maison );

}

function DrawChest() {
    var woodMaterial = new THREE.MeshPhongMaterial( { color: 0x999999, specular: 0x111111, shininess: 100 } );
    var chest = new THREE.Mesh(
		new THREE.BoxGeometry( 400, 250, 150  ), woodMaterial );
	chest.position.x = 220;	
	chest.position.y = 125;	
	chest.position.z = 400;	
	window.scene.add( chest );
}

function drawHelpers() {
	if (ground) {
		Coordinates.drawGround({size:10000});
	}
	if (gridX) {
		Coordinates.drawGrid({size:10000,scale:0.01});
	}
	if (gridY) {
		Coordinates.drawGrid({size:10000,scale:0.01, orientation:"y"});
	}
	if (gridZ) {
		Coordinates.drawGrid({size:10000,scale:0.01, orientation:"z"});
	}
	if (axes) {
		Coordinates.drawAllAxes({axisLength:200,axisRadius:1,axisTess:50});
	}
}

function addToDOM() {
	var container = document.getElementById('webGL');

	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length>0) {
		container.removeChild(canvas[0]);
	}
	container.appendChild( renderer.domElement );
	container.appendChild( stats.domElement );
}



function animate() {
	window.requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);

    if ( effectController.newGridX !== gridX || effectController.newGridY !== gridY || effectController.newGridZ !== gridZ || effectController.newGround !== ground || effectController.newAxes !== axes)
	{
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

function setupGui() {

	effectController = {

		newGridX: gridX,
		newGridY: gridY,
		newGridZ: gridZ,
		newGround: ground,
		newAxes: axes
	};

	var gui = new dat.GUI();
	gui.add( effectController, "newGridX").name("Show XZ grid");
	gui.add( effectController, "newGridY" ).name("Show YZ grid");
	gui.add( effectController, "newGridZ" ).name("Show XY grid");
	gui.add( effectController, "newGround" ).name("Show ground");
	gui.add( effectController, "newAxes" ).name("Show axes");
}

try {
	init();
    setupGui();
    drawHelpers();
	fillScene();
	addToDOM();
	animate();
} catch(e) {
	var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
	$('#webGL').append(errorReport+e);
}
"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from '../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
var ground = true;

window.scene = new THREE.Scene();
import {Coordinates} from '../lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();


function fillScene() {
    // LIGHTS
    window.scene.add( new THREE.AmbientLight( 0x333333 ) );

    var light = new THREE.DirectionalLight( 0xFFFFFF, 0.9 );
    light.position.set( -1300, 700, 1240 );

    window.scene.add( light );

    light = new THREE.DirectionalLight( 0xFFFFFF, 0.7 );
    light.position.set( 1000, -500, -1200 );

    window.scene.add( light );

    var Textureloader = new THREE.TextureLoader();

    var cubeLoader = new THREE.CubeTextureLoader().setPath('assets/skybox/');
    cubeLoader.load(
    ["px.png", "nx.png", "py.png", "ny.png", "pz.png", "nz.png"],
    function(cubeTex){
        window.scene.background = cubeTex;
        console.log('Cube skybox loaded');
        }
    
    );


    drawTable();
    drawWall();   
    drawfloor();  
    drawNoix();
    
	
}

function drawTable(){

    //tableTop

    var Textureloader = new THREE.TextureLoader();
    var TableTexture= Textureloader.load('./assets/wood.jpg');

    var tableTop = new THREE.BoxGeometry(600, 30, 600);
    var tableMaterial = new THREE.MeshPhongMaterial({ map: TableTexture });
    var table = new THREE.Mesh(tableTop, tableMaterial);
    table.position.x = 0;
    table.position.y = 205;
    table.position.z = 500;
    window.scene.add(table);

    //tableLegs
    var leg_one = new THREE.BoxGeometry(30, 300, 30);
    var leg_one_material = new THREE.MeshPhongMaterial({ map: TableTexture });
    var leg_one_mesh = new THREE.Mesh(leg_one, leg_one_material);
    leg_one_mesh.position.set(-285, 40, 215);
    window.scene.add(leg_one_mesh);

    var leg_two = new THREE.BoxGeometry(30, 300, 30);
    var leg_two_material = new THREE.MeshPhongMaterial({ map: TableTexture });
    var leg_two_mesh = new THREE.Mesh(leg_two, leg_two_material);
    leg_two_mesh.position.set(285, 40, 215);
    window.scene.add(leg_two_mesh);

    var leg_three = new THREE.BoxGeometry(30, 300, 30);
    var leg_three_material = new THREE.MeshPhongMaterial({ map: TableTexture });
    var leg_three_mesh = new THREE.Mesh(leg_three, leg_three_material);
    leg_three_mesh.position.set(-285, 40, 785);
    window.scene.add(leg_three_mesh);

    var leg_four = new THREE.BoxGeometry(30, 300, 30);
    var leg_four_material = new THREE.MeshPhongMaterial({ map: TableTexture });
    var leg_four_mesh = new THREE.Mesh(leg_four, leg_four_material);
    leg_four_mesh.position.set(285, 40, 785);
    window.scene.add(leg_four_mesh);

}

function drawWall(){

    var Textureloader = new THREE.TextureLoader();
    var WallTexture= Textureloader.load('./assets/Wall.png');
    var Wall = new THREE.BoxGeometry(2000, 1500, 50);
    var WallMaterial = new THREE.MeshPhongMaterial({ map: WallTexture });
    var wall = new THREE.Mesh(Wall, WallMaterial);
    wall.position.set(0, 640, 150);
    window.scene.add(wall);


}

function drawfloor(){

    var Textureloader = new THREE.TextureLoader();
    var FloorTexture= Textureloader.load('./assets/Wall.png');
    var Floor = new THREE.BoxGeometry(2000, 50, 2000);
    var FloorMaterial = new THREE.MeshPhongMaterial({ map: FloorTexture });
    var floor = new THREE.Mesh(Floor, FloorMaterial);
    floor.position.set(0, -135, 1125);
    window.scene.add(floor);

}

function drawNoix(){

    var Textureloader = new THREE.TextureLoader();
    var NoixTexture= Textureloader.load('./assets/Wall.png');
    var NoixMaterial = new THREE.MeshPhongMaterial({ map: NoixTexture, flatShading: false });
    var NoixGeom = new THREE.SphereGeometry( 5, 6.4, 6.4 );
    NoixGeom.computeVertexNormals();
    var Noix = new THREE.Mesh(NoixGeom, NoixMaterial );
    Noix.position.y = 260;
    Noix.position.x = 0;
    Noix.position.z = 500;
    Noix.scale.set(2.5, 2, 2);
    window.scene.add( Noix );

}

function init() {
	var canvasWidth = 846;
	var canvasHeight = 494;
	var canvasRatio = canvasWidth / canvasHeight;

	// RENDERER
	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0x999999, 1.0 );

	// CAMERA
	camera = new THREE.PerspectiveCamera( 30, canvasRatio, 1, 10000 );
	//camera.position.set( -170, 170, 40 );
	// CONTROLS
	cameraControls = new OrbitControls(camera, renderer.domElement);
	//cameraControls.target.set(0,50,0);
	camera.position.set(0, 500, 1500);
	cameraControls.target.set(0, 43, -8);

}

function addToDOM() {
	var container = document.getElementById('webGL');
	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length>0) {
		container.removeChild(canvas[0]);
	}
	container.appendChild( renderer.domElement );
}

function animate() {
	window.requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);

	
	renderer.render(window.scene, camera);
}

function drawHelpers() {

}

function setupGui() {

}

try {
	init();
	fillScene();
	setupGui();
	drawHelpers();
	addToDOM();
	animate();
} catch(e) {
	var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
	$('#container').append(errorReport+e);
}

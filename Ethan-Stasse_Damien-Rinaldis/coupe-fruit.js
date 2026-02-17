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
    //window.scene.add( new THREE.AmbientLight( 0x333333 ) );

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
    var normalMap = Textureloader.load('./assets/normal_walnut.png');
    var NoixTexture= Textureloader.load('./assets/walnut.jpg');
    var NoixMaterial = new THREE.MeshPhongMaterial({ normalMap: normalMap, map: NoixTexture, flatShading: false });
    var NoixGeom = new THREE.SphereGeometry( 50, 64, 64 );//divider par 10
    NoixGeom.computeVertexNormals();
    var Noix = new THREE.Mesh(NoixGeom, NoixMaterial );
    Noix.position.y = 320;//230
    Noix.position.x = 0;
    Noix.position.z = 500;
    Noix.scale.set(2.5, 2, 2);
    NoixMaterial.normalScale = new THREE.Vector2(1, 1); 
    window.scene.add( Noix );

}

/*
function drawVase(){
    
// ── Tazza ─────────────────────────────────────────────────────────────────────
const tazza = new THREE.Group();
scene.add(tazza);


  PROPORTIONS (all in scene units):
    Bowl diameter  ≈ 5.2   (radius 2.6)
    Base diameter  ≈ 2.8   (radius 1.4)  → ~54% of bowl  ✓
    Total height   ≈ 3.0
    Stem thinnest  ≈ 0.18 radius


// ── BASE — tiered stepped foot ────────────────────────────────────────────────
const base = lathe([
  [0.00, 0.00],
  [0.00, 1.30],

  [0.04, 1.36],
  [0.10, 1.40],
  [0.16, 1.38],

  [0.26, 1.34],
  [0.30, 1.30],

  [0.30, 1.10],

  [0.38, 1.08],
  [0.44, 1.04],
  [0.48, 0.98],

  [0.48, 0.82],

  [0.54, 0.78],
  [0.62, 0.68],
  [0.72, 0.54],
  [0.82, 0.42],
  [0.88, 0.34],
]);
tazza.add(base);

const footBand = lathe([
  [0.10, 1.38],
  [0.28, 1.38],
  [0.28, 1.44],
  [0.10, 1.44],
], 120, blueMat);
tazza.add(footBand);

// ── STEM — narrow neck with central knuckle ───────────────────────────────────
const stem = lathe([
  [0.88, 0.34],  // base junction

  [0.96, 0.26],
  [1.04, 0.20],
  [1.12, 0.16],
  [1.18, 0.14],  // thinnest — lower neck

  [1.26, 0.16],
  [1.34, 0.22],
  [1.60, 0.78],  // knuckle peak
  [1.76, 0.96],
  [1.52, 0.50],
  [1.58, 0.15],  // thinnest — upper neck

  [1.76, 1.00],
  [1.86, 1.32],
  [1.99, 1.00],
  [1.94, 0.42],  // bowl junction
]);
tazza.add(stem);

// ── BOWL — wide oblate shallow coupe ─────────────────────────────────────────
const bowl = lathe([
  [1.94, 0.42],

  [1.92, 0.70],
  [1.90, 1.10],
  [1.90, 1.50],
  [1.91, 1.90],
  [1.94, 2.10],
  [1.98, 2.28],
  [2.04, 2.42],
  [2.12, 2.52],

  [2.20, 2.58],
  [2.28, 2.61],
  [2.34, 2.60],
  [2.38, 2.56],
  [2.40, 2.50],
  [2.38, 2.44],
  [2.34, 2.40],

  [2.30, 2.36],
  [2.20, 2.32],
  [2.06, 2.26],
  [1.98, 2.18],
  [1.96, 2.00],
  [1.95, 1.60],
  [1.95, 1.20],
  [1.96, 0.80],
  [1.97, 0.50],
  [1.98, 0.20],
  [1.98, 0.00],
]);
tazza.add(bowl);

const rimBand = lathe([
  [2.22, 2.52],
  [2.40, 2.52],
  [2.40, 2.58],
  [2.22, 2.58],
], 120, blueMat);
tazza.add(rimBand);

const bowlFloorBand = lathe([
  [1.92, 0.90],
  [1.92, 1.40],
  [1.96, 1.40],
  [1.96, 0.90],
], 120, blueMat);
tazza.add(bowlFloorBand);

// ── Orbit controls (manual) ───────────────────────────────────────────────────
let drag = false, prevX = 0, prevY = 0;
let rotY = 0, rotX = 0.12;

const onDown = (x, y) => { drag = true; prevX = x; prevY = y; };
const onUp   = ()      => { drag = false; };
const onMove = (x, y)  => {
  if (!drag) return;
  rotY += (x - prevX) * 0.012;
  rotX += (y - prevY) * 0.006;
  rotX = Math.max(-0.4, Math.min(0.9, rotX));
  prevX = x; prevY = y;
};







}*/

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

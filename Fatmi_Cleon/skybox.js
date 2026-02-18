"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
// Drinking Bird Model exercise                                               //
// Your task is to complete the model for the drinking bird                   //
// Please work from the formal blueprint dimensions and positions shown at    //
// https://www.udacity.com/wiki/cs291/notes                                   //
//                                                                            //
// The following materials should be used:                                    //
// Hat and spine: cylinderMaterial (blue)                                     //
// Head and bottom body: sphereMaterial (red)                                 //
// Rest of body: cubeMaterial (orange)                                        //
//                                                                            //
// So that the exercise passes, and the spheres and cylinders look good,      //
// all SphereGeometry calls should be of the form:                            //
//     SphereGeometry( radius, 32, 16 );                                      //
// and CylinderGeometry calls should be of the form:                          //
//     CylinderGeometry( radiusTop, radiusBottom, height, 32 );               //
////////////////////////////////////////////////////////////////////////////////
/*global THREE, Coordinates, $, document, window, dat*/

import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from './lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
var textureLoader = new THREE.TextureLoader();


window.scene = new THREE.Scene();
import {Coordinates} from './lib/Coordinates.js';

var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = false;

function init() {
    var canvasWidth = 846;
    var canvasHeight = 494;
    // For grading the window is fixed in size; here's general code:
    //var canvasWidth = window.innerWidth;
    //var canvasHeight = window.innerHeight;
    var canvasRatio = canvasWidth / canvasHeight;

    // RENDERER
    renderer = new THREE.WebGLRenderer( { antialias: true } );
    renderer.gammaInput = true;
    renderer.gammaOutput = true;
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.setClearColor( 0xAAAAAA, 1.0 );

    // CAMERA
    camera = new THREE.PerspectiveCamera( 60, canvasRatio, 1, 40000 );
    // CONTROLS
    cameraControls = new OrbitControls(camera, renderer.domElement);

    camera.position.set( 500, 300, 500 );
    cameraControls.target.set(0, 0, 0);

    fillScene();
}

// Supporting frame for the bird - base + legs + feet
function createSupport() {

     var skyTopTexture = textureLoader.load('skybox/skybox_top.png');
    var skyTopMaterial = new THREE.MeshBasicMaterial( { map: skyTopTexture, side: THREE.DoubleSide } ); 

	var skyBottomTexture = textureLoader.load('skybox/skybox_bottom.png');
	var skyBottomMaterial = new THREE.MeshBasicMaterial( { map: skyBottomTexture, side: THREE.DoubleSide } );

	var skyFrontTexture = textureLoader.load('skybox/skybox_front.png');
	var skyFrontMaterial = new THREE.MeshBasicMaterial( { map: skyFrontTexture, side: THREE.DoubleSide } );	

	var skyBackTexture = textureLoader.load('skybox/skybox_back.png');
	var skyBackMaterial = new THREE.MeshBasicMaterial( { map: skyBackTexture, side: THREE.DoubleSide } );
	
	var skyLeftTexture = textureLoader.load('skybox/skybox_left.png');
	var skyLeftMaterial = new THREE.MeshBasicMaterial( { map: skyLeftTexture, side: THREE.DoubleSide } );	

	var skyRightTexture = textureLoader.load('skybox/skybox_right.png');
	var skyRightMaterial = new THREE.MeshBasicMaterial( { map: skyRightTexture, side: THREE.DoubleSide } );
	
    var cubeSize = 2000;
    
    // Top face
    var cube;
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyTopMaterial );
    cube.position.y = cubeSize/2;
    cube.rotation.x = -Math.PI / 2;
    window.scene.add( cube );

   

    // Front face
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyFrontMaterial );
    cube.position.z = cubeSize/2;
    window.scene.add( cube );

    // Left face
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyLeftMaterial  );
    cube.position.x = cubeSize/2;
    cube.rotation.y = -Math.PI/ 2;
	cube.rotation.z = Math.PI;	
    
    window.scene.add( cube );
	
 // Right face
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyRightMaterial );
    cube.position.x = -cubeSize/2;
    cube.rotation.y = Math.PI / 2;
    
    window.scene.add( cube );
    // Back face
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyBackMaterial );
    cube.position.z = -cubeSize/2;
    cube.rotation.y = Math.PI;
    window.scene.add( cube );

    // Bottom face
    cube = new THREE.Mesh(
        new THREE.PlaneGeometry( cubeSize, cubeSize ), skyBottomMaterial );
    cube.position.y = -cubeSize/2;
    cube.rotation.x = Math.PI / 2;
    window.scene.add( cube );

    
}






function fillScene() {
    // SCENE
    window.scene.fog = new THREE.Fog( 0x808080, 5000, 10000 );
    // LIGHTS
    var ambientLight = new THREE.AmbientLight( 0x555555 );
    var light = new THREE.DirectionalLight( 0xFFFFFF, 1.0 );
    light.position.set( 300, 400, 300 );

    var light2 = new THREE.DirectionalLight( 0xFFFFFF, 0.8 );
    light2.position.set( -300, 300, -300 );

    window.scene.add(ambientLight);
    window.scene.add(light);
    window.scene.add(light2);

    if (ground) {
        Coordinates.drawGround({size:1000});
    }
    if (gridX) {
        Coordinates.drawGrid({size:1000,scale:0.01});
    }
    if (gridY) {
        Coordinates.drawGrid({size:1000,scale:0.01, orientation:"y"});
    }
    if (gridZ) {
        Coordinates.drawGrid({size:1000,scale:0.01, orientation:"z"});
    }
    if (axes) {
        Coordinates.drawAllAxes({axisLength:300,axisRadius:2,axisTess:50});
    }
    createSupport();
}
//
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
    if ( effectController.newGridX !== gridX || effectController.newGridY !== gridY || effectController.newGridZ !== gridZ || effectController.newGround !== ground || effectController.newAxes !== axes)
    {
        gridX = effectController.newGridX;
        gridY = effectController.newGridY;
        gridZ = effectController.newGridZ;
        ground = effectController.newGround;
        axes = effectController.newAxes;

        fillScene();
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
    gui.add(effectController, "newGridX").name("Show XZ grid");
    gui.add( effectController, "newGridY" ).name("Show YZ grid");
    gui.add( effectController, "newGridZ" ).name("Show XY grid");
    gui.add( effectController, "newGround" ).name("Show ground");
    gui.add( effectController, "newAxes" ).name("Show axes");
}

try {
    init();	
    setupGui();
    addToDOM();
    animate();
} catch(e) {
    var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
    $('#container').append(errorReport+e);
}

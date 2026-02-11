import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from './../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
import {Coordinates} from './../lib/Coordinates.js';

var cameraControls;
var clock = new THREE.Clock();

//charger l'item 3D green_apple.glb
function drawApple() {
    var loader = new OBJLoader();
    loader.load( 'assets/green_apple.obj', function ( object ) {
        object.traverse( function ( child ) {
            if ( child instanceof THREE.Mesh ) {
                child.material.color.setHex(0x00ff00);
            }
        } );
        object.scale.set(10, 10, 10);
        object.position.set(0, 0, 0);
        window.scene.add( object );
    } );

}

function init() {
    var canvasWidth = 846;
    var canvasHeight = 494;
    var canvasRatio = canvasWidth / canvasHeight;
    // LIGHTS
     window.scene.add( new THREE.AmbientLight( 0x222222 ) );

    // RENDERER

    renderer = new THREE.WebGLRenderer( { antialias: true } );
    renderer.gammaInput = true;
    renderer.gammaOutput = true;
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.setClearColor( 0xFFFFFF, 1 );



    // CAMERA
    camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
    camera.position.set( -200, 200, -150 );
    // CONTROLS
    cameraControls = new OrbitControls( camera, renderer.domElement );
    cameraControls.target.set(0,0,0);

    drawApple();
}

function animate() {
    requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);
    renderer.render( window.scene, camera);
}

// Ajout du rendu à la page web
function addToDOM() {
    var container = document.getElementById("webGL");
    container.appendChild( renderer.domElement );
}


init();
animate();
addToDOM()


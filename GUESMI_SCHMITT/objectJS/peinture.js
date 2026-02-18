"use strict"

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {dat} from '../../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
var cameraControls, effectController;
var clock = new THREE.Clock();
var ground = true;
var light;

function fillScene() {
    const scene = window.scene;
    
    // Lumières : ambiance sombre + bougie
    const ambientLight = new THREE.AmbientLight(0xFFFFFF, 0.4);
    scene.add(ambientLight);

    
    // Matériaux
    const stoneMaterial = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide });
    const woodMaterial = new THREE.MeshLambertMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide });
    
    // Table
    const tableGeo = new THREE.BoxGeometry(12, 1, 8);
    const table = new THREE.Mesh(tableGeo, woodMaterial);
    table.position.set(0, -3, 0);
    scene.add(table);
    
    // Mur en pierre
    const wallGeo = new THREE.BoxGeometry(20, 16, 2);
    const wall = new THREE.Mesh(wallGeo, stoneMaterial);
    wall.position.set(0, 8, -6);
    scene.add(wall);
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
    renderer.setClearColor( 0x110011, 1 );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // CAMERA
    camera = new THREE.PerspectiveCamera( 45, canvasRatio, 1, 4000 );
    camera.position.set( -15, 10, 8 );

    // CONTROLS
    cameraControls = new OrbitControls( camera, renderer.domElement );
    cameraControls.target.set(0, 0, 0);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.05;
}

function animate() {
    requestAnimationFrame( animate );
    render();
}

function addToDOM() {
    var container = document.getElementById('webGL');
    var canvas = container.getElementsByTagName('canvas');
    if (canvas.length > 0) {
        container.removeChild(canvas[0]);
    }
    container.appendChild(renderer.domElement);
}

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);
    renderer.render( window.scene, camera );
}

try {
    init();
    fillScene();
    addToDOM();
    animate();
} catch(e) {
    var errorReport = document.getElementById('error-report');
    if (errorReport) {
        errorReport.innerHTML += "<li>" + e + "</li>";
    } else {
        console.error(e);
    }
}

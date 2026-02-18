"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { dat } from './lib/dat.gui.min.js';

var camera, renderer;
var windowScale;

window.scene = new THREE.Scene();
import { Coordinates } from './lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
var ambientLight, light;

function init() {
    var canvasWidth = 846;
    var canvasHeight = 494;
    var canvasRatio = canvasWidth / canvasHeight;

    // CAMERA

    camera = new THREE.PerspectiveCamera(45, canvasRatio, 1, 80000);
    camera.position.set(-300, 300, -1000);
    camera.lookAt(0, 0, 0);
    // LIGHTS

    ambientLight = new THREE.AmbientLight(0xFFFFFF);

    light = new THREE.DirectionalLight(0xFFFFFF, 0.7);
    light.position.set(-800, 900, 300);

    // RENDERER
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.setClearColor(0xAAAAAA, 1.0);

    renderer.gammaInput = true;
    renderer.gammaOutput = true;

    // CONTROLS
    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(0, 0, 0);

}

function createBall() {
    var material = new THREE.MeshLambertMaterial({ color: 0x80fc66 });
    var sphere = new THREE.Mesh(
        new THREE.SphereGeometry(400, 64, 32), material);
    return sphere;
}

function fillScene() {
    window.scene.fog = new THREE.Fog(0x808080, 2000, 4000);

    // LIGHTSfiole
    window.scene.add(ambientLight);
    window.scene.add(light);

    var ball = createBall();
    //window.scene.add(ball);

    // Charger un modèle STL (crâne.stl). Placez `crâne.stl` dans le même dossier que ce fichier.
    try {
        const loader = new STLLoader();
        loader.load(
            'crâne.stl',
            function(geometry) {
                // geometry est une BufferGeometry
                // créer un mesh avec un matériau simple
                try {
                    if (!geometry.hasAttribute('normal')) geometry.computeVertexNormals();
                } catch (e) {
                    // computeVertexNormals may not exist on some geometry types
                }
                const material = new THREE.MeshLambertMaterial({ color: 0xcccccc });
                const mesh = new THREE.Mesh(geometry, material);
                mesh.castShadow = true;
                mesh.receiveShadow = true;

                // Ajuster l'échelle/position si nécessaire
                mesh.scale.set(1, 1, 1);
                mesh.position.set(0, 0, 0);
                mesh.rotation.y = 0;

                window.scene.add(mesh);
                console.log('crâne.stl chargé et ajouté à la scène');
            },
            function(xhr) {
                if (xhr && xhr.lengthComputable) {
                    const percent = (xhr.loaded / xhr.total) * 100;
                    console.log('crâne.stl ' + Math.round(percent) + '% chargé');
                }
            },
            function(error) {
                console.error('Erreur lors du chargement de crâne.stl', error);
            }
        );
    } catch (e) {
        console.warn('STLLoader non disponible ou erreur lors du chargement :', e);
    }
}

function addToDOM() {
    var container = document.getElementById('webGL');
    var canvas = container.getElementsByTagName('canvas');
    if (canvas.length > 0) {
        container.removeChild(canvas[0]);
    }
    container.appendChild(renderer.domElement);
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

try {
    init();
    fillScene();
    addToDOM();
    animate();
} catch (e) {
    var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
    $('#container').append(errorReport + e);
}
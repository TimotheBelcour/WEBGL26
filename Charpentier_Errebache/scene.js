"use strict";

import * as THREE from 'three';

import { CubeTextureLoader } from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {Coordinates} from '../lib/Coordinates.js';
import {dat} from '../lib/dat.gui.min.js';

import { createTable } from './assets/objects/table/table.js';
import { createMainLight } from './assets/objects/light/light.js';
import { createOrange } from './assets/objects/orange/orange.js';
import { createBowl } from './assets/objects/bowl/bowl.js';
import { createJug } from './assets/objects/jug/jug.js';
import { createFlower } from './assets/objects/flower/flower.js';
import { createMirror } from './assets/objects/mirror/mirror.js';





/* ---------- Variables globales ---------- */

let scene;
let camera;
let renderer;
let cameraControls;
let raycaster;
let mouse;

let grid;
let axes;

let light;
let table;
let bowl;
let oranges = [];
let jug;
let flowers = [];
let flowerSprite;
let mirror;

let animatedOrange;
const orangePositions = [
    // devant
    new THREE.Vector3(4.0, 0.20, 2.0),
    // droite
    new THREE.Vector3(4.8, 0.20, 1.2),
    // derrière
    new THREE.Vector3(4.0, 0.20, 0.4),
    // gauche
    new THREE.Vector3(3.2, 0.20, 1.2)
];
const orangeRadius = 0.2;
let orangeTargetIndex = 0;
let isOrangeMoving = false;


const sceneContainer = document.getElementById("scene-container");




// Initialise la scène
function initScene() {
    scene = new THREE.Scene();
    
    const skybox = new THREE.CubeTextureLoader()
        .setPath('./assets/map/textures/')
        .load([
            'T_px.jpg',
            'T_nx.jpg',
            'T_py.jpg',
            'T_ny.jpg',
            'T_pz.jpg',
            'T_nz.jpg',
        ]);
    
        scene.background = skybox;
        scene.environment = skybox;
}




// Initialise le renderer
function initRenderer() {
    renderer = new THREE.WebGLRenderer({
        antialias: true
    });

    renderer.setSize(
        sceneContainer.clientWidth,
        sceneContainer.clientHeight
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    sceneContainer.appendChild(renderer.domElement);
}




// Initialise la caméra
function initCamera() {
    camera = new THREE.PerspectiveCamera(
        75,
        sceneContainer.clientWidth / sceneContainer.clientHeight,
        0.1,
        1000
    );

    camera.position.set(5.5, 1.4, 3.8);
}




// Initialise les contrôles de la caméra
function initCameraControls() {
    cameraControls = new OrbitControls(
        camera,
        renderer.domElement
    );

    cameraControls.target.set(5.5, 0, 0.5);

    cameraControls.update();
}




// Initialise le Raycaster
function initRaycaster() {

    raycaster = new THREE.Raycaster();

    mouse = new THREE.Vector2();

    window.addEventListener('click', onMouseClick);
}




// Place les repères (grille, axes)
function createHelpers() {
    
    grid = new THREE.GridHelper(20, 20);
    scene.add(grid);
    grid.visible = false;

    axes = new THREE.AxesHelper(20);
    scene.add(axes);
    axes.visible = false;
}




function animate() {

    requestAnimationFrame(animate);

    cameraControls.update();

    updateOrangeAnimation();

    renderer.render(scene, camera);
}




// Initialise le menu permettant de modifier la scène
function initGUI() {
    
    const gui = new dat.GUI();

    const settings = {

        lightIntensity: 3,

        fog: false,

        mirror: false,

        sprite: false,

        envMap: true,

        grid: false,

        axes: false,
    };

    gui.add(settings, 'lightIntensity', 0, 10)
        .name('Lumière portée')
        .onChange((value) => {
            light.intensity = value;
        });

    gui.add(settings, 'fog')
        .name('Brouillard')
        .onChange((enabled) => {
            if (enabled) {
                scene.fog = new THREE.Fog(
                    0x000000,
                    2,
                    8
                );
            } else {
                scene.fog = null;
            }
        });

    gui.add(settings, 'mirror')
        .name('Miroir')
        .onChange((enabled) => {
            mirror.visible = enabled;
        });

    gui.add(settings, 'sprite')
        .name('Fleurs : Sprite')
        .onChange((enabled) => {
            if (enabled) {
                
                for (let flower of flowers)
                    flower.visible = false;
                
                const texture = new THREE.TextureLoader().load(
                    './assets/objects/flower/T_flower_sprite.png'
                );

                const material = new THREE.SpriteMaterial({
                    map: texture,
                    transparent: true
                });

                flowerSprite = new THREE.Sprite(material);

                flowerSprite.position.set(4.5, 2, -1);
                flowerSprite.scale.set(0.9, 1.2, 1)

                scene.add(flowerSprite);
            
            } else {
                for (let flower of flowers)
                    flower.visible = true;

                flowerSprite.visible = false;
            }
        });

    gui.add(settings, 'envMap')
        .name('Environment Map')
        .onChange((enabled) => {
            if (enabled) {
                scene.environment = skybox;
            } else {
                scene.environment = null;
            }
        })
    
    gui.add(settings, 'grid')
        .name('Grille')
        .onChange((enabled) => {
            grid.visible = enabled;
        });

    gui.add(settings, 'axes')
        .name('Axes')
        .onChange((enabled) => {
            axes.visible = enabled;
        });
}




function init() {
    
    initScene();
    initRenderer();
    initCamera();
    initCameraControls();
    initGUI();
    initRaycaster();
    createHelpers();


    // Placement des objets


    light = createMainLight(
        { x: -10, y: 7, z: 3 },
        { x: 6, y: 0, z: 0 },
        3
    );

    scene.add(light);
    scene.add(light.target);


    table = createTable(
        { x: 0, y: -0.4, z: 0 },
        { x: 0, y: 0, z: 0 }
    );

    scene.add(table);


    createBowl(
        scene,
        { x: 4, y: 0.435, z: 1.2 },
        { x: 0, y: 0, z: 0 }
    );


    animatedOrange = createOrange({ x: 4.00, y: 0.20, z: 2.00 });

    scene.add(animatedOrange);


    oranges.push(createOrange({ x: 3.80, y: 0.65, z: 1.20 }));
    oranges.push(createOrange({ x: 4.20, y: 0.70, z: 1.10 }));
    oranges.push(createOrange({ x: 4.00, y: 0.72, z: 1.50 }));
    oranges.push(createOrange({ x: 3.65, y: 0.85, z: 1.50 }));
    oranges.push(createOrange({ x: 4.50, y: 0.90, z: 1.30 }));
    oranges.push(createOrange({ x: 4.25, y: 0.90, z: 1.60 }));
    oranges.push(createOrange({ x: 3.90, y: 0.75, z: 0.90 }));
    oranges.push(createOrange({ x: 4.20, y: 1.00, z: 1.10 }));
    oranges.push(createOrange({ x: 3.60, y: 0.80, z: 1.05 }));
    oranges.push(createOrange({ x: 4.25, y: 0.85, z: 0.80 }));
    oranges.push(createOrange({ x: 3.85, y: 1.00, z: 1.20 }));
    
    for ( let orange of oranges )
        scene.add(orange);


    createJug(
        scene,
        { x: 4.5, y: 0.3, z: -1 },
        { x: 0, y: 0, z: 0 }
    );


    flowers.push(createFlower( { x: 4.50, y: 0.55, z: -1.00 }, { x: 0, y: 20, z: 15 } ));
    flowers.push(createFlower( { x: 4.50, y: 0.50, z: -1.00 }, { x: 5, y: 30, z: 5 } ));
    flowers.push(createFlower( { x: 4.50, y: 0.35, z: -0.80 }, { x: -10, y: -45, z: 0 } ));
    flowers.push(createFlower( { x: 4.30, y: 0.45, z: -1.00 }, { x: -10, y: -20, z: -20 } ));
    flowers.push(createFlower( { x: 4.50, y: 0.45, z: -1.20 }, { x: 15, y: 0, z: -10 } ));
    flowers.push(createFlower( { x: 4.80, y: 0.25, z: -1.10 }, { x: 15, y: 0, z: 10 } ));
    flowers.push(createFlower( { x: 4.50, y: 0.30, z: -1.05 }, { x: 15, y: 25, z: -15 } ));
    flowers.push(createFlower( { x: 4.50, y: 0.55, z: -1.00 }, { x: -15, y: -15, z: -5 } ));
    flowers.push(createFlower( { x: 4.60, y: 0.25, z: -1.10 }, { x: -15, y: 35, z: 15 } ));
    
    for ( let flower of flowers )
        scene.add(flower);


    mirror = createMirror(
        { x: 6, y: 2.5, z: 0 },
        { x: 0, y: -90, z: 0 }
    );

    scene.add(mirror);
    mirror.visible = false;
}




init();

animate();




// Vérifie si le clic a été exécuté sur l'orange animée
function onMouseClick(event) {

    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;

    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObject(animatedOrange);

    if (intersects.length > 0 && !isOrangeMoving) {

        orangeTargetIndex++;

        if (orangeTargetIndex >= orangePositions.length)
            orangeTargetIndex = 0;

        isOrangeMoving = true;
    }
}




// Déplace l'orange vers la prochaine position et la fait rouler
function updateOrangeAnimation() {

    if (!isOrangeMoving)
        return;

    const target = orangePositions[orangeTargetIndex];

    const direction = new THREE.Vector3()
        .subVectors(target, animatedOrange.position);

    const distance = direction.length();

    direction.normalize();

    const speed = 0.005;

    const movement = Math.min(speed, distance);

    animatedOrange.position.add(
        direction.clone().multiplyScalar(movement)
    );

    const rotationAmount = movement / orangeRadius;

    const rotationAxis = new THREE.Vector3(
        direction.z,
        0,
        -direction.x
    ).normalize();

    animatedOrange.rotateOnWorldAxis(
        rotationAxis,
        rotationAmount
    );

    if (distance < 0.02) {

        animatedOrange.position.copy(target);

        isOrangeMoving = false;
    }
}




window.addEventListener('resize', () => {

    camera.aspect = sceneContainer.clientWidth / sceneContainer.clientHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        sceneContainer.clientWidth,
        sceneContainer.clientHeight
    );
});




const ambientLight = new THREE.AmbientLight(
    0xffffff,
    0.20
);

scene.add(ambientLight);
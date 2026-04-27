"use strict";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { addWall } from "./wall.js";
import { addTable } from "./table.js";
import { addTableProps } from "./props.js";
import { addCandleLight } from "./candle.js";
import { loadHelmet } from "./greathelm.js";
import { loadWineGlass } from "./wine_glass.js";

var camera, renderer;
let cameraControls;
const scene = new THREE.Scene();
const clock = new THREE.Clock();

function fillScene() {
    scene.background = new THREE.Color(0x1a130f);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xf9d8ae, 0.85);
    directionalLight.position.set(-5, 14, 10);
    scene.add(directionalLight);

    const stillLifeSpot = new THREE.SpotLight(0xffcf8f, 1.3, 28, Math.PI / 7, 0.35, 1.4);
    stillLifeSpot.position.set(-2.2, 12.5, 5.5);
    stillLifeSpot.target.position.set(-0.2, 5.25, -2.4);
    scene.add(stillLifeSpot);
    scene.add(stillLifeSpot.target);

    addWall(scene);
    addTable(scene);
    addTableProps(scene);

    addCandleLight(scene);
    loadHelmet(scene);
    loadWineGlass(scene);
}

function init() {
    const canvasWidth = 846;
    const canvasHeight = 494;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    camera = new THREE.PerspectiveCamera(45, canvasWidth / canvasHeight, 0.1, 2000);
    camera.position.set(-9.4, 8.1, 9.6);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(-0.2, 5.25, -2.35);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.06;

    window.addEventListener("resize", onWindowResize);
}

function onWindowResize() {
    const container = document.getElementById("webGL");
    if (!container) return;

    const width = container.clientWidth || 846;
    const height = Math.max(360, Math.round(width * 0.58));

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

function addToDOM() {
    const container = document.getElementById("webGL");
    if (!container) {
        throw new Error("Le conteneur #webGL est introuvable dans index.html");
    }

    const existingCanvas = container.querySelector("canvas");
    if (existingCanvas) {
        container.removeChild(existingCanvas);
    }

    container.appendChild(renderer.domElement);
    onWindowResize();
}

function render() {
    const delta = clock.getDelta();
    cameraControls.update(delta);
    renderer.render(scene, camera);
}

function animate() {
    requestAnimationFrame(animate);
    render();
}

try {
    init();
    fillScene();
    addToDOM();
    animate();
} catch(e) {
    console.error(e);
}

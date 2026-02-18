"use strict";
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

var camera, renderer, scene;
var cameraControls;
var clock = new THREE.Clock();

/* Alias lisibles */
var texLoader = new THREE.TextureLoader();
var texWood = texLoader.load('textures/wood.jpg');
texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
texWood.repeat.set(2, 2);

function matWood() { return new THREE.MeshPhongMaterial({ map: texWood }); }

function matBlack() { return new THREE.MeshPhongMaterial({ color: 0x111111 }); }

function matVideo(tex) {
    return new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
}

function init() {
    var W = window.innerWidth,
        H = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x1a1a2e, 1.0);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1a2e, 40, 120);

    camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 500);
    camera.position.set(0, 8, 60);
    camera.lookAt(0, 0, 0);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;

    window.addEventListener('resize', function() {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    });
}

function makePlane(w, h, mat, px, py, pz, rx, ry, rz) {
    var g = new THREE.PlaneGeometry(w, h);
    var m = new THREE.Mesh(g, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.receiveShadow = true;
    scene.add(m);
    return m;
}

function fillScene() {
    /* Lumière minimale pour afficher la table */
    var ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    var sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(10, 20, 10);
    sun.castShadow = true;
    scene.add(sun);

    // Sol en bois (référence pour placer la table)
    makePlane(40, 60, matWood(), 0, -2, 0, -Math.PI / 2, 0, 0);
}

function animate() {
    window.requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();

    cameraControls.update(delta);

    renderer.render(scene, camera);
}

init();
fillScene();
animate();
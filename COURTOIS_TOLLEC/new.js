"use strict";
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
var camera, renderer, scene;
var cameraControls;
var clock = new THREE.Clock();

var videoFiles = [
'textures/fire.mp4',
'textures/jukebox.mp4',
'textures/saturdayNightFever.mp4',
'textures/window.mp4',
'textures/window2.mp4'
];
var width  = [480, 508, 500, 278, 400];
var height = [360, 694, 272, 402, 320];
/* Tableau des VideoTexture créées dans la boucle for */
var videoTextures = [];

for (var i = 0; i < videoFiles.length; i++) {
var video = document.createElement('video');
video.src        = videoFiles[i];
video.width      = width[i];
video.height     = height[i];
video.loop       = true;
video.muted      = true;
video.autoplay   = true;
video.playsInline = true;
video.play();

var tex = new THREE.VideoTexture(video);
tex.minFilter = THREE.LinearFilter;
tex.magFilter = THREE.LinearFilter;
tex.format    = THREE.RGBFormat;
videoTextures.push(tex);

}
/* Alias lisibles */
var texFire    = videoTextures[0];   
var texJukebox = videoTextures[1];   
var texTV      = videoTextures[2];   
var texWin1    = videoTextures[3];   
var texWin2    = videoTextures[4];   
var texLoader = new THREE.TextureLoader();
var texWood   = texLoader.load('textures/wood.jpg');
texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
texWood.repeat.set(2, 2);

function matWood()  { return new THREE.MeshPhongMaterial({ map: texWood }); }
function matBlack() { return new THREE.MeshPhongMaterial({ color: 0x111111 }); }
function matVideo(tex) {
return new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
}
function init() {
var W = window.innerWidth, H = window.innerHeight;

renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(W, H);
renderer.setClearColor(0x1a1a2e, 1.0);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
scene  = new THREE.Scene();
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
    camera.updateProjectionMatri;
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
function makeBow(h, d, mat, px, py, pz) {
var g = new THREE.BoxGeometry(w, h, d);
var m = new THREE.Mesh(g, mat);
m.position.set(px, py, pz);
m.castShadow    = true;
m.receiveShadow = true;
scene.add(m);
return m;
}

function fillScene() {
/* LUMIÈRES */
var ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);

var sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(10, 20, 10);
sun.castShadow = true;
scene.add(sun);
var pointFire = new THREE.PointLight(0xff6633, 2.0, 12);
pointFire.position.set(-14, 3, 0);
scene.add(pointFire);
var pointJuke = new THREE.PointLight(0xaa44ff, 1.5, 12);
pointJuke.position.set(-4, 3, 0);
scene.add(pointJuke);
var pointTV = new THREE.PointLight(0x4488ff, 1.5, 12);
pointTV.position.set(6, 3, 0);
scene.add(pointTV);

// Sol
makePlane(40, 60, matWood(), 0, -2, 0,  -Math.PI/2, 0, 0);
// Mur arrière
makePlane(40, 20, matWood(), 0, 8, -10,  0, 0, 0);
// Mur gauche
makePlane(60, 20, matWood(), -20, 8, 0,  0,  Math.PI/2, 0);
// Mur droit
makePlane(60, 20, matWood(), 20, 8, 0,   0, -Math.PI/2, 0);
// Plafond
makePlane(40, 60, matWood(), 0, 18, 0,   Math.PI/2, 0, 0);


// petit carré dans la chambre
makePlane(8, 10, matWood(), -10, 3, -6,  0, 0, 0);
// Mur gauche
makePlane(4, 10, matWood(), -14, 3, -8,  0,  -Math.PI/2, 0);
// Mur droit
makePlane(4, 10, matWood(), -6, 3, -8,   0, Math.PI/2, 0);
// Plafond
makePlane(8, 4, matWood(), -10, 8, -8,   -Math.PI/2, 0, 0);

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
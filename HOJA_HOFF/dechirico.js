"use strict";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

var camera, renderer, cameraControls, clock = new THREE.Clock();
window.scene = new THREE.Scene();

const textureLoader = new THREE.TextureLoader();

// Textures STATUE avec NORMAL MAP
const statueTexture = textureLoader.load("textures/statue.jpg", (tex) => {
  tex.flipY = false;
  console.log("✅ Statue texture");
});

// Textures MUR SANS NORMAL MAP
const wallTexture = textureLoader.load("textures/muret.jpg", (tex) => {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(40, 2);
  console.log("✅ Mur texture chargée");
});

function drawStatue() {
    const mtlLoader = new MTLLoader();
    mtlLoader.setPath('textures/');
    mtlLoader.load('UndeadStatue.mtl', function (materials) {
        materials.preload();
        const objLoader = new OBJLoader();
        objLoader.setMaterials(materials);
        objLoader.setPath('');
        objLoader.load('UndeadStatue.obj', function (object) {
            const textureLoader = new THREE.TextureLoader();
            const normalMap = textureLoader.load('textures/statue_normal.png');
            object.traverse(function (child) {
                if (child instanceof THREE.Mesh) {
                    child.geometry.computeVertexNormals();
                    child.material.normalMap = normalMap;
                    child.material.shininess = 10;
                }
            });
            object.scale.set(0.5, 0.5, 0.5);
            object.position.set(30, 0, 80);
            object.rotation.y = Math.PI;
            object.receiveShadow = true;
            object.castShadow = true;
            
            window.scene.add(object);
            console.log("✅ Statue chargée avec MTLLoader + normalMap!");
        });
    });
}

function drawHouse(x, y, z, longeur, largeur, hauteur) {
  const box = new THREE.BoxGeometry(longeur, hauteur, largeur);
  const material = new THREE.MeshLambertMaterial({ color: 0xF0E4C5 });
  const house = new THREE.Mesh(box, material);
  house.position.set(x, y + hauteur/2, z);
  house.receiveShadow = true;
  house.add(drawRoof(longeur, largeur, hauteur));
  window.scene.add(house);
}

function drawRoof(longeur, largeur, hauteur) {
  const geometry = new THREE.ConeGeometry(longeur/2, hauteur/2, 4);
  const material = new THREE.MeshLambertMaterial({ color: 0xC08805 });
  const roof = new THREE.Mesh(geometry, material);
  roof.position.y = hauteur/2;
  roof.rotation.y = Math.PI / 4;
  roof.receiveShadow = true;
  roof.castShadow = true;
  return roof;
}

function drawLowWall() {
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(400, 10, 5),
    new THREE.MeshLambertMaterial({ 
      map: wallTexture  // ✅ SANS normalMap
    })
  );
  wall.position.set(0, 5, 0);
  wall.receiveShadow = true;
  window.scene.add(wall);
}

function drawPlatform() {
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(400, 2, 400),
    new THREE.MeshLambertMaterial({ color: 0xc08805 })
  );
  platform.position.set(0, -1, 0);
  platform.receiveShadow = true;
  window.scene.add(platform);
}

function addSkyboxPlaceholder() {
  const urls = [
    "textures/skybox/px.png", "textures/skybox/nx.png",
    "textures/skybox/py.png", "textures/skybox/ny.png",
    "textures/skybox/pz.png", "textures/skybox/nz.png"
  ];
  window.scene.background = new THREE.CubeTextureLoader().load(urls);
}

function init() {
  const canvasWidth = 846, canvasHeight = 494, canvasRatio = canvasWidth / canvasHeight;
  
  window.scene.add(new THREE.AmbientLight(0xcccccc, 0.4));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
  dirLight.position.set(100, 200, 100);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = dirLight.shadow.mapSize.height = 2048;
  window.scene.add(dirLight);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(canvasWidth, canvasHeight);
  renderer.shadowMap.enabled = renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xaaaaaa, 1);

  camera = new THREE.PerspectiveCamera(45, canvasRatio, 1, 4000);
  camera.position.set(0, 30, 240);
  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 0, 0);

  addSkyboxPlaceholder();
}

function animate() { requestAnimationFrame(animate); render(); }
function render() {
  cameraControls.update(clock.getDelta());
  renderer.render(window.scene, camera);
}

function addToDOM() {
  document.getElementById("webGL").appendChild(renderer.domElement);
}

init();
drawPlatform();
drawHouse(0, 50, 0, 50, 20, 14);
drawLowWall();
drawStatue();
animate();
addToDOM();

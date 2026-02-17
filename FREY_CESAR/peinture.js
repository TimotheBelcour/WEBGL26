"use strict";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Coordinates } from "../lib/Coordinates.js";

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
var cameraControls;
var clock = new THREE.Clock();
var light;

function fillScene() {
  window.scene.fog = new THREE.Fog(0xaaaaaa, 2000, 4000);

  // Lumières
  // Ambiant un peu plus clair pour l'intérieur + hemisphere pour lumière diffuse
  window.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  var hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
  window.scene.add(hemi);

  // Lumière directionnelle principale
  light = new THREE.DirectionalLight(0xffffff, 1.0);
  light.position.set(5, 10, 5);
  light.target.position.set(0, 10, 0);
  window.scene.add(light);
  window.scene.add(light.target);

  var textureLoader = new THREE.TextureLoader();

  //Plancher
  var floorTexture = textureLoader.load("textures/texture_sol.jpg");
  floorTexture.encoding = THREE.sRGBEncoding;
  floorTexture.wrapS = THREE.RepeatWrapping;
  floorTexture.wrapT = THREE.RepeatWrapping;
  floorTexture.repeat.set(1, 1);
  var floorMaterial = new THREE.MeshLambertMaterial({
    map: floorTexture,
    side: THREE.DoubleSide,
  });

  var floorGeometry = new THREE.PlaneGeometry(500, 500);
  var floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
  floorMesh.position.set(0, 0, 0);
  floorMesh.rotation.x = -Math.PI / 2;
  window.scene.add(floorMesh);
}

function init() {
  var canvasWidth = 846;
  var canvasHeight = 494;

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(canvasWidth, canvasHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0xaaaaaa, 1.0);

  camera = new THREE.PerspectiveCamera(35, canvasWidth / canvasHeight, 1, 4000);
  camera.position.set(-30, 10, -50);

  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(10, 10, 0);
}

function drawHelpers() {
  Coordinates.drawGround({ size: 10000 });
  Coordinates.drawGrid({ size: 10000, scale: 0.01 });
}

function addToDOM() {
  var container = document.getElementById("webGL");
  var canvas = container.getElementsByTagName("canvas");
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
  drawHelpers();
  addToDOM();
  animate();
} catch (e) {
  var errorReport =
    "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
  $("#webGL").append(errorReport + e);
}

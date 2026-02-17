"use strict";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Coordinates } from "../lib/Coordinates.js";
import { dat } from "../lib/dat.gui.min.js";

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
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
  floorTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  floorTexture.wrapS = THREE.RepeatWrapping;
  floorTexture.wrapT = THREE.RepeatWrapping;
  floorTexture.repeat.set(1, 1);
  var floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTexture,
    side: THREE.DoubleSide,
  });

  var floorGeometry = new THREE.PlaneGeometry(500, 500);
  var floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
  floorMesh.position.set(0, 0, 0);
  floorMesh.rotation.x = -Math.PI / 2;
  window.scene.add(floorMesh);


  //Table
  var tableTexture = textureLoader.load("textures/texture_table.png");
  tableTexture.encoding = THREE.sRGBEncoding;
  tableTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tableTexture.wrapS = THREE.RepeatWrapping;
  tableTexture.wrapT = THREE.RepeatWrapping;
  tableTexture.repeat.set(1, 1);
  var tableMaterial = new THREE.MeshStandardMaterial({
    map: tableTexture,
    side: THREE.DoubleSide,
  });
  var tableGeometry = new THREE.BoxGeometry(200, 300, 10);
  var tableMesh = new THREE.Mesh(tableGeometry, tableMaterial);
  tableMesh.position.set(0, 100, 0);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.rotation.z = Math.PI / 2;
  window.scene.add(tableMesh);

  //pieds de table
  var legGeometry = new THREE.BoxGeometry(15, 100, 15);
  var legMaterial = new THREE.MeshStandardMaterial({ color: 0x654321 });
  var legMesh1 = new THREE.Mesh(legGeometry, legMaterial);
  legMesh1.position.set(-130, 50, -75);
  window.scene.add(legMesh1);

  var legMesh2 = new THREE.Mesh(legGeometry, legMaterial);
  legMesh2.position.set(130, 50, -75);
  window.scene.add(legMesh2);
  var legMesh3 = new THREE.Mesh(legGeometry, legMaterial);
  legMesh3.position.set(-130, 50, 75);
  window.scene.add(legMesh3);
  var legMesh4 = new THREE.Mesh(legGeometry, legMaterial);
  legMesh4.position.set(130, 50, 75);
  window.scene.add(legMesh4);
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
  camera.position.set(0, 300, -700);

  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(10, 10, 0);
}

function drawHelpers() {
  Coordinates.drawGround({ size: 10000 });
  Coordinates.drawGrid({ size: 10000, scale: 0.01 });

  if (ground) {
    Coordinates.drawGround({ size: 10000 });
  }
  if (gridX) {
    Coordinates.drawGrid({ size: 10000, scale: 0.01 });
  }
  if (gridY) {
    Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "y" });
  }
  if (gridZ) {
    Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "z" });
  }
  if (axes) {
    Coordinates.drawAllAxes({ axisLength: 200, axisRadius: 1, axisTess: 50 });
  }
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

  if (
    effectController.newGridX !== gridX ||
    effectController.newGridY !== gridY ||
    effectController.newGridZ !== gridZ ||
    effectController.newGround !== ground ||
    effectController.newAxes !== axes
  ) {
    gridX = effectController.newGridX;
    gridY = effectController.newGridY;
    gridZ = effectController.newGridZ;
    ground = effectController.newGround;
    axes = effectController.newAxes;

    fillScene();
    drawHelpers();
  }

  renderer.render(window.scene, camera);
}

function setupGui() {
  effectController = {
    newGridX: gridX,
    newGridY: gridY,
    newGridZ: gridZ,
    newGround: ground,
    newAxes: axes,
  };

  var gui = new dat.GUI();
  gui.add(effectController, "newGridX").name("Show XZ grid");
  gui.add(effectController, "newGridY").name("Show YZ grid");
  gui.add(effectController, "newGridZ").name("Show XY grid");
  gui.add(effectController, "newGround").name("Show ground");
  gui.add(effectController, "newAxes").name("Show axes");
}

try {
  init();
  setupGui();
  fillScene();
  drawHelpers();
  addToDOM();
  animate();
} catch (e) {
  var errorReport =
    "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
  $("#webGL").append(errorReport + e);
}

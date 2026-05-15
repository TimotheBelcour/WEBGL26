import * as THREE from "three";

import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { dat } from "./../lib/dat.gui.min.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import * as TWEEN from "https://cdn.jsdelivr.net/npm/@tweenjs/tween.js@21/dist/tween.esm.js";

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
import { Coordinates } from "./../lib/Coordinates.js";

var cameraControls;
var timer = new THREE.Timer();
//variables
var tablewidth;
var tableheight;
var tabledepht;
var footwidht;
var footheight;
var footdepht;
const table = new THREE.Group();

// Variables pour les contrôles
var spotLight;
var ambientLight;
var mirrorObject;
var cloudsVisible = true;

//charger l'item 3D green_apple.obj
function drawApple() {
  const objLoader = new OBJLoader();
  objLoader.load("assets/apple/green_apple.obj", function (object) {
    const cubeTextureLoader = new THREE.CubeTextureLoader();
    const envMap = cubeTextureLoader.load([
      "assets/skybox/interstellar_ft.png",
      "assets/skybox/interstellar_bk.png",
      "assets/skybox/interstellar_up.png",
      "assets/skybox/interstellar_dn.png",
      "assets/skybox/interstellar_rt.png",
      "assets/skybox/interstellar_lf.png",
    ]);
    const textureLoader = new THREE.TextureLoader();
    const appleTexture = textureLoader.load("assets/apple/texture_0.png");

    object.traverse(function (child) {
      if (child instanceof THREE.Mesh) {
        // Fusionner les sommets identiques
        child.geometry = mergeVertices(child.geometry);
        // Recalculer les normales pour un lissage smooth
        child.geometry.computeVertexNormals();
        child.material = new THREE.MeshPhongMaterial({
          color: 0xffffff,
          envMap: envMap,
          reflectivity: 0.5,
          shininess: 100,
          map: appleTexture,
        });
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    object.scale.set(5, 5, 5);
    object.rotation.x -= (90 * Math.PI) / 180;
    object.name = "apple";
    scene.add(object);
    const box = new THREE.Box3().setFromObject(object);
    const center = box.getCenter(new THREE.Vector3());
    object.position.sub(center);
  });
}

//construire une table pour la poser sur la pomme
function drawTable() {
  //base de la table (pivot de rotation centré ici)
  tablewidth = 13;
  tableheight = 1;
  tabledepht = 20;
  const geotablebase = new THREE.BoxGeometry(
    tablewidth,
    tableheight,
    tabledepht,
  );
  const materialtablebase = new THREE.MeshPhongMaterial({ color: 0x784700 });
  const tablebase = new THREE.Mesh(geotablebase, materialtablebase);
  tablebase.position.set(0, 0, 0); // Positionner la planche au centre (pivot)

  //pied de la table
  footwidht = 1;
  footheight = 25;
  footdepht = 1;
  const geotablefoot = new THREE.BoxGeometry(footwidht, footheight, footdepht);
  const materialtablefoot = new THREE.MeshPhongMaterial({ color: 0x000000 });

  const foot1 = new THREE.Mesh(geotablefoot, materialtablefoot);
  foot1.position.set(tablewidth / 2 - 1, -footheight / 2, tabledepht / 2 - 1);

  const foot2 = new THREE.Mesh(geotablefoot, materialtablefoot);
  foot2.position.set(tablewidth / 2 - 1, -footheight / 2, -tabledepht / 2 + 1);

  const foot3 = new THREE.Mesh(geotablefoot, materialtablefoot);
  foot3.position.set(-tablewidth / 2 + 1, -footheight / 2, -tabledepht / 2 + 1);

  const foot4 = new THREE.Mesh(geotablefoot, materialtablefoot);
  foot4.position.set(-tablewidth / 2 + 1, -footheight / 2, tabledepht / 2 - 1);

  const loader = new OBJLoader();

  loader.load("assets/table/draps.obj", function (object) {
    object.traverse((child) => {
      if (child.isMesh) {
        // Recalculer les normales pour que la lumière fonctionne
        child.geometry.computeVertexNormals();

        // Remplacer le matériau
        child.material = new THREE.MeshLambertMaterial({
          color: 0xffffff,
          side: THREE.DoubleSide, // très important pour un drap fin

        });
      }
    });

    object.position.set(0, -5, 0);
    object.scale.set(0.6, 0.6, 0.6);
    table.name = "table";
    table.add(object);
  });

  table.add(tablebase, foot1, foot2, foot3, foot4);

  scene.add(table);

  // MIRROR REFLECTOR
  const mirrorGeometry = new THREE.PlaneGeometry(30, 30);
  mirrorObject = new Reflector(mirrorGeometry, {
    clipBias: 0.003,
    textureWidth: window.innerWidth * window.devicePixelRatio,
    textureHeight: window.innerHeight * window.devicePixelRatio,
    color: 0x889999,
  });
  mirrorObject.position.y = -15;
  mirrorObject.rotation.x = -Math.PI / 2.2;
  window.scene.add(mirrorObject);

  //position, scale et rotation
  table.position.set(0, 25, 5);
  table.rotation.y = (100 * Math.PI) / 180;
  table.rotation.z = (13 * Math.PI) / 180;
  table.traverse(function (child) {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function drawClouds() {
  // Charger les 3 textures une seule fois
  var textureLoader = new THREE.TextureLoader();
  var cloudTextures = [
    textureLoader.load("assets/clouds/clouds1.png"),
    textureLoader.load("assets/clouds/clouds2.png"),
  ];

  // Couleurs disponibles pour les nuages
  var colors = ["#a7bbc0", "#debf97", "#e3ddc7"];

  for (var i = 0; i < 2000; i++) {
    // Sélectionner aléatoirement une texture pré-chargée pour ce sprite
    var randomCloudIndex = Math.floor(Math.random() * cloudTextures.length);

    // Sélectionner aléatoirement une couleur pour ce sprite
    var randomColorIndex = Math.floor(Math.random() * colors.length);
    var material = new THREE.SpriteMaterial({
      map: cloudTextures[randomCloudIndex],
    });
    material.color.setStyle(colors[randomColorIndex]);

    var particles = new THREE.Sprite(material);
    var vertex = new THREE.Vector3();

    vertex.x = 2000 * Math.random() - 1000;
    vertex.y = 2000 * Math.random() - 1000;
    vertex.z = 2000 * Math.random() - 1000;

    particles.scale.set(35, 35, 35);
    particles.position.x = vertex.x;
    particles.position.y = vertex.y;
    particles.position.z = vertex.z;
    window.scene.add(particles);
  }
}

function fillScene() {
  // LIGHTS
  ambientLight = new THREE.AmbientLight(0x666666);
  window.scene.add(ambientLight);

  spotLight = new THREE.SpotLight(0xffffff, 1e7);
  spotLight.position.set(-1300, 700, 1240);
  spotLight.target.position.set(0, 0, 0);

  window.scene.add(spotLight);

  //shadows
  renderer.shadowMap.enabled = true;
  spotLight.castShadow = true;
  spotLight.shadow.mapSize.width = 1024; //largeur de la map
  spotLight.shadow.mapSize.height = 1024; //hauteur de la map
  spotLight.shadow.camera.near = 0.5; // dimension near du Z-buffer
  spotLight.shadow.camera.far = 5000; // dimension far du Z-buffer
  spotLight.shadow.camera.fov = 120; // augmenter le champ de vue du shadow camera
  //Create a helper for the shadow camera (optional)
  // var helper = new THREE.CameraHelper(light.shadow.camera);
  // scene.add(helper);

  // FOG
  window.scene.fog = new THREE.Fog(0x1a1a1a, 800, 2500);

  // Skybox dans assets/skybox/ avec les 6 faces du cube
  var cubeLoader = new THREE.CubeTextureLoader().setPath("assets/skybox/");
  cubeLoader.load(
    [
      "interstellar_ft.png",
      "interstellar_bk.png",
      "interstellar_up.png",
      "interstellar_dn.png",
      "interstellar_rt.png",
      "interstellar_lf.png",
    ],
    function (cubeTex) {
      window.scene.background = cubeTex;
      console.log("Cube skybox loaded");
    },
  );

  drawApple();
  drawTable();
  drawClouds();
}

function init() {
  var canvasWidth = 846;
  var canvasHeight = 600;
  var canvasRatio = canvasWidth / canvasHeight;

  // RENDERER
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.gammaInput = true;
  renderer.gammaOutput = true;
  renderer.setSize(canvasWidth, canvasHeight);
  renderer.setClearColor(0x1a1a1a, 1);

  // CAMERA
  camera = new THREE.PerspectiveCamera(45, canvasRatio, 1, 4000);
  camera.position.set(0, 15, 100);
  // CONTROLS
  cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 0, 0);
}
function setupGUI() {
  var gui = new dat.GUI();

  // Button to set camera to 0, 15, 100 position
  var cameraFolder = gui.addFolder("Camera");
  cameraFolder
    .add(
      {
        reset: function () {
          camera.position.set(0, 15, 100);
        },
      },
      "reset",
    )
    .name("Reset Position");

  //rotate the apple and the table 360 degrees on the z axis
  var appleFolder = gui.addFolder("Animation");
  appleFolder
    .add(
      {
        rotate: function () {
          var apple = window.scene.getObjectByName("apple");
          var table = window.scene.getObjectByName("table");
          if (apple && table) {
            new TWEEN.Tween(apple.rotation)
              .to({ z: apple.rotation.z + 2 * Math.PI }, 2000)
              .easing(TWEEN.Easing.Quadratic.InOut)
              .start();
            new TWEEN.Tween(table.rotation)
              .to({ y: table.rotation.y + 2 * Math.PI }, 2000)
              .easing(TWEEN.Easing.Quadratic.InOut)
              .start();
          }
        },
      },
      "rotate",
    )
    .name("Twist");

  //augmente la hauteur des pieds de la table
  //slider to scale the apple from 0.1 to 10
  appleFolder
    .add(
      {
        grow: 1,
      },
      "grow",
      1,
      10,
    )
    .onChange(function (value) {
      var table = window.scene.getObjectByName("table");
      if (table) {
        table.position.y = 25 + value;
      }
    });

  // Dossier pour les effets visuels
  var effectsFolder = gui.addFolder("Effets");

  // Contrôle du brouillard (fog)
  effectsFolder
    .add(
      {
        fogEnabled: true,
      },
      "fogEnabled",
    )
    .name("Brouillard")
    .onChange(function (value) {
      window.scene.fog = value ? new THREE.Fog(0x1a1a1a, 800, 2500) : null;
    });

  // Contrôle de la lumière ambiante
  effectsFolder
    .add(ambientLight, "intensity", 0, 2)
    .name("Lumière ambiante")
    .step(0.1);

  // Contrôle de la lumière directionnelle (spotLight)
  effectsFolder
    .add(spotLight, "intensity", 0, 1e7)
    .name("Intensité spot");

  // Contrôle du miroir
  effectsFolder
    .add(
      {
        mirrorVisible: true,
      },
      "mirrorVisible",
    )
    .name("Miroir")
    .onChange(function (value) {
      mirrorObject.visible = value;
    });

  // Contrôle de la visibilité des nuages
  effectsFolder
    .add(
      {
        cloudsVisible: true,
      },
      "cloudsVisible",
    )
    .name("Nuages")
    .onChange(function (value) {
      window.scene.children.forEach(function (child) {
        if (child instanceof THREE.Sprite) {
          child.visible = value;
        }
      });
    });
}

function animate() {
  requestAnimationFrame(animate);
  render();
}

function render() {
  var delta = timer.getDelta();
  cameraControls.update(delta);
  TWEEN.update();
  renderer.render(window.scene, camera);
}

// Ajout du rendu à la page web
function addToDOM() {
  var container = document.getElementById("webGL");
  container.appendChild(renderer.domElement);
}

init();
fillScene();
setupGUI();
animate();
addToDOM();
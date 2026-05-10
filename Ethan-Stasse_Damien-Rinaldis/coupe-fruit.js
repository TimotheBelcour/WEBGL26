"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {dat} from '../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
var ground = true;
var light; 

window.scene = new THREE.Scene();
import {Coordinates} from '../lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();
var noixtableGroup = new THREE.Group();
var troisraisinGroup = new THREE.Group();
var raisinGroup = new THREE.Group();
var pommetableGroup = new THREE.Group();
var mirrorGroup = new THREE.Group();
window.scene.add(noixtableGroup);
window.scene.add(troisraisinGroup);
window.scene.add(raisinGroup);
window.scene.add(pommetableGroup);
window.scene.add(mirrorGroup);


function fillScene() {
    // LIGHTS
    window.scene.add( new THREE.AmbientLight( 0x999999 ) );

    light = new THREE.DirectionalLight( 0xFFFFFF, 0.9 );
    light.position.set( 1300, 700, -240 );
    light.castShadow = true;                                   
    light.shadow.mapSize.width  = 2048;   
    light.shadow.mapSize.height = 2048;                    
    light.shadow.camera.near   = 100;
    light.shadow.camera.far    = 4000;
    light.shadow.camera.left   = -600;
    light.shadow.camera.right  =  600;
    light.shadow.camera.top    =  600;
    light.shadow.camera.bottom = -600;
    window.scene.add( light );

    var Textureloader = new THREE.TextureLoader();

    var cubeLoader = new THREE.CubeTextureLoader().setPath('assets/skybox/');
    cubeLoader.load(
    ["px.png", "nx.png", "py.png", "ny.png", "pz.png", "nz.png"],
    function(cubeTex){
        window.scene.background = cubeTex;
        console.log('Cube skybox loaded');
        }
    
    );


    drawTable();
    drawWall();   
    drawfloor();  
    drawNoix();
    drawRaisin();
    drawTige();
    drawPomme();
    drawMirror();
    drawVase();
    noixtableGroup.position.set(0, 0, 0);
    troisraisinGroup.position.set(0, 0, 0);
    raisinGroup.position.set(0, 0, 0);
    pommetableGroup.position.set(0, 0, 0);
    mirrorGroup.position.set(0, 0, 0);
    
	
}

function drawTable() {

    var tableGroup = new THREE.Group();
    window.scene.add(tableGroup);

    // Texture et matériau de la table en bois
    var Textureloader = new THREE.TextureLoader();
    var TableTexture = Textureloader.load('./assets/wood.jpg');
    var material = new THREE.MeshPhongMaterial({ map: TableTexture });

    // Surface de la table
    var table = new THREE.Mesh(new THREE.BoxGeometry(600, 30, 600), material);
    table.position.set(0, 205, 500);
    table.receiveShadow = true;
    tableGroup.add(table);

    // Pieds de la table (4 positions)
    var legPositions = [[-280,40,220],[280,40,220],[-280,40,780],[280,40,780]];
    legPositions.forEach(pos => {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(40, 300, 40), material);
        leg.position.set(...pos);
        tableGroup.add(leg);
    });

}


function drawWall(){

    var Textureloader = new THREE.TextureLoader();
    var WallTexture= Textureloader.load('./assets/Wall.png');
    var Wall = new THREE.BoxGeometry(2000, 1500, 50);
    var WallMaterial = new THREE.MeshPhongMaterial({ map: WallTexture });
    var wall = new THREE.Mesh(Wall, WallMaterial);
    wall.position.set(0, 640, 150);
    window.scene.add(wall);


}

function drawfloor(){

    var Textureloader = new THREE.TextureLoader();
    var FloorTexture= Textureloader.load('./assets/Wall.png');
    var Floor = new THREE.BoxGeometry(2000, 50, 2000);
    var FloorMaterial = new THREE.MeshPhongMaterial({ map: FloorTexture });
    var floor = new THREE.Mesh(Floor, FloorMaterial);
    floor.position.set(0, -135, 1125);
    window.scene.add(floor);

}

function drawNoix(){

    var Textureloader = new THREE.TextureLoader();
    var normalMap = Textureloader.load('./assets/normal_walnut.png');
    var NoixTexture= Textureloader.load('./assets/walnut.jpg');
    var NoixMaterial = new THREE.MeshPhongMaterial({ normalMap: normalMap, map: NoixTexture, flatShading: false });
    var NoixGeom = new THREE.SphereGeometry( 5, 64, 64 );
    NoixGeom.computeVertexNormals();

    //les noix sur la table
  var NoixData = [
    {pos: [100, 230, 580],  rot: [0.0, 0.0, -0.6] },
    { pos: [120, 230, 550],  rot: [0.0, 0.8, -0.6] },
    { pos: [80,  230, 550],  rot: [0.0, -0.5, -0.4] },
  ];

  NoixData.forEach(({ pos, rot }) => {
    var noix = new THREE.Mesh(NoixGeom, NoixMaterial);
    noix.scale.set(2.5, 2.2, 2);
    noix.position.set(...pos);
    noix.rotation.set(...rot); 
    noix.castShadow = true;
    noix.receiveShadow = true;
    noixtableGroup.add(noix);
  });

}

function drawRaisin(){

     var Textureloader = new THREE.TextureLoader();
    var RaisinTexture= Textureloader.load('./assets/peau_fruit.jpg');
    var RaisinMaterial = new THREE.MeshPhongMaterial({ map: RaisinTexture, flatShading: false, shininess: 20, specular: 0xffffff });
    var RaisinGeom = new THREE.SphereGeometry( 4, 64, 64 );
    RaisinGeom.computeVertexNormals();

  var RaisinData = [
      { pos: [135, 228, 515], rot: [0.2,  0.5,  0.0] },//fait
      { pos: [170, 228, 525], rot: [0.0,  0.2,  -0.7] },//fait
      { pos: [185, 228, 550], rot: [0.0,  2.15,  0.7] }, //fait
  ];

  RaisinData.forEach(({ pos, rot }) => {
    var raisin = new THREE.Mesh(RaisinGeom, RaisinMaterial);
    raisin.scale.set(2.2, 2, 2);
    raisin.position.set(...pos);
    raisin.rotation.set(...rot);   
    raisin.castShadow    = true;
    raisin.receiveShadow = true;
    troisraisinGroup.add(raisin);
  });

  var RaisinData = [
    { pos: [-20, 228, 565], rot: [0.5,  0.3,  1.5] }
  ];

  RaisinData.forEach(({ pos, rot }) => {
    var raisin = new THREE.Mesh(RaisinGeom, RaisinMaterial);
    raisin.scale.set(2.2, 2, 2);
    raisin.position.set(...pos);
    raisin.rotation.set(...rot);   
    raisin.castShadow    = true;
    raisin.receiveShadow = true;
    raisinGroup.add(raisin);
  });

}

function drawTige() {
  // Créer tige pour les 3 raisins sur la table
    // Créer la courbe de la tige principale
    var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(185, 230, 550),
        new THREE.Vector3(175, 240, 545),
        new THREE.Vector3(140, 245, 515),
        new THREE.Vector3(135, 247, 508),
        new THREE.Vector3(120, 260, 508),
        new THREE.Vector3(118, 270, 508),
        new THREE.Vector3(112, 275, 508),
        new THREE.Vector3(100, 275, 518),
    ]);

    // Créer la tige principale
    var geometry = new THREE.TubeGeometry(curve,100,1.5,32,false);// segments(plus y en a plus les courbe sont douce), rayon, nombre de cotés, true=les extrémité se rejoigne
    var Textureloader = new THREE.TextureLoader();
    var TigeTexture= Textureloader.load('./assets/walnut.jpg');
    var material = new THREE.MeshPhongMaterial({         
      map: TigeTexture,
      shininess: 10,
      specular: 0x222222,
      side: THREE.DoubleSide,
  });
    var tige = new THREE.Mesh(geometry, material);
    tige.frustumCulled = false;  
    tige.castShadow    = true;
    tige.receiveShadow = true;
    troisraisinGroup.add(tige);

    var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(157, 243.8, 531),
        new THREE.Vector3(160, 240, 525),
        new THREE.Vector3(170, 230, 525),
    ]);
    var geometry = new THREE.TubeGeometry(curve,100,1.3,32,false);
    var tige = new THREE.Mesh(geometry, material);
    tige.frustumCulled = false;  
    tige.castShadow    = true;
    tige.receiveShadow = true;
    troisraisinGroup.add(tige);

    var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(135, 247, 508),
        new THREE.Vector3(125, 243, 517),
        new THREE.Vector3(135, 230, 515),
    ]);
    var geometry = new THREE.TubeGeometry(curve,100,1.3,32,false);
    var tige = new THREE.Mesh(geometry, material);
    tige.frustumCulled = false;  
    tige.castShadow    = true;
    tige.receiveShadow = true;
    troisraisinGroup.add(tige);

    //tige raisin seul
    var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-20, 228, 565),
        new THREE.Vector3(-32, 233, 560),
    ]);
    var geometry = new THREE.TubeGeometry(curve,100,1.5,32,false);
    var tige = new THREE.Mesh(geometry, material);
    tige.frustumCulled = false;  
    tige.castShadow    = true;
    tige.receiveShadow = true;
    raisinGroup.add(tige);


    //tige de la pomme
    var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(90, 243, 500),
        new THREE.Vector3(75, 270, 500),
    ]);
    var geometry = new THREE.TubeGeometry(curve,100,1.5,32,false);
    var tige = new THREE.Mesh(geometry, material);
    tige.frustumCulled = false;  
    tige.castShadow    = true;
    tige.receiveShadow = true;
    pommetableGroup.add(tige);
 

}

function drawPomme() {

  var Textureloader = new THREE.TextureLoader();
  var PommeTexture= Textureloader.load('./assets/peau_fruit.jpg');
  var PommeMaterial = new THREE.MeshPhongMaterial({ 
    map: PommeTexture, 
    flatShading: false, 
    color: 0x88ffaa, 
    shininess: 20, 
    emissive: 0x112211,
    specular: 0xffffff 
  });
  var PommeGeom = new THREE.SphereGeometry( 5, 64, 64 );
  PommeGeom.computeVertexNormals();

  var pomme = new THREE.Mesh(PommeGeom, PommeMaterial);
  pomme.scale.set(5, 4.7, 4.7);
  pomme.position.set(90, 243, 500);
  pomme.rotation.set(0.0, 0.0, -0.6); 
  pomme.castShadow = true;
  pomme.receiveShadow = true;
  pommetableGroup.add(pomme);

}

function drawMirror(){

  const mirrorGeometry = new THREE.PlaneGeometry(400, 100);
  const mirror = new Reflector(mirrorGeometry, {
      clipBias: 0.003,
      textureWidth: window.innerWidth * window.devicePixelRatio,
      textureHeight: window.innerHeight * window.devicePixelRatio,
  });
  
  // Positionnement
  mirror.position.set(0, 350, 300);
  mirror.castShadow = true;
  mirror.receiveShadow = true;
  mirrorGroup.add(mirror);
  window.scene.add(mirrorGroup);

  var Textureloader = new THREE.TextureLoader();
  var TableTexture = Textureloader.load('./assets/wood.jpg');
  var material = new THREE.MeshPhongMaterial({ map: TableTexture });

  //porte miroir
  var legPositions = [[-195,319,284],[195,319,284]];
  legPositions.forEach(pos => {
    var leg = new THREE.Mesh(new THREE.BoxGeometry(20, 200, 20), material);
    leg.position.set(...pos);
    leg.castShadow = true;
    leg.receiveShadow = true;
    mirrorGroup.add(leg);
  });

  var dossier = new THREE.Mesh(new THREE.BoxGeometry(400, 140, 30), material);
  dossier.position.set(0, 350, 284);
  dossier.castShadow = true;
  dossier.receiveShadow = true;
  mirrorGroup.add(dossier);

}

function drawVase(){ // A remplacer par le vase en dessous, mais ça fait le job pour l'instant

  var vase = new THREE.CylinderGeometry( 50, 50, 100, 32 );
  var material = new THREE.MeshPhongMaterial( {color: 0x00ff00} );
  var mesh = new THREE.Mesh( vase, material );
  mesh.position.set(0, 250, 500);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  window.scene.add( mesh );



}

/*
function drawVase(){
    
// ── Tazza ─────────────────────────────────────────────────────────────────────
const tazza = new THREE.Group();
scene.add(tazza);


  PROPORTIONS (all in scene units):
    Bowl diameter  ≈ 5.2   (radius 2.6)
    Base diameter  ≈ 2.8   (radius 1.4)  → ~54% of bowl  ✓
    Total height   ≈ 3.0
    Stem thinnest  ≈ 0.18 radius


// ── BASE — tiered stepped foot ────────────────────────────────────────────────
const base = lathe([
  [0.00, 0.00],
  [0.00, 1.30],

  [0.04, 1.36],
  [0.10, 1.40],
  [0.16, 1.38],

  [0.26, 1.34],
  [0.30, 1.30],

  [0.30, 1.10],

  [0.38, 1.08],
  [0.44, 1.04],
  [0.48, 0.98],

  [0.48, 0.82],

  [0.54, 0.78],
  [0.62, 0.68],
  [0.72, 0.54],
  [0.82, 0.42],
  [0.88, 0.34],
]);
tazza.add(base);

const footBand = lathe([
  [0.10, 1.38],
  [0.28, 1.38],
  [0.28, 1.44],
  [0.10, 1.44],
], 120, blueMat);
tazza.add(footBand);

// ── STEM — narrow neck with central knuckle ───────────────────────────────────
const stem = lathe([
  [0.88, 0.34],  // base junction

  [0.96, 0.26],
  [1.04, 0.20],
  [1.12, 0.16],
  [1.18, 0.14],  // thinnest — lower neck

  [1.26, 0.16],
  [1.34, 0.22],
  [1.60, 0.78],  // knuckle peak
  [1.76, 0.96],
  [1.52, 0.50],
  [1.58, 0.15],  // thinnest — upper neck

  [1.76, 1.00],
  [1.86, 1.32],
  [1.99, 1.00],
  [1.94, 0.42],  // bowl junction
]);
tazza.add(stem);

// ── BOWL — wide oblate shallow coupe ─────────────────────────────────────────
const bowl = lathe([
  [1.94, 0.42],

  [1.92, 0.70],
  [1.90, 1.10],
  [1.90, 1.50],
  [1.91, 1.90],
  [1.94, 2.10],
  [1.98, 2.28],
  [2.04, 2.42],
  [2.12, 2.52],

  [2.20, 2.58],
  [2.28, 2.61],
  [2.34, 2.60],
  [2.38, 2.56],
  [2.40, 2.50],
  [2.38, 2.44],
  [2.34, 2.40],

  [2.30, 2.36],
  [2.20, 2.32],
  [2.06, 2.26],
  [1.98, 2.18],
  [1.96, 2.00],
  [1.95, 1.60],
  [1.95, 1.20],
  [1.96, 0.80],
  [1.97, 0.50],
  [1.98, 0.20],
  [1.98, 0.00],
]);
tazza.add(bowl);

const rimBand = lathe([
  [2.22, 2.52],
  [2.40, 2.52],
  [2.40, 2.58],
  [2.22, 2.58],
], 120, blueMat);
tazza.add(rimBand);

const bowlFloorBand = lathe([
  [1.92, 0.90],
  [1.92, 1.40],
  [1.96, 1.40],
  [1.96, 0.90],
], 120, blueMat);
tazza.add(bowlFloorBand);

// ── Orbit controls (manual) ───────────────────────────────────────────────────
let drag = false, prevX = 0, prevY = 0;
let rotY = 0, rotX = 0.12;

const onDown = (x, y) => { drag = true; prevX = x; prevY = y; };
const onUp   = ()      => { drag = false; };
const onMove = (x, y)  => {
  if (!drag) return;
  rotY += (x - prevX) * 0.012;
  rotX += (y - prevY) * 0.006;
  rotX = Math.max(-0.4, Math.min(0.9, rotX));
  prevX = x; prevY = y;
};







}*/

function init() {

	var canvasRatio = 846 / 494;

	// RENDERER
	renderer = new THREE.WebGLRenderer( { antialias: true } );
  renderer.shadowMap.enabled = true;                       
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;        
	renderer.gammaInput = true;
	renderer.gammaOutput = true;
	//renderer.setSize(canvasWidth, canvasHeight);
	renderer.setClearColor( 0x999999, 1.0 );

	// CAMERA
	camera = new THREE.PerspectiveCamera( 30, canvasRatio, 1, 10000 );
	//camera.position.set( -170, 170, 40 );
	// CONTROLS
	cameraControls = new OrbitControls(camera, renderer.domElement);
	//cameraControls.target.set(0,50,0);
	camera.position.set(0, 500, 1500);
	cameraControls.target.set(0, 43, -8);

 
  
    // Limiter les contrôles de caméra
    cameraControls.enablePan = false;
    cameraControls.maxPolarAngle = Math.PI / 2.3;
    cameraControls.minPolarAngle = Math.PI / 4;
    cameraControls.minAzimuthAngle = -0.2;
    cameraControls.maxAzimuthAngle = 0.2;
    cameraControls.minDistance = 1000;
    cameraControls.maxDistance = 2000;
  
    window.addEventListener('resize', resizeRendererToDisplaySize);
}

function addToDOM() {
	var container = document.getElementById('webGL');
	var canvas = container.getElementsByTagName('canvas');
	if (canvas.length>0) {
		container.removeChild(canvas[0]);
	}
	container.appendChild( renderer.domElement );
  resizeRendererToDisplaySize()
}

function animate() {
	window.requestAnimationFrame(animate);
	render();
}

function render() {
	var delta = clock.getDelta();
	cameraControls.update(delta);
  updateLight();

	renderer.render(window.scene, camera);
}

function drawHelpers() {

}

function updateLight() {
    if (!light || !effectController) return;

    var distance = 1000;
    var azRad  = effectController.azimuth  * Math.PI / 180;
    var altRad = effectController.altitude * Math.PI / 180;

    light.position.set(
        distance * Math.cos(altRad) * Math.sin(azRad),
        distance * Math.sin(altRad),
        distance * Math.cos(altRad) * Math.cos(azRad)
    );
    light.intensity = effectController.intensiteLumiere;
}

function setupGui() {

    var defaultLight = {
        intensiteLumiere: 0.9,
        azimuth: 90,
        altitude: 45,
    };

    var gui;
    var ctrlIntensity, ctrlAzimuth, ctrlAltitude;

    effectController = {
        intensiteLumiere: defaultLight.intensiteLumiere,
        azimuth:   defaultLight.azimuth,
        altitude:  defaultLight.altitude,
        ombres: true,
        pommeVisible: true,
        raisinsVisible: true,
        noixVisible: true,
        miroirVisible: true,
        resetLumiere: function() {
          effectController.intensiteLumiere = defaultLight.intensiteLumiere;
          effectController.azimuth          = defaultLight.azimuth;
          effectController.altitude         = defaultLight.altitude; 
          ctrlIntensity.updateDisplay();
          ctrlAzimuth.updateDisplay();
          ctrlAltitude.updateDisplay();
          updateLight();                  
        }
    };

    var guiContainer = document.getElementById('guiPanel');
    gui = new dat.GUI({ autoPlace: false, width: 300 });
    if (guiContainer) {
        guiContainer.appendChild(gui.domElement);
    }

    var cameraFolder = gui.addFolder('Camera');


    var lumiereFolder = gui.addFolder('Lumiere');
    lumiereFolder.add(effectController, 'resetLumiere').name('Reset lumiere');
    ctrlIntensity = lumiereFolder.add(effectController, 'intensiteLumiere', 0.0, 10.0).name('Intensite').onChange(function(val) {
        window.scene.children.forEach(function(obj) {
            if (obj.isDirectionalLight) obj.intensity = val;
        });
    });
    ctrlAzimuth = lumiereFolder.add(effectController, 'azimuth', -180, 180).name('Azimuth').onChange(function(val) {
        light.position.x = Math.sin(val * Math.PI / 180) * 1000;
        light.position.z = Math.cos(val * Math.PI / 180) * 1000;
    });
    ctrlAltitude = lumiereFolder.add(effectController, 'altitude', -90, 90).name('Altitude').onChange(function(val) {
        light.position.y = Math.sin(val * Math.PI / 180) * 1000;
    });
    lumiereFolder.add(effectController, 'ombres').name('Ombres').onChange(function(val) {
        light.castShadow = val;
    });
    lumiereFolder.open();

    var objetsFolder = gui.addFolder('Objets');
    objetsFolder.add(effectController, 'pommeVisible').name('Pomme').onChange(function(val) {
        pommetableGroup.visible = val;
    });
    objetsFolder.add(effectController, 'raisinsVisible').name('Raisins').onChange(function(val) {
        troisraisinGroup.visible = val;
        raisinGroup.visible = val;
    });
    objetsFolder.add(effectController, 'noixVisible').name('Noix').onChange(function(val) {
        noixtableGroup.visible = val;
    });
    objetsFolder.add(effectController, 'miroirVisible').name('Miroir').onChange(function(val) {
        mirrorGroup.visible = val;
    });
    objetsFolder.open();

    var effetsFolder = gui.addFolder('Effets');
}


function resizeRendererToDisplaySize() {
    if (!renderer || !camera) {
        return;
    }

    var container = document.getElementById('webGL');
    if (!container) {
        return;
    }

    var width = Math.max(320, container.clientWidth || 846);
    var height = Math.max(420, container.clientHeight || 494);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

try {
	init();
	fillScene();
	setupGui();
	drawHelpers();
	addToDOM();
	animate();
} catch(e) {
	var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
	$('#container').append(errorReport+e);
}

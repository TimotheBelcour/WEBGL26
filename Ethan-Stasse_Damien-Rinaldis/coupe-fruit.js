"use strict";
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import {dat} from '../lib/dat.gui.min.js';

var camera, renderer;
var windowScale;
var ground = true;
var light;

window.scene = new THREE.Scene();
import {Coordinates} from '../lib/Coordinates.js';
var cameraControls, effectController;
var clock = new THREE.Clock();

var noixtableGroup   = new THREE.Group();
var troisraisinGroup = new THREE.Group();
var raisinGroup      = new THREE.Group();
var pommetableGroup  = new THREE.Group();
var mirrorGroup      = new THREE.Group();
var tazzaGroup       = new THREE.Group();

window.scene.add(noixtableGroup);
window.scene.add(troisraisinGroup);
window.scene.add(raisinGroup);
window.scene.add(pommetableGroup);
window.scene.add(mirrorGroup);

var paintFilterActive = false;
var paintCanvas, paintCtx;

var TABLE_TOP = 220;

function fillScene() {
    window.scene.fog = new THREE.Fog(0xf0e8d8, 2000, 5000);

    window.scene.add( new THREE.AmbientLight( 0xfff5e0, 0.35 ) );

    light = new THREE.DirectionalLight( 0xfff8e8, 2.13 );
    light.position.set( 1300, 700, 600 );
    light.target.position.set( 200, 200, 500 );
    light.castShadow = true;
    light.shadow.mapSize.width  = 4096;
    light.shadow.mapSize.height = 4096;
    light.shadow.camera.near   = 100;
    light.shadow.camera.far    = 6000;
    light.shadow.camera.left   = -1500;
    light.shadow.camera.right  =  1500;
    light.shadow.camera.top    =  1500;
    light.shadow.camera.bottom = -1500;
    light.shadow.bias = -0.0005;
    window.scene.add( light );
    window.scene.add( light.target );

    var fillLight = new THREE.DirectionalLight( 0xd0e8ff, 0.4 );
    fillLight.position.set( -800, 400, 500 );
    window.scene.add( fillLight );

    // Reflet soleil sur mur du fond
    var sunReflect = new THREE.PointLight( 0xffcc66, 1.5, 1200 );
    sunReflect.position.set( 900, 450, 180 );
    window.scene.add( sunReflect );

    var cubeLoader = new THREE.CubeTextureLoader().setPath('assets/skybox/');
    cubeLoader.load(
        ["px.png", "nx.png", "py.png", "ny.png", "pz.png", "nz.png"],
        function(cubeTex){ window.scene.background = cubeTex; }
    );

    try {
        var cubeRenderTarget = new THREE.WebGLCubeRenderTarget(64);
        window.envCamera = new THREE.CubeCamera(1, 5000, cubeRenderTarget);
        window.envCamera.position.set(200, 300, 500);
        window.scene.add(window.envCamera);
    } catch(e) {
        window.envCamera = null;
    }

    drawTable();
    drawWall();
    drawfloor();
    drawMirror();
    drawDustWindow();
    drawCanvas(); 
    drawVase();
    drawKitzune();
    drawSprites();

    noixtableGroup.position.set(0, 0, 0);
    troisraisinGroup.position.set(0, 0, 0);
    raisinGroup.position.set(0, 0, 0);
    pommetableGroup.position.set(0, 0, 0);
    mirrorGroup.position.set(0, 0, 0);
}

function drawTable() {
    var tableGroup = new THREE.Group();
    window.scene.add(tableGroup);
    var Textureloader = new THREE.TextureLoader();

    var specCanvas = document.createElement('canvas');
    specCanvas.width = 256; specCanvas.height = 256;
    var specCtx = specCanvas.getContext('2d');
    specCtx.fillStyle = '#222222';
    specCtx.fillRect(0, 0, 256, 256);
    for (var si = 0; si < 40; si++) {
        specCtx.strokeStyle = 'rgba(180,160,120,' + (0.1 + Math.random()*0.15) + ')';
        specCtx.lineWidth = 1 + Math.random() * 2;
        var sy = Math.random() * 256;
        specCtx.beginPath();
        specCtx.moveTo(0, sy);
        specCtx.bezierCurveTo(64, sy+(Math.random()-0.5)*20, 192, sy+(Math.random()-0.5)*20, 256, sy+(Math.random()-0.5)*15);
        specCtx.stroke();
    }
    var specTex = new THREE.CanvasTexture(specCanvas);

    var material = new THREE.MeshPhongMaterial({
        map: Textureloader.load('./assets/wood.jpg'),
        specularMap: specTex,
        shininess: 45,
        specular: 0x886644,
    });

    var table = new THREE.Mesh(new THREE.BoxGeometry(1050, 30, 600), material);
    table.position.set(375, 205, 500);
    table.receiveShadow = true;
    table.castShadow = true;
    tableGroup.add(table);

    [[-90, 17, 240],[860, 17, 240],[-90, 17, 760],[860, 17, 760]].forEach(pos => {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(40, 345, 40), material);
        leg.position.set(...pos);
        leg.castShadow = true;
        leg.receiveShadow = true;
        tableGroup.add(leg);
    });
}

function drawWall(){
    var Textureloader = new THREE.TextureLoader();

    var normCanvas = document.createElement('canvas');
    normCanvas.width = 256; normCanvas.height = 256;
    var normCtx = normCanvas.getContext('2d');
    normCtx.fillStyle = '#8080ff';
    normCtx.fillRect(0, 0, 256, 256);
    for (var ni = 0; ni < 200; ni++) {
        var nx = Math.random()*256, ny = Math.random()*256;
        var nr = 3 + Math.random()*8;
        var ng = normCtx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        ng.addColorStop(0, 'rgba(160,160,255,0.4)');
        ng.addColorStop(1, 'rgba(128,128,255,0)');
        normCtx.fillStyle = ng;
        normCtx.fillRect(nx-nr, ny-nr, nr*2, nr*2);
    }
    var wallNormalTex = new THREE.CanvasTexture(normCanvas);
    wallNormalTex.wrapS = THREE.RepeatWrapping;
    wallNormalTex.wrapT = THREE.RepeatWrapping;
    wallNormalTex.repeat.set(4, 4);

    // Mur du fond : shininess élevé + specular chaud pour le reflet soleil
    var matWallBack = new THREE.MeshPhongMaterial({
        map: Textureloader.load('./assets/Wall.png'),
        normalMap: wallNormalTex,
        normalScale: new THREE.Vector2(0.5, 0.5),
        shininess: 45,
        specular: 0xffddaa,
    });

    var matWall = new THREE.MeshPhongMaterial({
        map: Textureloader.load('./assets/Wall.png'),
        normalMap: wallNormalTex,
        normalScale: new THREE.Vector2(0.5, 0.5),
        shininess: 8,
    });

    var matWindow = new THREE.MeshPhongMaterial({ color: 0x88ccff, transparent: true, opacity: 0.25, shininess: 120, specular: 0xffffff, reflectivity: 0.8 });
    var matFrame = new THREE.MeshPhongMaterial({ color: 0xffffff });

    // Mur du fond — matériau brillant pour reflet soleil
    var wallBack = new THREE.Mesh(new THREE.BoxGeometry(1800, 1200, 50), matWallBack);
    wallBack.position.set(400, 450, 150);
    wallBack.castShadow = true;
    wallBack.receiveShadow = true;
    window.scene.add(wallBack);

    var wallLeft = new THREE.Mesh(new THREE.BoxGeometry(50, 1200, 1500), matWall);
    wallLeft.position.set(-500, 450, 900);
    wallLeft.castShadow = true;
    wallLeft.receiveShadow = true;
    window.scene.add(wallLeft);

    var wallRightBot = new THREE.Mesh(new THREE.BoxGeometry(50, 360, 1500), matWall);
    wallRightBot.position.set(1300, 22, 900);
    wallRightBot.castShadow = true;
    wallRightBot.receiveShadow = true;
    window.scene.add(wallRightBot);

    var wallRightTop = new THREE.Mesh(new THREE.BoxGeometry(50, 250, 1500), matWall);
    wallRightTop.position.set(1300, 925, 900);
    wallRightTop.castShadow = true;
    wallRightTop.receiveShadow = true;
    window.scene.add(wallRightTop);

    var wallRightL = new THREE.Mesh(new THREE.BoxGeometry(50, 600, 400), matWall);
    wallRightL.position.set(1300, 500, 350);
    wallRightL.castShadow = true;
    wallRightL.receiveShadow = true;
    window.scene.add(wallRightL);

    var wallRightR = new THREE.Mesh(new THREE.BoxGeometry(50, 600, 300), matWall);
    wallRightR.position.set(1300, 500, 1500);
    wallRightR.castShadow = true;
    wallRightR.receiveShadow = true;
    window.scene.add(wallRightR);

    var glass = new THREE.Mesh(new THREE.BoxGeometry(10, 600, 800), matWindow);
    glass.position.set(1295, 500, 950);
    glass.castShadow = true;
    glass.receiveShadow = true;
    window.scene.add(glass);

    var frameTop = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 820), matFrame);
    frameTop.position.set(1290, 800, 950);
    frameTop.castShadow = true; frameTop.receiveShadow = true;
    window.scene.add(frameTop);

    var frameBot = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 820), matFrame);
    frameBot.position.set(1290, 200, 950);
    frameBot.castShadow = true; frameBot.receiveShadow = true;
    window.scene.add(frameBot);

    var frameLeft = new THREE.Mesh(new THREE.BoxGeometry(20, 620, 20), matFrame);
    frameLeft.position.set(1290, 500, 550);
    frameLeft.castShadow = true; frameLeft.receiveShadow = true;
    window.scene.add(frameLeft);

    var frameRight = new THREE.Mesh(new THREE.BoxGeometry(20, 620, 20), matFrame);
    frameRight.position.set(1290, 500, 1350);
    frameRight.castShadow = true; frameRight.receiveShadow = true;
    window.scene.add(frameRight);
}

function drawfloor(){
    var canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    var ctx = canvas.getContext('2d');
    var tileSize = 64;
    var cols = canvas.width / tileSize;
    var rows = canvas.height / tileSize;

    for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
            var x = c * tileSize;
            var y = r * tileSize;
            var v = 200 + Math.floor(Math.sin(c * 3.7 + r * 2.1) * 15);
            ctx.fillStyle = 'rgb(' + v + ',' + (v-18) + ',' + (v-35) + ')';
            ctx.fillRect(x, y, tileSize, tileSize);
            ctx.fillStyle = 'rgba(' + (v-20) + ',' + (v-38) + ',' + (v-52) + ',0.5)';
            var m = 10;
            ctx.fillRect(x + m, y + m, tileSize - m*2, tileSize - m*2);
            ctx.strokeStyle = 'rgba(110, 88, 65, 0.9)';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
            ctx.fillStyle = 'rgba(' + (v-35) + ',' + (v-50) + ',' + (v-65) + ',0.7)';
            var cx2 = x + tileSize/2;
            var cy2 = y + tileSize/2;
            var s = 7;
            ctx.beginPath();
            ctx.moveTo(cx2, cy2 - s);
            ctx.lineTo(cx2 + s, cy2);
            ctx.lineTo(cx2, cy2 + s);
            ctx.lineTo(cx2 - s, cy2);
            ctx.closePath();
            ctx.fill();
        }
    }

    var floorTex = new THREE.CanvasTexture(canvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(6, 5);

    var matFloor = new THREE.MeshPhongMaterial({ map: floorTex, shininess: 60, specular: 0x998877 });
    var floor = new THREE.Mesh(new THREE.BoxGeometry(1800, 50, 1500), matFloor);
    floor.position.set(400, -155, 900);
    floor.receiveShadow = true;
    floor.castShadow = true;
    window.scene.add(floor);
}



function drawMirror(){
    const mirror = new Reflector(new THREE.PlaneGeometry(400, 500), {
        clipBias: 0.003,
        textureWidth:  window.innerWidth  * window.devicePixelRatio,
        textureHeight: window.innerHeight * window.devicePixelRatio,
    });
    mirror.position.set(-474, 350, 600);
    mirror.rotation.y = Math.PI / 2;
    mirrorGroup.add(mirror);
    window.scene.add(mirrorGroup);
}

function drawVase() {
    var loader = new GLTFLoader();
    loader.load(
        './assets/vase_fruit.glb',
        function(gltf) {
            var model = gltf.scene;
            var box3 = new THREE.Box3().setFromObject(model);
            var size = new THREE.Vector3();
            box3.getSize(size);
            var scale = 200 / size.y;
            model.scale.setScalar(scale);
            box3.setFromObject(model);
            var center = new THREE.Vector3();
            box3.getCenter(center);
            model.position.x = -center.x + 200;
            model.position.y = 220 - box3.min.y;
            model.position.z = 500 - center.z;
            model.rotation.y = -Math.PI / 2;

            var FRUITS_TABLE_PARTS = ['tripo_part_6','tripo_part_16','tripo_part_19','tripo_part_20'];
            window.vaseAndFruitsMeshes = [];
            window.fruitsTableMeshes   = [];

            model.traverse(function(child) {
                if (!child.isMesh) return;
                child.castShadow    = true;
                child.receiveShadow = true;
                var partName = '';
                var node = child;
                while (node) {
                    if (node.name && node.name.indexOf('tripo_part') !== -1) {
                        partName = node.name; break;
                    }
                    node = node.parent;
                }
                if (FRUITS_TABLE_PARTS.indexOf(partName) !== -1) {
                    window.fruitsTableMeshes.push(child);
                } else {
                    window.vaseAndFruitsMeshes.push(child);
                }
            });

            window.scene.add(model);
            tazzaGroup = model;
        },
        function(xhr) {
            if (xhr.total) console.log('GLB : ' + Math.round(xhr.loaded/xhr.total*100) + '%');
        },
        function(err) { console.error('Erreur GLB :', err); }
    );
}

function drawKitzune() {
    var dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

    var loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        './assets/kitzune_-_Copy.glb',
        function(gltf) {
            var model = gltf.scene;

            // Mise à l'échelle : chat ~100 unités de hauteur
            var box3 = new THREE.Box3().setFromObject(model);
            var size = new THREE.Vector3();
            box3.getSize(size);
            var scale = 100 / size.y;
            model.scale.setScalar(scale);

            // Repositionner après scale
            box3.setFromObject(model);
            var center = new THREE.Vector3();
            box3.getCenter(center);

            // Positionné contre le mur du fond (z~175), au sol
            model.position.x = -center.x + 50;   // centre de la scène en X
            model.position.y = -130 - box3.min.y;  // posé sur le sol
            model.position.z = -center.z + 220;    // contre le mur du fond

            // Même rotation que le vase
            model.rotation.y = -Math.PI / 2;

            model.traverse(function(child) {
                if (!child.isMesh) return;
                child.castShadow    = true;
                child.receiveShadow = true;
            });

            window.scene.add(model);
            window.kitzuneModel = model;
        },
        function(xhr) {
            if (xhr.total) console.log('Kitzune : ' + Math.round(xhr.loaded/xhr.total*100) + '%');
        },
        function(err) { console.error('Erreur Kitzune GLB :', err); }
    );
}

function initPaintFilter() {
    const container = document.getElementById('webGL');

    paintCanvas = document.createElement('canvas');
    paintCanvas.style.position = 'absolute';
    paintCanvas.style.top = '0';
    paintCanvas.style.left = '0';
    paintCanvas.style.width = '100%';
    paintCanvas.style.height = '100%';
    paintCanvas.style.pointerEvents = 'none';
    paintCanvas.style.zIndex = '10';
    paintCanvas.style.display = 'none'; // caché par défaut, activé par la checkbox GUI

    container.appendChild(paintCanvas);
    paintCtx = paintCanvas.getContext('2d');

    function resize() {
        const rect = container.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;

        paintCanvas.width = rect.width * dpr;
        paintCanvas.height = rect.height * dpr;

        paintCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);
}

function applyPaintFilter() {
    if (!paintCanvas) return;
    var container = document.getElementById('webGL');
    var w = container.clientWidth;
    var h = container.clientHeight;

    paintCanvas.width  = w;
    paintCanvas.height = h;

    paintCtx.clearRect(0, 0, w, h);

    paintCtx.globalAlpha = 0.18;
    paintCtx.fillStyle = '#c8a870';
    paintCtx.fillRect(0, 0, w, h);

    paintCtx.globalAlpha = 0.12;
    var grainColors = ['#c8b48a','#b09068','#d4c090','#a08858','#e0cc96','#887050'];
    for (var i = 0; i < 25000; i++) {
        paintCtx.fillStyle = grainColors[i % grainColors.length];
        paintCtx.fillRect(Math.random()*w, Math.random()*h, Math.random()*2.2, Math.random()*2.2);
    }

    var brushColors = ['#9a7a50','#b09060','#7a5830','#c0a070','#605028','#a08858'];
    paintCtx.globalAlpha = 0.09;
    for (var i = 0; i < 3000; i++) {
        var x = Math.random()*w, y = Math.random()*h;
        var ang = 0.5 + (Math.random()-0.5)*1.2;
        var len = 10 + Math.random()*35;
        paintCtx.strokeStyle = brushColors[Math.floor(Math.random()*brushColors.length)];
        paintCtx.lineWidth = 0.8 + Math.random()*3.0;
        paintCtx.lineCap = 'round';
        paintCtx.beginPath();
        paintCtx.moveTo(x, y);
        paintCtx.lineTo(x+Math.cos(ang)*len, y+Math.sin(ang)*len);
        paintCtx.stroke();
    }

    paintCtx.globalAlpha = 0.06;
    paintCtx.strokeStyle = '#3a2810';
    for (var k = 0; k < 80; k++) {
        var x = Math.random()*w, y = Math.random()*h;
        var len2 = 20+Math.random()*60;
        var ang2 = Math.random()*Math.PI*2;
        paintCtx.lineWidth = 0.4+Math.random()*0.6;
        paintCtx.beginPath();
        paintCtx.moveTo(x, y);
        paintCtx.quadraticCurveTo(
            x+Math.cos(ang2+0.5)*len2*0.5,
            y+Math.sin(ang2+0.5)*len2*0.5,
            x+Math.cos(ang2)*len2,
            y+Math.sin(ang2)*len2
        );
        paintCtx.stroke();
    }

    var vig = paintCtx.createRadialGradient(w*0.5, h*0.48, h*0.18, w*0.5, h*0.5, h*0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.55,'rgba(15,8,2,0.10)');
    vig.addColorStop(1, 'rgba(20,10,2,0.72)');
    paintCtx.globalAlpha = 1.0;
    paintCtx.fillStyle = vig;
    paintCtx.fillRect(0, 0, w, h);
}

function disablePaintFilter() {
    if (!paintCanvas || !paintCtx) return;
    paintCtx.clearRect(0, 0, paintCanvas.width, paintCanvas.height);
    paintCanvas.style.display = 'none';
}



function init() {
    var canvasRatio = 846 / 494;
    renderer = new THREE.WebGLRenderer( { antialias: true } );
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.gammaInput = true;
    renderer.gammaOutput = true;
    renderer.setClearColor( 0x999999, 1.0 );

    camera = new THREE.PerspectiveCamera( 30, canvasRatio, 1, 10000 );
    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(250, 350, 500);
    camera.position.set(200, 390, 1150);
    // Caméra lockée par défaut (mode tableau)
    cameraControls.enablePan = false;
    cameraControls.minAzimuthAngle = -0.2;
    cameraControls.maxAzimuthAngle =  0.2;
    cameraControls.minPolarAngle   = Math.PI / 4;
    cameraControls.maxPolarAngle   = Math.PI / 2.3;
    cameraControls.minDistance = 200;
    cameraControls.maxDistance = 4000;
    cameraControls.update();

    window.addEventListener('resize', resizeRendererToDisplaySize);
}

function addToDOM() {
    var container = document.getElementById('webGL');
    var canvas = container.getElementsByTagName('canvas');
    if (canvas.length > 0) container.removeChild(canvas[0]);
    container.appendChild( renderer.domElement );
    resizeRendererToDisplaySize();
}

function animate() { window.requestAnimationFrame(animate); render(); }

var animClock = 0;

function drawSprites() {
    var spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 32; spriteCanvas.height = 32;
    var sCtx = spriteCanvas.getContext('2d');
    var grad = sCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
    grad.addColorStop(0.4, 'rgba(255, 220, 150, 0.4)');
    grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 32, 32);
    var spriteTex = new THREE.CanvasTexture(spriteCanvas);
    var spriteMat = new THREE.SpriteMaterial({
        map: spriteTex, transparent: true, opacity: 0.6,
        blending: THREE.AdditiveBlending, depthWrite: false,
    });
    window.dustSprites = [];
    for (var i = 0; i < 25; i++) {
        var sprite = new THREE.Sprite(spriteMat.clone());
        var sx = -400 + Math.random() * 1600;
        var sy = 100 + Math.random() * 600;
        var sz = 200 + Math.random() * 1000;
        sprite.position.set(sx, sy, sz);
        var sc = 8 + Math.random() * 18;
        sprite.scale.set(sc, sc, 1);
        sprite.userData.speed = 0.2 + Math.random() * 0.5;
        sprite.userData.amp   = 20 + Math.random() * 40;
        sprite.userData.phase = Math.random() * Math.PI * 2;
        sprite.userData.baseY = sy;
        window.scene.add(sprite);
        window.dustSprites.push(sprite);
    }
}

function render() {
    var delta = clock.getDelta();
    animClock += delta;
    cameraControls.update(delta);
    updateLight();
    if (window.dustSprites) {
        window.dustSprites.forEach(function(s) {
            s.position.y = s.userData.baseY + Math.sin(animClock * s.userData.speed + s.userData.phase) * s.userData.amp * 0.1;
            s.position.x += Math.sin(animClock * 0.3 + s.userData.phase) * 0.05;
        });
    }
    if (window.envCamera && tazzaGroup && tazzaGroup.visible !== false) {
        try {
            tazzaGroup.visible = false;
            window.envCamera.update(renderer, window.scene);
            tazzaGroup.visible = true;
        } catch(e) { window.envCamera = null; }
    }
    renderer.render(window.scene, camera);
}

function drawHelpers() {}

function updateLight() {
    if (!light || !effectController) return;
    var d = 1000;
    var az = effectController.azimuth  * Math.PI / 180;
    var al = effectController.altitude * Math.PI / 180;
    light.position.set(d*Math.cos(al)*Math.sin(az), d*Math.sin(al), d*Math.cos(al)*Math.cos(az));
    light.intensity = effectController.intensiteLumiere;
}

function setupGui() {
    var defLight = { intensiteLumiere: 1.84, azimuth: 32, altitude: 20 };
    var defCam   = { azimuth: 0, altitude: 20 };
    var gui, ctrlI, ctrlAz, ctrlAl, ctrlCamAz, ctrlCamAl;

effectController = {
    intensiteLumiere: defLight.intensiteLumiere,
    azimuth:   defLight.azimuth,
    altitude:  defLight.altitude,

    camAzimuth:  defCam.azimuth,
    camAltitude: defCam.altitude,

    ombres: true,

    miroirVisible: true,
    particulesVisibles: true,

    vaseAndFruitsVisible: true,
    fruitsTableVisible: true,

    cameraLibre: false,

    resetCamera: function() {
        cameraControls.target.set(250, 350, 500);
        camera.position.set(200, 390, 1150);
        effectController.camAzimuth  = defCam.azimuth;
        effectController.camAltitude = defCam.altitude;
        if (ctrlCamAz) ctrlCamAz.updateDisplay();
        if (ctrlCamAl) ctrlCamAl.updateDisplay();
        cameraControls.update();
    },

    mirrorView: function() {
        // 1. Activer caméra libre
        effectController.cameraLibre = true;
        if (ctrlCamLibre) ctrlCamLibre.updateDisplay();
        cameraControls.minAzimuthAngle = -Infinity; cameraControls.maxAzimuthAngle = Infinity;
        cameraControls.minPolarAngle = 0; cameraControls.maxPolarAngle = Math.PI;
        cameraControls.enablePan = true;

        // 2. Placer la caméra azimuth 77°, altitude 0°, avec un peu plus de distance
        effectController.camAzimuth  = 77;
        effectController.camAltitude = 0;
        if (ctrlCamAz) ctrlCamAz.updateDisplay();
        if (ctrlCamAl) ctrlCamAl.updateDisplay();
        var az   = 77 * Math.PI / 180;
        var dist = 650; // dezoom par rapport à la distance de base (~950)
        camera.position.set(
            cameraControls.target.x + dist * Math.sin(az),
            cameraControls.target.y,
            cameraControls.target.z + dist * Math.cos(az)
        );
        cameraControls.update();
    },

    windowView: function() {
        effectController.cameraLibre = true;
        if (ctrlCamLibre) ctrlCamLibre.updateDisplay();
        cameraControls.minAzimuthAngle = -Infinity; cameraControls.maxAzimuthAngle = Infinity;
        cameraControls.minPolarAngle = 0; cameraControls.maxPolarAngle = Math.PI;
        cameraControls.enablePan = true;

        effectController.camAzimuth  = -103;
        effectController.camAltitude = 0;
        if (ctrlCamAz) ctrlCamAz.updateDisplay();
        if (ctrlCamAl) ctrlCamAl.updateDisplay();
        var az   = -103 * Math.PI / 180;
        var dist = 650;
        camera.position.set(
            cameraControls.target.x + dist * Math.sin(az),
            cameraControls.target.y,
            cameraControls.target.z + dist * Math.cos(az)
        );
        cameraControls.update();
    },

painterView: function() {
    effectController.cameraLibre = true;
    if (ctrlCamLibre) ctrlCamLibre.updateDisplay();
    cameraControls.minAzimuthAngle = -Infinity; cameraControls.maxAzimuthAngle = Infinity;
    cameraControls.minPolarAngle = 0; cameraControls.maxPolarAngle = Math.PI;
    cameraControls.enablePan = true;

    cameraControls.target.set(375, 300, 500);

    var dist = 700;
    camera.position.set(775, 500, 2950);
    cameraControls.update();
},



    fogActif: true,
    fogDensite: 0.00015,

    filtrePeinture: false,

    resetLumiere: function() {
        effectController.intensiteLumiere = defLight.intensiteLumiere;
        effectController.azimuth          = defLight.azimuth;
        effectController.altitude         = defLight.altitude;

        ctrlI.updateDisplay();
        ctrlAz.updateDisplay();
        ctrlAl.updateDisplay();

        updateLight();
    }
};

    var guiContainer = document.getElementById('guiPanel');
    gui = new dat.GUI({ autoPlace: false, width: 300 });
    if (guiContainer) guiContainer.appendChild(gui.domElement);

    var camF = gui.addFolder('Camera');
    camF.add(effectController, 'resetCamera').name('Painting POV');
    camF.add(effectController, 'mirrorView').name('Mirror View');
    camF.add(effectController, 'windowView').name('Window View');
    camF.add(effectController, 'painterView').name('Painter POV');
    ctrlCamAz = camF.add(effectController, 'camAzimuth', -180, 180).name('Azimuth').onChange(function(v) {
        var az = v * Math.PI / 180;
        var al = effectController.camAltitude * Math.PI / 180;
        var dist = camera.position.distanceTo(cameraControls.target);
        camera.position.set(
            cameraControls.target.x + dist * Math.cos(al) * Math.sin(az),
            cameraControls.target.y + dist * Math.sin(al),
            cameraControls.target.z + dist * Math.cos(al) * Math.cos(az)
        );
        cameraControls.update();
    });
    ctrlCamAl = camF.add(effectController, 'camAltitude', -60, 80).name('Altitude').onChange(function(v) {
        var az = effectController.camAzimuth * Math.PI / 180;
        var al = v * Math.PI / 180;
        var dist = camera.position.distanceTo(cameraControls.target);
        camera.position.set(
            cameraControls.target.x + dist * Math.cos(al) * Math.sin(az),
            cameraControls.target.y + dist * Math.sin(al),
            cameraControls.target.z + dist * Math.cos(al) * Math.cos(az)
        );
        cameraControls.update();
    });
    var ctrlCamLibre = camF.add(effectController, 'cameraLibre').name('Camera libre').onChange(function(val) {
        if (val) {
            cameraControls.minAzimuthAngle = -Infinity; cameraControls.maxAzimuthAngle = Infinity;
            cameraControls.minPolarAngle = 0; cameraControls.maxPolarAngle = Math.PI;
            cameraControls.enablePan = true;
        } else {
            cameraControls.minAzimuthAngle = -0.2; cameraControls.maxAzimuthAngle = 0.2;
            cameraControls.minPolarAngle = Math.PI/4; cameraControls.maxPolarAngle = Math.PI/2.3;
            cameraControls.enablePan = false;
        }
    });
    camF.open();

    var lumF = gui.addFolder('Lumiere');
    lumF.add(effectController, 'resetLumiere').name('Reset lumiere');
    ctrlI  = lumF.add(effectController, 'intensiteLumiere', 0, 10).name('Intensite').onChange(v => {
        window.scene.children.forEach(o => { if (o.isDirectionalLight) o.intensity = v; });
    });
    ctrlAz = lumF.add(effectController, 'azimuth', -180, 180).name('Azimuth').onChange(v => {
        light.position.x = Math.sin(v*Math.PI/180)*1000;
        light.position.z = Math.cos(v*Math.PI/180)*1000;
    });
    ctrlAl = lumF.add(effectController, 'altitude', -90, 90).name('Altitude').onChange(v => {
        light.position.y = Math.sin(v*Math.PI/180)*1000;
    });
    lumF.add(effectController, 'ombres').name('Ombres portées').onChange(v => {
        light.castShadow = v;
        renderer.shadowMap.enabled = v;
    });
    lumF.open();

    var effetsF = gui.addFolder('Effets');
    effetsF.add(effectController, 'filtrePeinture').name('Filtre peinture').onChange(function(val) {
        paintFilterActive = val;
        if (val) {
            paintCanvas.style.display = 'block';
            applyPaintFilter();
        } else {
            disablePaintFilter();
        }
    });
    effetsF.open();

    var objF = gui.addFolder('Objets');

    objF.add(effectController, 'vaseAndFruitsVisible').name('Vase + Fruits').onChange(v => {
        if (window.vaseAndFruitsMeshes) {
            window.vaseAndFruitsMeshes.forEach(m => { m.visible = v; });
        }
    });

objF.add(effectController, 'fruitsTableVisible')
.name('Fruits (table)')
.onChange(v => {
    if (window.fruitsTableMeshes) {
        window.fruitsTableMeshes.forEach(m => {
            m.visible = v;
        });
    }
});

objF.add(effectController, 'miroirVisible')
.name('Miroir')
.onChange(v => {
    mirrorGroup.visible = v;
});

objF.add(effectController, 'particulesVisibles')
.name('Particules')
.onChange(v => {
    if (window.dustSprites) {
        window.dustSprites.forEach(s => {
            s.visible = v;
        });
    }
});

objF.open();
}

function resizeRendererToDisplaySize() {
    if (!renderer || !camera) return;
    var container = document.getElementById('webGL');
    if (!container) return;
    var width  = Math.max(320, container.clientWidth  || 846);
    var height = Math.max(420, container.clientHeight || 494);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

function drawDustWindow() {

    var dustTex = new THREE.TextureLoader().load('./assets/dust.png');

    var dustMat = new THREE.MeshPhongMaterial({
        map: dustTex,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    var dust = new THREE.Mesh(
        new THREE.PlaneGeometry(700, 700),
        dustMat
    );

    dust.position.set(1288, 500, 950);

    dust.rotation.y = -Math.PI / 2;

    scene.add(dust);
}

function drawCanvas() {
    var dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

    var loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        './assets/canvas_final.glb',
        function(gltf) {
            var model = gltf.scene;

            // Bigger scale
            var box3 = new THREE.Box3().setFromObject(model);
            var size = new THREE.Vector3();
            box3.getSize(size);
            var scale = 900 / size.y;
            model.scale.setScalar(scale);

            // Recompute bounds after scale
            box3.setFromObject(model);
            var center = new THREE.Vector3();
            box3.getCenter(center);

            // On the floor, pushed further back toward the wall
            model.position.x = -center.x + 775;    // centered in X with the table
            model.position.y = -130 - box3.min.y;   // sitting on the floor
            model.position.z = -center.z + 1550;     // further back, closer to table

            // Flipped 180° from before (facing camera)
            model.rotation.y = 0;

            model.traverse(function(child) {
                if (!child.isMesh) return;
                child.castShadow    = true;
                child.receiveShadow = true;
            });

            window.scene.add(model);
            window.canvasModel = model;
        },
        function(xhr) {
            if (xhr.total) console.log('Canvas : ' + Math.round(xhr.loaded / xhr.total * 100) + '%');
        },
        function(err) { console.error('Erreur Canvas GLB :', err); }
    );
}
try {
    init();
    fillScene();
    setupGui();
    drawHelpers();
    addToDOM();
    initPaintFilter();
    animate();
} catch(e) {
    var errorReport = "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
    $('#container').append(errorReport+e);
}
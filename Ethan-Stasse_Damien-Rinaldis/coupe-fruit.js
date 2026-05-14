"use strict";
////////////////////////////////////////////////////////////////////////////////
/*global THREE, window, document, $*/
import * as THREE from 'three';

import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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

// Surface de la table : centre y=205, épaisseur=30, donc dessus = 205+15 = 220
var TABLE_TOP = 220;

function fillScene() {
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

    var cubeLoader = new THREE.CubeTextureLoader().setPath('assets/skybox/');
    cubeLoader.load(
        ["px.png", "nx.png", "py.png", "ny.png", "pz.png", "nz.png"],
        function(cubeTex){ window.scene.background = cubeTex; }
    );

    drawTable();
    drawWall();
    drawfloor();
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
    var Textureloader = new THREE.TextureLoader();
    var material = new THREE.MeshPhongMaterial({ map: Textureloader.load('./assets/wood.jpg') });

    var table = new THREE.Mesh(new THREE.BoxGeometry(1200, 30, 600), material);
    table.position.set(200, 205, 500);
    table.receiveShadow = true;
    tableGroup.add(table);

    [[-280,40,220],[680,40,220],[-280,40,780],[680,40,780]].forEach(pos => {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(40, 300, 40), material);
        leg.position.set(...pos);
        tableGroup.add(leg);
    });
}

function drawWall(){
    var Textureloader = new THREE.TextureLoader();
    var wall = new THREE.Mesh(
        new THREE.BoxGeometry(2000, 1500, 50),
        new THREE.MeshPhongMaterial({ map: Textureloader.load('./assets/Wall.png') })
    );
    wall.position.set(0, 640, 150);
    window.scene.add(wall);
}

function drawfloor(){
    var Textureloader = new THREE.TextureLoader();
    var floor = new THREE.Mesh(
        new THREE.BoxGeometry(2000, 50, 2000),
        new THREE.MeshPhongMaterial({ map: Textureloader.load('./assets/Wall.png') })
    );
    floor.position.set(0, -135, 1125);
    window.scene.add(floor);
}

function drawNoix(){
    // Noix sur la table : 4 noix groupées à droite selon la peinture
    // TABLE_TOP = 220, noix radius~13 -> centre y = 220+13 = 233
    var Textureloader = new THREE.TextureLoader();
    var NoixMaterial = new THREE.MeshPhongMaterial({
        normalMap: Textureloader.load('./assets/normal_walnut.png'),
        map: Textureloader.load('./assets/walnut.jpg'),
        flatShading: false
    });
    var NoixGeom = new THREE.SphereGeometry( 5, 32, 32 );
    NoixGeom.computeVertexNormals();

    [
        { pos: [ 95, 233, 620], rot: [0.0,  0.3, -0.5] },
        { pos: [115, 233, 605], rot: [0.2,  0.9, -0.3] },
        { pos: [ 80, 233, 605], rot: [0.0, -0.4, -0.6] },
        { pos: [100, 233, 588], rot: [0.1,  1.2,  0.2] },
    ].forEach(({ pos, rot }) => {
        var noix = new THREE.Mesh(NoixGeom, NoixMaterial);
        noix.scale.set(2.6, 2.3, 2.1);
        noix.position.set(...pos);
        noix.rotation.set(...rot);
        noix.castShadow = true;
        noix.receiveShadow = true;
        noixtableGroup.add(noix);
    });
}

function drawRaisin(){
    var Textureloader = new THREE.TextureLoader();
    var RaisinMaterial = new THREE.MeshPhongMaterial({
        map: Textureloader.load('./assets/peau_fruit.jpg'),
        flatShading: false, color: 0xb87868, shininess: 40, specular: 0xffddcc
    });
    var RaisinGeom = new THREE.SphereGeometry( 4, 24, 24 );
    RaisinGeom.computeVertexNormals();

    // Grappe table droite : posés sur la table y=220, raisin r~8 -> centre y=228
    [
        [158, 228, 555], [172, 228, 563], [165, 228, 575],
        [157, 228, 583], [172, 228, 581], [163, 228, 593],
    ].forEach(pos => {
        var r = new THREE.Mesh(RaisinGeom, RaisinMaterial);
        r.scale.set(2.0, 1.8, 1.8);
        r.position.set(...pos);
        r.castShadow = true; r.receiveShadow = true;
        troisraisinGroup.add(r);
    });

    // Raisin seul gauche
    var rs = new THREE.Mesh(RaisinGeom, RaisinMaterial);
    rs.scale.set(2.0, 1.8, 1.8);
    rs.position.set(-35, 228, 605);
    rs.castShadow = true; rs.receiveShadow = true;
    raisinGroup.add(rs);
}

function drawTige() {
    var material = new THREE.MeshPhongMaterial({
        color: 0x4a3010, shininess: 8, side: THREE.DoubleSide,
    });

    [
        // tige grappe table
        { group: troisraisinGroup, pts: [
            [163,228,593],[162,232,580],[160,238,568],[158,244,555]
        ], r: 1.0 },
        // tige raisin seul
        { group: raisinGroup, pts: [[-35,228,605],[-42,235,600],[-50,242,596]], r: 0.9 },
    ].forEach(({ group, pts, r }) => {
        var curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
        var tige = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, r, 8, false), material);
        tige.frustumCulled = false;
        tige.castShadow = true;
        group.add(tige);
    });
}

function drawPomme() {
    // Pomme verte sur la table : TABLE_TOP=220, pomme r~22 -> centre y=220+22=242
    var Textureloader = new THREE.TextureLoader();
    var PommeMat = new THREE.MeshPhongMaterial({
        map: Textureloader.load('./assets/peau_fruit.jpg'),
        color: 0x6aaa30, shininess: 25, emissive: 0x0a1a05, specular: 0x88bb55
    });
    var PommeGeom = new THREE.SphereGeometry( 5, 32, 32 );
    PommeGeom.computeVertexNormals();

    var pomme = new THREE.Mesh(PommeGeom, PommeMat);
    pomme.scale.set(4.4, 4.2, 4.3);
    pomme.position.set(100, 242, 560); // derrière les noix (z=588-620)
    pomme.castShadow = true;
    pomme.receiveShadow = true;
    pommetableGroup.add(pomme);
}

function drawMirror(){
    const mirror = new Reflector(new THREE.PlaneGeometry(400, 100), {
        clipBias: 0.003,
        textureWidth:  window.innerWidth  * window.devicePixelRatio,
        textureHeight: window.innerHeight * window.devicePixelRatio,
    });
    mirror.position.set(0, 350, 300);
    mirrorGroup.add(mirror);
    window.scene.add(mirrorGroup);

    var Textureloader = new THREE.TextureLoader();
    var material = new THREE.MeshPhongMaterial({ map: Textureloader.load('./assets/wood.jpg') });

    [[-195,319,284],[195,319,284]].forEach(pos => {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(20, 200, 20), material);
        leg.position.set(...pos); leg.castShadow = true; leg.receiveShadow = true;
        mirrorGroup.add(leg);
    });
    var dossier = new THREE.Mesh(new THREE.BoxGeometry(400, 140, 30), material);
    dossier.position.set(0, 350, 284);
    dossier.castShadow = true; dossier.receiveShadow = true;
    mirrorGroup.add(dossier);
}

function drawVase() {

    var loader = new GLTFLoader();

    loader.load(
        './assets/vase_fruit.glb',
        function(gltf) {
            var model = gltf.scene;

            // Auto-scale : hauteur cible ~200 unites scene
            var box3 = new THREE.Box3().setFromObject(model);
            var size = new THREE.Vector3();
            box3.getSize(size);
            var targetHeight = 200;
            var scale = targetHeight / size.y;
            model.scale.setScalar(scale);

            // Recentrer et poser sur la table
            box3.setFromObject(model);
            var center = new THREE.Vector3();
            box3.getCenter(center);
            model.position.x = -center.x;
            model.position.z = 500 - center.z;
            model.position.y = 220 - box3.min.y * scale;

            // Orientation correcte
            model.rotation.y = Math.PI + Math.PI / 2;

            // Ombres + materiau
            model.traverse(function(child) {
                if (child.isMesh) {
                    child.castShadow    = true;
                    child.receiveShadow = true;
                    if (child.material) child.material.needsUpdate = true;
                }
            });

            // Ref globale pour GUI
            tazzaGroup = model;
            window.scene.add(model);
            console.log('GLB charge, scale=' + scale.toFixed(2));
        },
        function(xhr) {
            if (xhr.total) console.log('GLB : ' + Math.round(xhr.loaded/xhr.total*100) + '%');
        },
        function(err) {
            console.error('Erreur GLB :', err);
        }
    );
}


// ── FILTRE PEINTURE ──────────────────────────────────────────────────────────
function initPaintFilter() {
    paintCanvas = document.createElement('canvas');
    // overlay direct sans blend mode pour que l'effet soit visible et fort
    paintCanvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;display:none;';
    document.getElementById('webGL').appendChild(paintCanvas);
    paintCtx = paintCanvas.getContext('2d');
}

function applyPaintFilter() {
    if (!paintCanvas) return;
    var container = document.getElementById('webGL');
    var w = container.clientWidth;
    var h = container.clientHeight;
    paintCanvas.width  = w;
    paintCanvas.height = h;
    paintCtx.clearRect(0, 0, w, h);

    // ── 1. Couche de base : patine chaude semi-transparente ───────────────────
    paintCtx.globalAlpha = 0.18;
    paintCtx.fillStyle = '#c8a870';
    paintCtx.fillRect(0, 0, w, h);

    // ── 2. Grain de toile dense ───────────────────────────────────────────────
    paintCtx.globalAlpha = 0.12;
    var grainColors = ['#c8b48a','#b09068','#d4c090','#a08858','#e0cc96','#887050'];
    for (var i = 0; i < 25000; i++) {
        paintCtx.fillStyle = grainColors[i % grainColors.length];
        paintCtx.fillRect(
            Math.random() * w,
            Math.random() * h,
            Math.random() * 2.2,
            Math.random() * 2.2
        );
    }

    // ── 3. Coups de pinceau orientés (direction principale ~30°) ─────────────
    var brushColors = ['#9a7a50','#b09060','#7a5830','#c0a070','#605028','#a08858'];
    paintCtx.globalAlpha = 0.09;
    for (var i = 0; i < 3000; i++) {
        var x = Math.random() * w;
        var y = Math.random() * h;
        var ang = 0.5 + (Math.random() - 0.5) * 1.2;
        var len = 10 + Math.random() * 35;
        paintCtx.strokeStyle = brushColors[Math.floor(Math.random() * brushColors.length)];
        paintCtx.lineWidth = 0.8 + Math.random() * 3.0;
        paintCtx.lineCap = 'round';
        paintCtx.beginPath();
        paintCtx.moveTo(x, y);
        paintCtx.lineTo(x + Math.cos(ang)*len, y + Math.sin(ang)*len);
        paintCtx.stroke();
    }

    // ── 4. Craquelures (réseau de fines lignes sombres) ───────────────────────
    paintCtx.globalAlpha = 0.06;
    paintCtx.strokeStyle = '#3a2810';
    for (var k = 0; k < 80; k++) {
        var x = Math.random() * w;
        var y = Math.random() * h;
        var len2 = 20 + Math.random() * 60;
        var ang2 = Math.random() * Math.PI * 2;
        paintCtx.lineWidth = 0.4 + Math.random() * 0.6;
        paintCtx.beginPath();
        paintCtx.moveTo(x, y);
        paintCtx.quadraticCurveTo(
            x + Math.cos(ang2+0.5)*len2*0.5, y + Math.sin(ang2+0.5)*len2*0.5,
            x + Math.cos(ang2)*len2, y + Math.sin(ang2)*len2
        );
        paintCtx.stroke();
    }

    // ── 5. Vignette forte sur les bords (comme un tableau encadré) ────────────
    var vig = paintCtx.createRadialGradient(w*0.5, h*0.48, h*0.18, w*0.5, h*0.5, h*0.85);
    vig.addColorStop(0,   'rgba(0,0,0,0)');
    vig.addColorStop(0.55,'rgba(15,8,2,0.10)');
    vig.addColorStop(1,   'rgba(20,10,2,0.72)');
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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.gammaInput = true;
    renderer.gammaOutput = true;
    renderer.setClearColor( 0x999999, 1.0 );

    camera = new THREE.PerspectiveCamera( 30, canvasRatio, 1, 10000 );
    cameraControls = new OrbitControls(camera, renderer.domElement);
    camera.position.set(0, 500, 1500);
    cameraControls.target.set(0, 300, 500);
    cameraControls.enablePan = true;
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

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);
    updateLight();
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
    var defLight = { intensiteLumiere: 0.9, azimuth: 90, altitude: 45 };
    var gui, ctrlI, ctrlAz, ctrlAl;

    effectController = {
        intensiteLumiere: defLight.intensiteLumiere,
        azimuth:   defLight.azimuth,
        altitude:  defLight.altitude,
        ombres:    true,
        pommeVisible:      true,
        raisinsVisible:    true,
        noixVisible:       true,
        miroirVisible:     true,
        fruitsVaseVisible: true,
        cameraLibre: true,
        resetCamera: function() {
            cameraControls.target.set(0, 300, 500);
            camera.position.set(0, 500, 1500);
            cameraControls.update();
        },
        fogActif:   false,
        fogDensite: 0.0005,
        filtrePeinture: false,
        resetLumiere: function() {
            effectController.intensiteLumiere = defLight.intensiteLumiere;
            effectController.azimuth          = defLight.azimuth;
            effectController.altitude         = defLight.altitude;
            ctrlI.updateDisplay(); ctrlAz.updateDisplay(); ctrlAl.updateDisplay();
            updateLight();
        }
    };

    var guiContainer = document.getElementById('guiPanel');
    gui = new dat.GUI({ autoPlace: false, width: 300 });
    if (guiContainer) guiContainer.appendChild(gui.domElement);

    // CAMERA
    var camF = gui.addFolder('Camera');
    camF.add(effectController, 'resetCamera').name('Reset camera');
    camF.add(effectController, 'cameraLibre').name('Camera libre').onChange(function(val) {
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

    // LUMIERE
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
    lumF.add(effectController, 'ombres').name('Ombres').onChange(v => { light.castShadow = v; });
    lumF.open();

    // OBJETS
    var objF = gui.addFolder('Objets');
    objF.add(effectController, 'pommeVisible').name('Pomme (table)').onChange(v => { pommetableGroup.visible = v; });
    objF.add(effectController, 'raisinsVisible').name('Raisins (table)').onChange(v => {
        troisraisinGroup.visible = v; raisinGroup.visible = v;
    });
    objF.add(effectController, 'noixVisible').name('Noix (table)').onChange(v => { noixtableGroup.visible = v; });
    objF.add(effectController, 'fruitsVaseVisible').name('Fruits (vase)').onChange(v => {
        tazzaGroup.children.forEach((c, i) => { if (i >= 6) c.visible = v; });
    });
    objF.add(effectController, 'miroirVisible').name('Miroir').onChange(v => { mirrorGroup.visible = v; });
    objF.open();

    // EFFETS
    var effF = gui.addFolder('Effets');
    effF.add(effectController, 'fogActif').name('Brouillard').onChange(v => {
        window.scene.fog = v ? new THREE.FogExp2(0x888880, effectController.fogDensite) : null;
    });
    effF.add(effectController, 'fogDensite', 0.0001, 0.005).name('Densite fog').onChange(v => {
        if (effectController.fogActif && window.scene.fog) window.scene.fog.density = v;
    });
    effF.add(effectController, 'filtrePeinture').name('Filtre peinture').onChange(v => {
        paintFilterActive = v;
        if (v) { paintCanvas.style.display = 'block'; applyPaintFilter(); }
        else    { disablePaintFilter(); }
    });
    effF.open();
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

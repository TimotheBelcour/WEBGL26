"use strict";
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
    var Textureloader = new THREE.TextureLoader();
    var material = new THREE.MeshPhongMaterial({ map: Textureloader.load('./assets/wood.jpg') });

    var table = new THREE.Mesh(new THREE.BoxGeometry(600, 30, 600), material);
    table.position.set(0, 205, 500);
    table.receiveShadow = true;
    tableGroup.add(table);

    [[-280,40,220],[280,40,220],[-280,40,780],[280,40,780]].forEach(pos => {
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
    var S = 40;
    // tazzaGroup posé sur la table : BASE_Y = TABLE_TOP = 220
    var BASE_Y = 220, BASE_X = 0, BASE_Z = 500;

    // Géométrie de la coupe (en unités locales = coords tazza * S) :
    //   Fond intérieur y_local = 1.98*40 = 79
    //   Bord de coupe  y_local = 2.28*40 = 91  rayon = 2.61*40 = 104
    // Fruits posés sur le fond : centre_y = 79 + rayon_fruit
    var FOND = 79; // y local du fond de la coupe

    var Textureloader = new THREE.TextureLoader();
    var vaseTexture = Textureloader.load('./assets/texture-vase.jpg');
    vaseTexture.wrapS = THREE.RepeatWrapping;
    vaseTexture.wrapT = THREE.RepeatWrapping;
    vaseTexture.repeat.set(2, 1);

    var creamMat = new THREE.MeshPhongMaterial({
        map: vaseTexture, color: 0xffffff, shininess: 90, specular: 0x99aabb,
    });
    var blueMat = new THREE.MeshPhongMaterial({ color: 0x1c3d7a, shininess: 50 });

    function lathe(profile, segments, mat) {
        segments = segments || 120; mat = mat || creamMat;
        var pts = profile.map(p => new THREE.Vector2(p[1]*S, p[0]*S));
        var geo = new THREE.LatheGeometry(pts, segments);
        geo.computeVertexNormals();
        var m = new THREE.Mesh(geo, mat);
        m.castShadow = true; m.receiveShadow = true;
        return m;
    }

    tazzaGroup.position.set(BASE_X, BASE_Y, BASE_Z);
    window.scene.add(tazzaGroup);

    // ── Structure du vase ─────────────────────────────────────────────────────
    tazzaGroup.add(lathe([
        [0.00,0.00],[0.00,1.30],[0.04,1.36],[0.10,1.40],[0.16,1.38],
        [0.26,1.34],[0.30,1.30],[0.30,1.10],[0.38,1.08],[0.44,1.04],
        [0.48,0.98],[0.48,0.82],[0.54,0.78],[0.62,0.68],[0.72,0.54],
        [0.82,0.42],[0.88,0.34],
    ]));
    tazzaGroup.add(lathe([[0.10,1.38],[0.28,1.38],[0.28,1.44],[0.10,1.44]], 120, blueMat));
    tazzaGroup.add(lathe([
        [0.88,0.34],[0.96,0.26],[1.04,0.20],[1.12,0.16],[1.18,0.14],
        [1.26,0.16],[1.34,0.22],[1.60,0.78],[1.76,0.96],[1.52,0.50],
        [1.58,0.15],[1.76,1.00],[1.86,1.32],[1.99,1.00],[1.94,0.42],
    ]));
    tazzaGroup.add(lathe([
        [1.94,0.42],[1.92,0.70],[1.90,1.10],[1.90,1.50],[1.91,1.90],
        [1.94,2.10],[1.98,2.28],[2.04,2.42],[2.12,2.52],[2.20,2.58],
        [2.28,2.61],[2.34,2.60],[2.38,2.56],[2.40,2.50],[2.38,2.44],
        [2.34,2.40],[2.30,2.36],[2.20,2.32],[2.06,2.26],[1.98,2.18],
        [1.96,2.00],[1.95,1.60],[1.95,1.20],[1.96,0.80],[1.97,0.50],
        [1.98,0.20],[1.98,0.00],
    ]));
    tazzaGroup.add(lathe([[2.22,2.52],[2.40,2.52],[2.40,2.58],[2.22,2.58]], 120, blueMat));
    tazzaGroup.add(lathe([[1.92,0.90],[1.92,1.40],[1.96,1.40],[1.96,0.90]], 120, blueMat));

    // ── FRUITS (coordonnées locales, y part du fond de la coupe = 79) ─────────
    var fruitTex = Textureloader.load('./assets/peau_fruit.jpg');
    var tigeMat  = new THREE.MeshPhongMaterial({ color: 0x3d2005, shininess: 5 });

    function addFruit(geo, mat, x, y, z, sx, sy, sz) {
        var m = new THREE.Mesh(geo, mat);
        m.scale.set(sx||1, sy||sx||1, sz||sx||1);
        m.position.set(x, y, z);
        m.castShadow = true;
        tazzaGroup.add(m);
        return m;
    }
    function addTige(x1,y1,z1, x2,y2,z2, r) {
        var c = new THREE.CatmullRomCurve3([new THREE.Vector3(x1,y1,z1), new THREE.Vector3(x2,y2,z2)]);
        tazzaGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 6, r||1.8, 6, false), tigeMat));
    }

    var sphGeo = r => new THREE.SphereGeometry(r, 28, 28);

    // Pomme verte gauche : r=22, posée sur fond -> y = FOND+22 = 101, SANS tige
    var pv1M = new THREE.MeshPhongMaterial({ map: fruitTex, color: 0x5a9820, shininess: 25, specular: 0x446622, emissive: 0x081000 });
    addFruit(sphGeo(22), pv1M, -28, FOND+22, 12, 1.0, 0.93, 1.0);

    // Pomme verte centre : r=21, SANS tige
    var pv2M = new THREE.MeshPhongMaterial({ map: fruitTex, color: 0x4d8a18, shininess: 22, specular: 0x335511, emissive: 0x061000 });
    addFruit(sphGeo(21), pv2M, 4, FOND+21, -8, 1.0, 0.92, 1.0);

    // Pomme rouge-orange : r=23, SANS tige
    var prM = new THREE.MeshPhongMaterial({ map: fruitTex, color: 0xcc4010, shininess: 35, specular: 0x882200, emissive: 0x150400 });
    addFruit(sphGeo(23), prM, 24, FOND+23, 12, 1.05, 0.95, 1.0);

    // Citron jaune : r=17, allongé, arrière-centre
    var citM = new THREE.MeshPhongMaterial({ color: 0xddc015, shininess: 30, specular: 0x998800, emissive: 0x0a0800 });
    addFruit(sphGeo(17), citM, -6, FOND+17, -28, 1.45, 0.88, 1.0);

    // ── Grappe de raisins : bien remplie dedans, seulement 2-3 qui dépassent ──
    // Raisins plus rouges comme dans la peinture
    var rM = new THREE.MeshPhongMaterial({ color: 0xaa2828, shininess: 60, specular: 0xff8888, emissive: 0x0a0000 });
    var rG = new THREE.SphereGeometry(8, 16, 16);

    // INTÉRIEUR : grappe bien remplie (beaucoup de raisins dans le bol)
    var grainsInside = [
        // rangée basse
        [52, FOND+8,  8], [65, FOND+8,  0], [58, FOND+8, 16], [76, FOND+8,  4], [70, FOND+8, -6],
        // rangée 2
        [54, FOND+20, 6], [67, FOND+20,-2], [60, FOND+20,14], [78, FOND+20, 2], [72, FOND+20,-8], [84, FOND+20, 4],
        // rangée 3
        [56, FOND+32, 4], [69, FOND+32,-4], [63, FOND+32,12], [80, FOND+32, 0], [74, FOND+32,-6],
        // rangée 4
        [58, FOND+44, 2], [71, FOND+44,-2], [65, FOND+44,10], [82, FOND+44, 0],
        // rangée haute
        [60, FOND+56, 4], [73, FOND+56,-1], [67, FOND+56, 8],
    ];

    // EXTÉRIEUR : seulement 2-3 grains qui dépassent le bord (x > 104)
    var grainsOutside = [
        [108, FOND+30, 2],   // juste sur le bord
        [116, FOND+14, 4],   // tombe un peu
        [122, FOND-4,  2],   // pend
    ];

    grainsInside.concat(grainsOutside).forEach(p => {
        var g = new THREE.Mesh(rG, rM);
        g.position.set(p[0], p[1], p[2]);
        g.castShadow = true;
        tazzaGroup.add(g);
    });

    // Tige : part du centre, passe sur le bord, retombe légèrement
    var cgc = new THREE.CatmullRomCurve3([
        new THREE.Vector3( 65, FOND+4,   4),
        new THREE.Vector3( 72, FOND+28,  2),
        new THREE.Vector3( 88, FOND+48,  1),
        new THREE.Vector3(104, FOND+38,  2),  // bord
        new THREE.Vector3(116, FOND+18,  3),
        new THREE.Vector3(122, FOND-6,   3),
    ]);
    tazzaGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cgc, 20, 1.5, 6, false), tigeMat));

    // ── Noix dans le vase (avant-centre, 3 noix posées sur fond) ─────────────
    var nMap = Textureloader.load('./assets/normal_walnut.png');
    var nTex = Textureloader.load('./assets/walnut.jpg');
    var nM = new THREE.MeshPhongMaterial({ normalMap: nMap, map: nTex });
    // noix r=10 -> y = FOND+10 = 89
    [
        [-42, FOND+10, 24,  0.0,  0.4, -0.5],
        [-18, FOND+10, 32,  0.3,  0.9,  0.2],
        [  6, FOND+10, 26, -0.2,  0.6,  0.3],
    ].forEach(n => {
        var noix = new THREE.Mesh(new THREE.SphereGeometry(10, 28, 28), nM);
        noix.scale.set(1.05, 0.88, 0.92);
        noix.position.set(n[0], n[1], n[2]);
        noix.rotation.set(n[3], n[4], n[5]);
        noix.castShadow = true;
        tazzaGroup.add(noix);
    });

    // ── Feuilles (gauche, sortent vers l'arrière-haut) ────────────────────────
    var leafTex = Textureloader.load('./assets/leaf.png');
    [
        { pos: [-62, FOND+60, -8], rot: [-0.22, -0.55, 0.70], sc: [68, 32] },
        { pos: [-50, FOND+78, -6], rot: [-0.38, -0.40, 0.52], sc: [58, 27] },
        { pos: [-58, FOND+44,  6], rot: [-0.08, -0.50, 0.98], sc: [50, 23] },
        { pos: [-76, FOND+38,  4], rot: [ 0.12, -0.28, 0.38], sc: [54, 25] },
    ].forEach(ld => {
        var lM = new THREE.MeshBasicMaterial({ map: leafTex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide });
        var leaf = new THREE.Mesh(new THREE.PlaneGeometry(ld.sc[0], ld.sc[1]), lM);
        leaf.position.set(ld.pos[0], ld.pos[1], ld.pos[2]);
        leaf.rotation.set(ld.rot[0], ld.rot[1], ld.rot[2]);
        tazzaGroup.add(leaf);
    });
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

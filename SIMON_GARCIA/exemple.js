"use strict";
////////////////////////////////////////////////////////////////////////////////
/*global window, document, $*/
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { OBJLoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/OBJLoader.js';
import { Coordinates } from '../lib/Coordinates.js';
import { dat } from '../lib/dat.gui.min.js';

var camera, renderer, cameraControls;
var keyLight, fillLight, rimLight, emberLight, ambientLight;
var mirrorSurface, environmentMap;
var skeletonRoot, skeletonModel, cigarettePivot, cigaretteGroup;
var cigaretteBody, cigaretteFilter, cigaretteAsh, emberMesh, emberGlow;
var backgroundPlane, groundPlane, vignettePlane, smokeEmitterGroup;
var helperGroup;
var skeletonNormalMaterial, skeletonBoneMaterial;

var skeletonBasePosition = new THREE.Vector3(100, -158, 120);

var textures = {};
var smokeParticles = [];
var animatedObjects = [];

var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;

var clock = {
    startTime: performance.now(),
    oldTime: performance.now(),
    getDelta: function () {
        var newTime = performance.now();
        var diff = (newTime - this.oldTime) / 1000;
        this.oldTime = newTime;
        return diff;
    },
    getElapsed: function () {
        return (performance.now() - this.startTime) / 1000;
    },
    update: function () {}
};

var effectController;

window.scene = new THREE.Scene();

function applySkeletonMaterial() {
    if (!skeletonModel) {
        return;
    }

    var materialToApply = effectController.multicolorSkeleton
        ? skeletonNormalMaterial
        : skeletonBoneMaterial;

    skeletonModel.traverse(function (child) {
        if (child.isMesh) {
            child.material = materialToApply;
            child.castShadow = true;
            child.receiveShadow = true;
            child.frustumCulled = false;

            if (child.geometry) {
                child.geometry.computeVertexNormals();
            }
        }
    });
}

function makeCanvasTexture(width, height, draw, repeatX, repeatY) {
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var context = canvas.getContext('2d');
    draw(context, width, height);
    var texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX || 1, repeatY || 1);
    if (THREE.SRGBColorSpace) {
        texture.colorSpace = THREE.SRGBColorSpace;
    }
    texture.needsUpdate = true;
    return texture;
}

function createGenericNormalTexture() {
    return makeCanvasTexture(256, 256, function (ctx, w, h) {
        ctx.fillStyle = 'rgb(128,128,255)';
        ctx.fillRect(0, 0, w, h);
        for (var y = 0; y < h; y += 6) {
            var tone = 120 + Math.sin(y * 0.16) * 18;
            ctx.fillStyle = 'rgb(' + Math.round(tone) + ',132,255)';
            ctx.fillRect(0, y, w, 2 + Math.random() * 2);
        }
        for (var i = 0; i < 220; i++) {
            var x = Math.random() * w;
            var y2 = Math.random() * h;
            ctx.strokeStyle = (Math.random() > 0.5) ? 'rgba(92,125,255,0.45)' : 'rgba(168,122,255,0.35)';
            ctx.lineWidth = 1 + Math.random() * 2;
            ctx.beginPath();
            ctx.moveTo(x, y2);
            ctx.quadraticCurveTo(x + 12, y2 - 6, x + 36, y2 + 7);
            ctx.stroke();
        }
    }, 4, 4);
}

function createSpecularTexture() {
    return makeCanvasTexture(128, 128, function (ctx, w, h) {
        var grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#181818');
        grad.addColorStop(0.35, '#505050');
        grad.addColorStop(0.7, '#d9d9d9');
        grad.addColorStop(1, '#252525');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 18; i++) {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 20 + Math.random() * 40);
        }
    }, 2, 2);
}

function createPaintTexture(baseColor, strokePalette, width, height) {
    return makeCanvasTexture(width || 1024, height || 1024, function (ctx, w, h) {
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, w, h);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var layer = 0; layer < 4; layer++) {
            var count = 220 + layer * 180;
            var alpha = 0.14 + layer * 0.12;
            for (var i = 0; i < count; i++) {
                var color = strokePalette[Math.floor(Math.random() * strokePalette.length)];
                var x = Math.random() * w;
                var y = Math.random() * h;
                var len = 18 + Math.random() * (layer === 0 ? 180 : 90);
                var thick = 2 + Math.random() * (layer === 0 ? 24 : 10);
                var angle = (Math.random() - 0.5) * 1.15;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(angle);
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = color;
                ctx.lineWidth = thick;
                ctx.beginPath();
                ctx.moveTo(-len * 0.5, 0);
                ctx.quadraticCurveTo(0, (Math.random() - 0.5) * 18, len * 0.5, 0);
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.globalAlpha = 0.08;
        for (var nx = 0; nx < w; nx += 4) {
            ctx.fillStyle = 'rgba(255,255,255,0.02)';
            ctx.fillRect(nx, 0, 1, h);
        }
        for (var ny = 0; ny < h; ny += 4) {
            ctx.fillStyle = 'rgba(0,0,0,0.03)';
            ctx.fillRect(0, ny, w, 1);
        }
        ctx.globalAlpha = 1.0;
    }, 1, 1);
}

function createSmokeAlphaTexture() {
    return makeCanvasTexture(128, 128, function (ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        var grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, w * 0.5);
        grad.addColorStop(0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.25, 'rgba(255,255,255,0.7)');
        grad.addColorStop(0.55, 'rgba(220,220,220,0.25)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, w * 0.42, 0, Math.PI * 2);
        ctx.fill();
        for (var i = 0; i < 8; i++) {
            ctx.strokeStyle = 'rgba(255,255,255,0.20)';
            ctx.lineWidth = 3 + Math.random() * 4;
            ctx.beginPath();
            ctx.moveTo(26 + Math.random() * 20, 90 + Math.random() * 12);
            ctx.bezierCurveTo(
                48 + Math.random() * 18,
                70 - Math.random() * 10,
                74 + Math.random() * 14,
                58 - Math.random() * 16,
                92 + Math.random() * 10,
                26 + Math.random() * 20
            );
            ctx.stroke();
        }
    }, 1, 1);
}

function createEmberTexture() {
    return makeCanvasTexture(128, 128, function (ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        var grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.48);
        grad.addColorStop(0, 'rgba(255,245,180,1)');
        grad.addColorStop(0.18, 'rgba(255,190,80,0.95)');
        grad.addColorStop(0.42, 'rgba(255,98,28,0.82)');
        grad.addColorStop(0.72, 'rgba(166,28,10,0.32)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 60; i++) {
            ctx.fillStyle = 'rgba(255,240,180,' + (0.15 + Math.random() * 0.5) + ')';
            ctx.beginPath();
            ctx.arc(
                w * 0.5 + (Math.random() - 0.5) * 20,
                h * 0.5 + (Math.random() - 0.5) * 20,
                1 + Math.random() * 2.4,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }
    }, 1, 1);
}

function createAshTexture() {
    return makeCanvasTexture(128, 32, function (ctx, w, h) {
        ctx.fillStyle = '#bab8b5';
        ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 70; i++) {
            var g = 150 + Math.random() * 70;
            ctx.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',0.4)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 1 + Math.random() * 3);
        }
        for (var j = 0; j < 18; j++) {
            ctx.strokeStyle = 'rgba(90,90,90,0.22)';
            ctx.beginPath();
            ctx.moveTo(Math.random() * w, Math.random() * h);
            ctx.lineTo(Math.random() * w, Math.random() * h);
            ctx.stroke();
        }
    }, 1, 1);
}

function createPaperTexture() {
    return makeCanvasTexture(256, 64, function (ctx, w, h) {
        ctx.fillStyle = '#d8d3ca';
        ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 140; i++) {
            var val = 210 + Math.random() * 30;
            ctx.fillStyle = 'rgba(' + val + ',' + val + ',' + val + ',0.25)';
            ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
        }
        ctx.strokeStyle = 'rgba(120,110,98,0.14)';
        for (var x = 0; x < w; x += 8) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 2, h);
            ctx.stroke();
        }
    }, 2, 1);
}

function createEnvironmentMap() {
    function makeFace(top, bottom, glow) {
        var canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        var ctx = canvas.getContext('2d');
        var grad = ctx.createLinearGradient(0, 0, 0, 64);
        grad.addColorStop(0, top);
        grad.addColorStop(1, bottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
        if (glow) {
            var g = ctx.createRadialGradient(40, 22, 4, 40, 22, 28);
            g.addColorStop(0, 'rgba(255,220,150,0.9)');
            g.addColorStop(1, 'rgba(255,220,150,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 64, 64);
        }
        return canvas;
    }

    var cube = new THREE.CubeTexture([
        makeFace('#4b433d', '#111111', true),
        makeFace('#241d18', '#090909', false),
        makeFace('#574b41', '#18120f', true),
        makeFace('#17110f', '#060606', false),
        makeFace('#675845', '#1d1712', true),
        makeFace('#120f0e', '#080808', false)
    ]);
    if (THREE.SRGBColorSpace) {
        cube.colorSpace = THREE.SRGBColorSpace;
    }
    cube.needsUpdate = true;
    return cube;
}

function drawStarryFace(ctx, w, h, isFloor, isCeiling) {
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isFloor) {
        grad.addColorStop(0, '#0a0a1e');
        grad.addColorStop(1, '#000000');
    } else if (isCeiling) {
        grad.addColorStop(0, '#1a2a5e');
        grad.addColorStop(1, '#0a1a3e');
    } else {
        grad.addColorStop(0, '#1a3a6e');
        grad.addColorStop(0.5, '#2e2a5e');
        grad.addColorStop(1, '#0a0a1e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (isFloor) {
        for (var i = 0; i < 15; i++) {
            ctx.fillStyle = 'rgba(180, 200, 240, ' + (0.2 + Math.random() * 0.3) + ')';
            ctx.beginPath();
            ctx.arc(Math.random() * w, Math.random() * h, 0.5 + Math.random(), 0, Math.PI * 2);
            ctx.fill();
        }
        return;
    }

    var nbStars = isCeiling ? 120 : 80;
    for (var s = 0; s < nbStars; s++) {
        var x = Math.random() * w;
        var y = Math.random() * h;
        var r = 0.3 + Math.random() * 1.8;
        var alpha = 0.5 + Math.random() * 0.5;
        ctx.fillStyle = 'rgba(255, 230, 140, ' + alpha + ')';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        if (r > 1.0) {
            var halo = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
            halo.addColorStop(0, 'rgba(255, 230, 140, 0.5)');
            halo.addColorStop(0.4, 'rgba(255, 200, 120, 0.15)');
            halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(x, y, r * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 230, 140, 0.4)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(x - r * 4, y);
            ctx.lineTo(x + r * 4, y);
            ctx.moveTo(x, y - r * 4);
            ctx.lineTo(x, y + r * 4);
            ctx.stroke();
        }
    }

    var nbSwirls = isCeiling ? 5 : 3;
    for (var sw = 0; sw < nbSwirls; sw++) {
        var cx = Math.random() * w;
        var cy = Math.random() * h * 0.7;
        ctx.strokeStyle = 'rgba(140, 170, 220, ' + (0.08 + Math.random() * 0.12) + ')';
        ctx.lineWidth = 2 + Math.random() * 2;
        ctx.beginPath();
        for (var a = 0; a < Math.PI * 5; a += 0.1) {
            var rad = a * (4 + Math.random() * 3);
            var px = cx + Math.cos(a) * rad;
            var py = cy + Math.sin(a) * rad;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();
    }

    for (var k = 0; k < 40; k++) {
        ctx.strokeStyle = 'rgba(120, 150, 200, ' + (0.04 + Math.random() * 0.08) + ')';
        ctx.lineWidth = 1 + Math.random() * 1.5;
        ctx.beginPath();
        var sx = Math.random() * w;
        var sy = Math.random() * h;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 15 + Math.random() * 25, sy + 10 + Math.random() * 15);
        ctx.stroke();
    }
}

function createStarryNightSkybox() {
    var size = 512;
    var faces = [];
    var faceConfigs = [
        { isFloor: false, isCeiling: false },
        { isFloor: false, isCeiling: false },
        { isFloor: false, isCeiling: true },
        { isFloor: true, isCeiling: false },
        { isFloor: false, isCeiling: false },
        { isFloor: false, isCeiling: false }
    ];

    for (var i = 0; i < 6; i++) {
        var canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        var ctx = canvas.getContext('2d');
        drawStarryFace(ctx, size, size, faceConfigs[i].isFloor, faceConfigs[i].isCeiling);
        faces.push(canvas);
    }

    var cube = new THREE.CubeTexture(faces);
    if (THREE.SRGBColorSpace) {
        cube.colorSpace = THREE.SRGBColorSpace;
    }
    cube.needsUpdate = true;
    return cube;
}

function createProceduralTextures() {
    textures.normal = createGenericNormalTexture();
    textures.specular = createSpecularTexture();
    textures.backgroundPaint = createPaintTexture('#0e0b09', ['#17110e', '#261c14', '#403124', '#5b4933', '#8b7757', '#c5b78f']);
    textures.floorPaint = createPaintTexture('#120d0a', ['#1b1410', '#2d2218', '#4f3f2d', '#7b6649']);
    textures.smoke = createSmokeAlphaTexture();
    textures.ember = createEmberTexture();
    textures.ash = createAshTexture();
    textures.paper = createPaperTexture();
    environmentMap = createEnvironmentMap();
}

function addBox(parent, width, height, depth, x, y, z, material, castShadow, receiveShadow) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow !== false;
    mesh.receiveShadow = receiveShadow !== false;
    parent.add(mesh);
    return mesh;
}

function createBackground() {
    var bgMat = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        map: textures.backgroundPaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.08, 0.08),
        specular: 0x1f1812,
        shininess: 7,
        fog: true
    });
    backgroundPlane = new THREE.Mesh(new THREE.PlaneGeometry(760, 980), bgMat);
    backgroundPlane.position.set(0, 330, -130);
    backgroundPlane.receiveShadow = true;
    window.scene.add(backgroundPlane);

    var frameMat = new THREE.MeshPhongMaterial({
        color: 0x3d2b1f,
        map: textures.floorPaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        specular: 0xc1a16a,
        specularMap: textures.specular,
        shininess: 36,
        envMap: environmentMap,
        reflectivity: 0.08
    });
    addBox(window.scene, 790, 28, 28, 0, 808, -140, frameMat, true, true);
    addBox(window.scene, 790, 28, 28, 0, -148, -140, frameMat, true, true);
    addBox(window.scene, 28, 980, 28, -395, 330, -140, frameMat, true, true);
    addBox(window.scene, 28, 980, 28, 395, 330, -140, frameMat, true, true);

    var groundMat = new THREE.MeshPhongMaterial({
        color: 0x1a1410,
        map: textures.floorPaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.10, 0.10),
        specular: 0x2c2219,
        shininess: 10
    });
    groundPlane = new THREE.Mesh(new THREE.BoxGeometry(900, 26, 540), groundMat);
    groundPlane.position.set(0, -170, 40);
    groundPlane.receiveShadow = true;
    groundPlane.castShadow = false;
    window.scene.add(groundPlane);

    var vignetteMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false
    });
    vignettePlane = new THREE.Mesh(new THREE.PlaneGeometry(900, 1100), vignetteMat);
    vignettePlane.position.set(0, 330, -129);
    window.scene.add(vignettePlane);
}

function createLights() {
    ambientLight = new THREE.AmbientLight(0x3a3025, 1.35);
    window.scene.add(ambientLight);

    keyLight = new THREE.DirectionalLight(0xffe4b8, 2.7);
    keyLight.position.set(240, 520, 520);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 50;
    keyLight.shadow.camera.far = 2000;
    keyLight.shadow.camera.left = -600;
    keyLight.shadow.camera.right = 600;
    keyLight.shadow.camera.top = 800;
    keyLight.shadow.camera.bottom = -600;
    keyLight.shadow.bias = -0.00045;
    keyLight.target.position.set(0, 260, 0);
    window.scene.add(keyLight.target);
    window.scene.add(keyLight);

    fillLight = new THREE.DirectionalLight(0x7a6b58, 0.85);
    fillLight.position.set(-420, 300, 240);
    window.scene.add(fillLight);

    rimLight = new THREE.DirectionalLight(0xc8b798, 0.65);
    rimLight.position.set(-180, 420, -260);
    window.scene.add(rimLight);

    emberLight = new THREE.PointLight(0xff7a2a, 1.25, 140, 2.0);
    emberLight.position.set(130, 315, 116);
    window.scene.add(emberLight);
}

function createMirror() {
    var mirrorGroup = new THREE.Group();

    mirrorSurface = new Reflector(
        new THREE.PlaneGeometry(220, 140),
        {
            clipBias: 0.003,
            textureWidth: 1024,
            textureHeight: 1024,
            color: 0x888888
        }
    );

    mirrorSurface.position.set(0, 0, 2);
    mirrorGroup.add(mirrorSurface);

    var backMat = new THREE.MeshPhongMaterial({
        color: 0x3b2a1f,
        specular: 0x555555,
        shininess: 20
    });

    var mirrorBack = new THREE.Mesh(
        new THREE.BoxGeometry(228, 148, 8),
        backMat
    );
    mirrorBack.position.set(0, 0, -4);
    mirrorBack.castShadow = true;
    mirrorBack.receiveShadow = true;
    mirrorGroup.add(mirrorBack);

    var frameMat = new THREE.MeshPhongMaterial({
        color: 0x6a4a2f,
        specular: 0xb08a5a,
        shininess: 45
    });

    var topFrame = new THREE.Mesh(new THREE.BoxGeometry(236, 10, 12), frameMat);
    topFrame.position.set(0, 75, 0);
    topFrame.castShadow = true;
    mirrorGroup.add(topFrame);

    var bottomFrame = new THREE.Mesh(new THREE.BoxGeometry(236, 10, 12), frameMat);
    bottomFrame.position.set(0, -75, 0);
    bottomFrame.castShadow = true;
    mirrorGroup.add(bottomFrame);

    var leftFrame = new THREE.Mesh(new THREE.BoxGeometry(10, 160, 12), frameMat);
    leftFrame.position.set(-113, 0, 0);
    leftFrame.castShadow = true;
    mirrorGroup.add(leftFrame);

    var rightFrame = new THREE.Mesh(new THREE.BoxGeometry(10, 160, 12), frameMat);
    rightFrame.position.set(113, 0, 0);
    rightFrame.castShadow = true;
    mirrorGroup.add(rightFrame);

    mirrorGroup.position.set(300, 300, 120);
    mirrorGroup.rotation.y = -Math.PI / 2;

    window.scene.add(mirrorGroup);
}

function buildSkeletonMaterial() {
    return new THREE.MeshPhongMaterial({
        color: 0xcabb8e,
        specular: 0x56472f,
        specularMap: textures.specular,
        shininess: 16,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.10, 0.10),
        envMap: environmentMap,
        reflectivity: 0.03
    });
}

function createSkeletonRoot() {
    skeletonRoot = new THREE.Group();
    skeletonRoot.position.copy(skeletonBasePosition);
    skeletonRoot.rotation.y = -Math.PI / 2;
    skeletonRoot.scale.set(1, 1, 1);
    window.scene.add(skeletonRoot);

    cigarettePivot = new THREE.Group();
    cigarettePivot.position.set(30, 385, 10);
    cigarettePivot.rotation.set(0.08, 1, -0.20);
    skeletonRoot.add(cigarettePivot);
}

function loadSkeletonModel() {
    var loader = new OBJLoader();

    loader.load('newskeleton.obj', function (obj) {
        skeletonModel = obj;

        skeletonNormalMaterial = new THREE.MeshNormalMaterial({
            side: THREE.DoubleSide
        });

        skeletonBoneMaterial = buildSkeletonMaterial();

        obj.traverse(function (child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.frustumCulled = false;

                if (child.geometry) {
                    child.geometry.computeBoundingBox();
                    child.geometry.computeBoundingSphere();
                    child.geometry.computeVertexNormals();
                }
            }
        });

        var bbox = new THREE.Box3().setFromObject(obj);
        var size = new THREE.Vector3();
        var center = new THREE.Vector3();
        bbox.getSize(size);
        bbox.getCenter(center);

        obj.position.set(-center.x, -center.y, -center.z);

        var maxDim = Math.max(size.x, size.y, size.z);
        var targetSize = 260;
        var scale = targetSize / maxDim;
        obj.scale.setScalar(scale);

        obj.rotation.x = -Math.PI / 2;
        obj.rotation.y = Math.PI;
        obj.rotation.z = 0;

        skeletonRoot.add(obj);

        var bbox2 = new THREE.Box3().setFromObject(obj);
        var center2 = new THREE.Vector3();
        bbox2.getCenter(center2);

        obj.position.x -= center2.x;
        obj.position.z -= center2.z;

        var bbox3 = new THREE.Box3().setFromObject(obj);
        obj.position.y -= bbox3.min.y;
        obj.position.y += 10;

        applySkeletonMaterial();

        camera.position.set(0, 300, 900);
        camera.near = 0.1;
        camera.far = 10000;
        camera.updateProjectionMatrix();

        cameraControls.target.set(0, 120, 0);
        cameraControls.update();
    }, undefined, function (err) {
        console.error("Erreur chargement OBJ:", err);
    });
}

function createCigarette() {
    cigaretteGroup = new THREE.Group();

    var paperMat = new THREE.MeshPhongMaterial({
        color: 0xf0e8de,
        map: textures.paper,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.05, 0.05),
        specular: 0x5b5650,
        shininess: 8
    });

    var filterMat = new THREE.MeshPhongMaterial({
        color: 0xcaa06d,
        specular: 0x5d4632,
        shininess: 12,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.04, 0.04)
    });

    var ashMat = new THREE.MeshPhongMaterial({
        color: 0xb6b2ab,
        map: textures.ash,
        specular: 0x444444,
        shininess: 3,
        transparent: false
    });

    var emberMat = new THREE.MeshPhongMaterial({
        color: 0xaa2a12,
        emissive: 0xff6a1e,
        emissiveIntensity: 0.6,
        specular: 0xffcc88,
        shininess: 36
    });

    cigaretteBody = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 78, 20, 1), paperMat);
    cigaretteBody.rotation.z = Math.PI / 2;
    cigaretteBody.position.x = 48;
    cigaretteBody.castShadow = true;
    cigaretteBody.receiveShadow = true;
    cigaretteGroup.add(cigaretteBody);

    cigaretteFilter = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 18, 20, 1), filterMat);
    cigaretteFilter.rotation.z = Math.PI / 2;
    cigaretteFilter.position.x = 0;
    cigaretteFilter.castShadow = true;
    cigaretteFilter.receiveShadow = true;
    cigaretteGroup.add(cigaretteFilter);

    cigaretteAsh = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.0, 9, 12, 1), ashMat);
    cigaretteAsh.rotation.z = Math.PI / 2;
    cigaretteAsh.position.x = 92;
    cigaretteAsh.castShadow = true;
    cigaretteGroup.add(cigaretteAsh);

    emberMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 6, 16, 1), emberMat);
    emberMesh.rotation.z = Math.PI / 2;
    emberMesh.position.x = 98;
    emberMesh.castShadow = false;
    cigaretteGroup.add(emberMesh);

    var glowMat = new THREE.SpriteMaterial({
        map: textures.ember,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false
    });

    emberGlow = new THREE.Sprite(glowMat);
    emberGlow.position.set(102, 0, 0);
    emberGlow.scale.set(24, 24, 24);
    cigaretteGroup.add(emberGlow);

    cigaretteGroup.rotation.z = 0.05;
    cigarettePivot.add(cigaretteGroup);
}

function createSmokeEmitter() {
    smokeEmitterGroup = new THREE.Group();
    smokeEmitterGroup.position.set(102, 0, 0);
    cigaretteGroup.add(smokeEmitterGroup);

    for (var i = 0; i < 28; i++) {
        var mat = new THREE.SpriteMaterial({
            map: textures.smoke,
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            color: 0xd7d3cf,
            fog: true
        });
        var sprite = new THREE.Sprite(mat);
        var scale = 16 + Math.random() * 10;
        sprite.scale.set(scale, scale, scale);
        smokeEmitterGroup.add(sprite);

        smokeParticles.push({
            sprite: sprite,
            baseScale: scale,
            angle: Math.random() * Math.PI * 2,
            radius: 2 + Math.random() * 5,
            verticalOffset: Math.random() * 8,
            life: Math.random(),
            speed: 0.18 + Math.random() * 0.32,
            sway: 4 + Math.random() * 10
        });
    }
}

function createAtmosphericDust() {
    for (var i = 0; i < 22; i++) {
        var dustMat = new THREE.SpriteMaterial({
            map: textures.smoke,
            transparent: true,
            opacity: 0.04 + Math.random() * 0.05,
            depthWrite: false,
            color: 0xa59483,
            fog: true
        });
        var dust = new THREE.Sprite(dustMat);
        var scale = 20 + Math.random() * 26;
        dust.scale.set(scale, scale, scale);
        dust.position.set(
            -170 + Math.random() * 340,
            70 + Math.random() * 560,
            -30 + Math.random() * 140
        );
        window.scene.add(dust);
        animatedObjects.push({
            kind: 'dust',
            object: dust,
            baseX: dust.position.x,
            baseY: dust.position.y,
            phase: Math.random() * Math.PI * 2,
            speed: 0.2 + Math.random() * 0.4
        });
    }
}

function createHelpers() {
    helperGroup = new THREE.Group();
    window.scene.add(helperGroup);
    refreshHelpers();
}

function refreshHelpers() {
    if (!helperGroup) {
        return;
    }

    while (helperGroup.children.length > 0) {
        helperGroup.remove(helperGroup.children[0]);
    }

    if (ground && groundPlane) {
        Coordinates.drawGround({ size: 600, scale: 0.01 });
    }
    if (gridX) {
        helperGroup.add(new THREE.GridHelper(900, 18, 0x6b5b52, 0x2f2622));
    }
    if (gridY) {
        var gY = new THREE.GridHelper(900, 18, 0x6e5d71, 0x312633);
        gY.rotation.z = Math.PI / 2;
        helperGroup.add(gY);
    }
    if (gridZ) {
        var gZ = new THREE.GridHelper(900, 18, 0x8a7c5f, 0x3b3227);
        gZ.rotation.x = Math.PI / 2;
        helperGroup.add(gZ);
    }
    if (axes) {
        helperGroup.add(new THREE.AxesHelper(180));
    }
}

function fillScene() {
    window.scene = new THREE.Scene();
    window.scene.fog = new THREE.Fog(0x0d0b0a, 480, 1480);
    createProceduralTextures();
    window.scene.background = createStarryNightSkybox();
    createBackground();
    createLights();
    createMirror();
    createSkeletonRoot();
    loadSkeletonModel();
    createCigarette();
    createSmokeEmitter();
    createAtmosphericDust();
    createHelpers();
}

function init() {
    var container = document.getElementById('webGL');
    var canvasWidth = container.clientWidth;
    var canvasHeight = container.clientHeight;
    var canvasRatio = canvasWidth / canvasHeight;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.setClearColor(0x090807, 1.0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    if (THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    camera = new THREE.PerspectiveCamera(36, canvasRatio, 1, 5000);
    camera.position.set(-95, 270, 610);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(0, 235, 40);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;
    cameraControls.minDistance = 260;
    cameraControls.maxDistance = 1100;
    cameraControls.maxPolarAngle = Math.PI * 0.56;

    window.addEventListener('resize', resizeRendererToDisplaySize, false);
}

function resizeRendererToDisplaySize() {
    if (!renderer || !camera) {
        return;
    }

    var container = document.getElementById('webGL');
    var width = container.clientWidth;
    var height = container.clientHeight;

    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

function addToDOM() {
    var container = document.getElementById('webGL');
    var canvas = container.getElementsByTagName('canvas');
    if (canvas.length > 0) {
        container.removeChild(canvas[0]);
    }
    container.appendChild(renderer.domElement);
}

function setCameraPreset(name) {
    var presets = {
        'Profil': {
            position: new THREE.Vector3(0, 300, 900),
            target: new THREE.Vector3(0, 200, 0)
        },
        'Technique': {
            position: new THREE.Vector3(-400, 400, 500),
            target: new THREE.Vector3(100, 200, 50)
        }
    };
    var preset = presets[name] || presets.Profil;
    camera.position.copy(preset.position);
    cameraControls.target.copy(preset.target);
    cameraControls.update();
}

function updateLighting(elapsed) {
    if (!effectController || !keyLight || !ambientLight) {
        return;
    }

    keyLight.intensity = effectController.keyIntensity;
    fillLight.intensity = effectController.fillIntensity;
    rimLight.intensity = effectController.rimIntensity;
    ambientLight.intensity = effectController.ambientIntensity;

    var emberPulse = 0.85 + Math.sin(elapsed * 10.0) * 0.15;
    emberLight.intensity = effectController.enableSmoke ? effectController.emberLightIntensity * emberPulse : 0.12;

    var az = effectController.azimuth * Math.PI / 180;
    var alt = effectController.altitude * Math.PI / 180;
    var dist = 820;

    keyLight.position.set(
        Math.sin(az) * Math.cos(alt) * dist,
        320 + Math.sin(alt) * dist,
        Math.cos(az) * Math.cos(alt) * dist
    );
    keyLight.target.position.set(0, 230, 20);
    keyLight.target.updateMatrixWorld();
}

function updateEffects() {
    if (!effectController) {
        return;
    }

    window.scene.fog = effectController.enableFog
        ? new THREE.Fog(0x0d0b0a, effectController.fogNear, effectController.fogFar)
        : null;

    if (mirrorSurface) {
        mirrorSurface.visible = effectController.enableMirror;
    }
    if (groundPlane) {
        groundPlane.visible = effectController.showGround;
    }
    if (helperGroup) {
        refreshHelpers();
    }
}

function updateCigarettePlacement() {
    if (!skeletonRoot || !cigarettePivot || !cigaretteGroup) {
        return;
    }

    skeletonRoot.position.x = skeletonBasePosition.x + effectController.cigaretteDepth;
    skeletonRoot.position.y = skeletonBasePosition.y + effectController.cigaretteLift;
    skeletonRoot.position.z = skeletonBasePosition.z + effectController.cigaretteSide;

    cigarettePivot.rotation.y = 1 + THREE.MathUtils.degToRad(effectController.cigaretteYaw);
    cigaretteGroup.rotation.z = THREE.MathUtils.degToRad(effectController.cigaretteRoll);
}

function updateSmoke(elapsed, delta) {
    if (!smokeParticles.length || !effectController) {
        return;
    }

    var active = effectController.enableSmoke;

    for (var i = 0; i < smokeParticles.length; i++) {
        var p = smokeParticles[i];
        if (active) {
            p.life += delta * p.speed * effectController.smokeSpeed;
            if (p.life > 1.0) {
                p.life = 0.0;
                p.angle = Math.random() * Math.PI * 2;
                p.radius = 2 + Math.random() * 5;
                p.verticalOffset = Math.random() * 6;
            }

            var rise = p.life * effectController.smokeHeight;
            var drift = p.life * p.sway * effectController.smokeSpread;
            var pulse = 1.0 + p.life * 1.8;

            p.sprite.position.set(
                Math.cos(p.angle + elapsed * 0.4) * (p.radius + drift * 0.10),
                rise + p.verticalOffset,
                Math.sin(p.angle + elapsed * 0.33) * (p.radius * 0.4 + drift * 0.06)
            );

            var scale = p.baseScale * pulse;
            p.sprite.scale.set(scale, scale, scale);
            p.sprite.material.opacity = (1.0 - p.life) * 0.26 * effectController.smokeOpacity;
            p.sprite.material.color.setRGB(
                0.78 + p.life * 0.08,
                0.77 + p.life * 0.08,
                0.75 + p.life * 0.08
            );
        } else {
            p.sprite.material.opacity *= 0.88;
        }
    }

    var inhaleFactor = active ? 1.0 : 0.35;
    emberGlow.material.opacity = 0.45 + Math.sin(elapsed * 12.0) * 0.12 * inhaleFactor + inhaleFactor * 0.32;
    emberGlow.scale.setScalar(18 + inhaleFactor * 10 + Math.sin(elapsed * 9.0) * 2.5);
    emberMesh.material.emissiveIntensity = 0.35 + inhaleFactor * 0.95 + Math.sin(elapsed * 14.0) * 0.08;
}

function animateSecondaryObjects(elapsed) {
    for (var i = 0; i < animatedObjects.length; i++) {
        var item = animatedObjects[i];
        if (item.kind === 'dust') {
            item.object.position.x = item.baseX + Math.cos(elapsed * item.speed + item.phase) * 8;
            item.object.position.y = item.baseY + Math.sin(elapsed * item.speed * 0.8 + item.phase) * 12;
            item.object.material.opacity = 0.03 + (Math.sin(elapsed * item.speed + item.phase) * 0.02 + 0.02);
        }
    }

    if (effectController && effectController.animateScene && skeletonRoot) {
        skeletonRoot.position.y += Math.sin(elapsed * 1.35) * 3.8;
        skeletonRoot.position.x += Math.sin(elapsed * 0.9) * 2.4;
        skeletonRoot.rotation.z = Math.sin(elapsed * 0.7) * 0.025;
        skeletonRoot.rotation.x = Math.sin(elapsed * 1.1) * 0.018;

        if (cigarettePivot) {
            cigarettePivot.rotation.x = 0.08 + Math.sin(elapsed * 1.5) * 0.035;
            cigarettePivot.rotation.z = -0.20 + Math.sin(elapsed * 1.1 + 0.8) * 0.03;
        }
    } else if (skeletonRoot) {
        skeletonRoot.rotation.z = 0;
        skeletonRoot.rotation.x = 0;
        if (cigarettePivot) {
            cigarettePivot.rotation.x = 0.08;
            cigarettePivot.rotation.z = -0.20;
        }
    }
}

function animate() {
    window.requestAnimationFrame(animate);
    render();
}

function render() {
    clock.update();
    var delta = clock.getDelta();
    var elapsed = clock.getElapsed();
    cameraControls.update(delta);

    if (effectController) {
        if (
            effectController.newGridX !== gridX ||
            effectController.newGridY !== gridY ||
            effectController.newGridZ !== gridZ ||
            effectController.newAxes !== axes ||
            effectController.showGround !== ground
        ) {
            gridX = effectController.newGridX;
            gridY = effectController.newGridY;
            gridZ = effectController.newGridZ;
            axes = effectController.newAxes;
            ground = effectController.showGround;
            refreshHelpers();
        }

        updateLighting(elapsed);
        updateEffects();
        updateCigarettePlacement();
        animateSecondaryObjects(elapsed);
        updateSmoke(elapsed, delta);
    }

    renderer.render(window.scene, camera);
}

function setupGui() {
    effectController = {
        newGridX: false,
        newGridY: false,
        newGridZ: false,
        newAxes: false,
        showGround: true,
        cameraPreset: 'Tableau',

        azimuth: 28,
        altitude: 24,
        keyIntensity: 2.7,
        fillIntensity: 0.85,
        rimIntensity: 0.65,
        ambientIntensity: 1.35,

        enableFog: true,
        fogNear: 480,
        fogFar: 1480,
        enableMirror: true,

        enableSmoke: true,
        smokeOpacity: 1.0,
        smokeHeight: 120,
        smokeSpread: 1.0,
        smokeSpeed: 1.0,

        cigaretteDepth: 0,
        cigaretteLift: 0,
        cigaretteSide: 0,
        cigaretteYaw: 0,
        cigaretteRoll: 3,

        emberLightIntensity: 1.9,
        animateScene: true,

        multicolorSkeleton: true
    };

    var gui = new dat.GUI();

    var viewFolder = gui.addFolder('Vue');
    viewFolder.add(effectController, 'cameraPreset', ['Tableau', 'Technique'])
        .name('Camera')
        .onChange(setCameraPreset);
    viewFolder.add(effectController, 'newGridX').name('Grille XZ');
    viewFolder.add(effectController, 'newGridY').name('Grille YZ');
    viewFolder.add(effectController, 'newGridZ').name('Grille XY');
    viewFolder.add(effectController, 'newAxes').name('Axes');
    viewFolder.add(effectController, 'showGround').name('Socle');

    var lightFolder = gui.addFolder('Lumiere');
    lightFolder.add(effectController, 'azimuth', -180, 180).name('Azimuth');
    lightFolder.add(effectController, 'altitude', -10, 80).name('Altitude');
    lightFolder.add(effectController, 'keyIntensity', 0, 5).name('Key');
    lightFolder.add(effectController, 'fillIntensity', 0, 3).name('Fill');
    lightFolder.add(effectController, 'rimIntensity', 0, 3).name('Rim');
    lightFolder.add(effectController, 'ambientIntensity', 0, 3).name('Ambient');
    lightFolder.add(effectController, 'emberLightIntensity', 0, 4).name('Braise');

    var skeletonFolder = gui.addFolder('Squelette');
    skeletonFolder.add(effectController, 'multicolorSkeleton')
        .name('Multicolore')
        .onChange(function () {
            applySkeletonMaterial();
        });

    var cigaretteFolder = gui.addFolder('Cigarette');
    cigaretteFolder.add(effectController, 'cigaretteDepth', -300, 300).name('Avance/recul');
    cigaretteFolder.add(effectController, 'cigaretteLift', -300, 300).name('Hauteur');
    cigaretteFolder.add(effectController, 'cigaretteSide', -300, 300).name('Lateral');
    cigaretteFolder.add(effectController, 'cigaretteYaw', -30, 30).name('Yaw');
    cigaretteFolder.add(effectController, 'cigaretteRoll', -20, 20).name('Roll');

    var smokeFolder = gui.addFolder('Fumee');
    smokeFolder.add(effectController, 'enableSmoke').name('Active');
    smokeFolder.add(effectController, 'smokeOpacity', 0, 2).name('Opacite');
    smokeFolder.add(effectController, 'smokeHeight', 40, 220).name('Hauteur');
    smokeFolder.add(effectController, 'smokeSpread', 0.2, 3).name('Dispersion');
    smokeFolder.add(effectController, 'smokeSpeed', 0.2, 3).name('Vitesse');

    var effectFolder = gui.addFolder('Effets');
    effectFolder.add(effectController, 'enableFog').name('Brouillard');
    effectFolder.add(effectController, 'fogNear', 100, 1000).name('Fog near');
    effectFolder.add(effectController, 'fogFar', 400, 2500).name('Fog far');
    effectFolder.add(effectController, 'enableMirror').name('Miroir');
    effectFolder.add(effectController, 'animateScene').name('Animation');

    viewFolder.open();
    lightFolder.open();
    skeletonFolder.open();
    cigaretteFolder.open();
    smokeFolder.open();
    effectFolder.open();
}

try {
    init();
    fillScene();
    setupGui();
    addToDOM();
    setCameraPreset('Profil');
    animate();
} catch (e) {
    console.error(e);
    if (typeof $ !== 'undefined') {
        $('#webGL').append('Erreur WebGL : ' + e);
    }
}
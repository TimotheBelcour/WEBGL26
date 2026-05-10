"use strict";
////////////////////////////////////////////////////////////////////////////////
/*global window, document, $*/
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {dat} from '../lib/dat.gui.min.js';
import Stats from 'three/addons/libs/stats.module.js';

var camera, light, ambientLight, renderer, cameraControls, effectController, stats;
var clock = {
    startTime: performance.now(),
    oldTime: performance.now(),
    getDelta: function() {
        var newTime = performance.now();
        var diff = (newTime - this.oldTime) / 1000;
        this.oldTime = newTime;
        return diff;
    },
    getElapsed: function() {
        return (performance.now() - this.startTime) / 1000;
    },
    update: function() {} // Dummy update to prevent errors
};
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
var helperGroup, floorMesh, glassMaterial, mirrorSurface, skyDome, environmentMap;
var textures = {};
var animatedObjects = [];
var flowerSprites = [];

window.scene = new THREE.Scene();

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

function createNormalTexture() {
    return makeCanvasTexture(128, 128, function(context, width, height) {
        context.fillStyle = 'rgb(128,128,255)';
        context.fillRect(0, 0, width, height);

        for (var y = 0; y < height; y += 8) {
            var tone = 118 + Math.sin(y * 0.25) * 18;
            context.fillStyle = 'rgb(' + tone + ',132,255)';
            context.fillRect(0, y, width, 3);
        }

        for (var i = 0; i < 55; i++) {
            var x = Math.random() * width;
            var lineY = Math.random() * height;
            context.strokeStyle = 'rgba(95,135,255,0.45)';
            context.beginPath();
            context.moveTo(x, lineY);
            context.bezierCurveTo(x + 20, lineY - 12, x + 50, lineY + 18, x + 90, lineY);
            context.stroke();
        }
    }, 4, 4);
}

function createWoodNormalTexture() {
    return makeCanvasTexture(256, 256, function(context, width, height) {
        context.fillStyle = 'rgb(128,128,255)';
        context.fillRect(0, 0, width, height);

        for (var y = 0; y < height; y += 4) {
            var tone = 118 + Math.sin(y * 0.15) * 20;
            context.fillStyle = 'rgb(' + tone + ',132,255)';
            context.fillRect(0, y, width, 2 + Math.random() * 2);
        }

        for (var i = 0; i < 200; i++) {
            var x = Math.random() * width;
            var lineY = Math.random() * height;
            var length = 10 + Math.random() * 40;
            context.fillStyle = (Math.random() > 0.5) ? 'rgba(90,128,255,0.45)' : 'rgba(166,128,255,0.45)';
            context.fillRect(x, lineY, 1 + Math.random() * 2, length);
        }
        
        for (var k = 0; k < 6; k++) {
            var kx = Math.random() * width;
            var ky = Math.random() * height;
            context.beginPath();
            context.ellipse(kx, ky, 4 + Math.random() * 4, 16 + Math.random() * 12, 0, 0, Math.PI * 2);
            context.fillStyle = 'rgba(80,128,255,0.5)';
            context.fill();
            context.lineWidth = 1.5;
            context.strokeStyle = 'rgba(100,128,255,0.3)';
            context.stroke();
        }
    }, 4, 4);
}

function createSpecularTexture() {
    return makeCanvasTexture(96, 96, function(context, width, height) {
        var gradient = context.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, '#202020');
        gradient.addColorStop(0.42, '#646464');
        gradient.addColorStop(0.58, '#d6d6d6');
        gradient.addColorStop(1, '#242424');
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);

        context.fillStyle = 'rgba(255,255,255,0.35)';
        for (var i = 0; i < 16; i++) {
            context.fillRect(Math.random() * width, Math.random() * height, 2 + Math.random() * 5, height * 0.35);
        }
    }, 2, 2);
}

function createLeafAlphaTexture() {
    return makeCanvasTexture(96, 64, function(context, width, height) {
        context.fillStyle = 'black';
        context.fillRect(0, 0, width, height);
        context.fillStyle = 'white';
        context.beginPath();
        context.ellipse(width * 0.5, height * 0.5, width * 0.43, height * 0.22, -0.45, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = 'rgba(255,255,255,0.8)';
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(width * 0.18, height * 0.6);
        context.lineTo(width * 0.82, height * 0.38);
        context.stroke();
    }, 1, 1);
}

function createFlowerSpriteTexture() {
    return makeCanvasTexture(96, 96, function(context, width, height) {
        context.clearRect(0, 0, width, height);
        context.translate(width / 2, height / 2);

        for (var i = 0; i < 8; i++) {
            context.rotate(Math.PI / 4);
            var gradient = context.createRadialGradient(0, -18, 4, 0, -18, 26);
            gradient.addColorStop(0, 'rgba(120,135,255,0.95)');
            gradient.addColorStop(1, 'rgba(76,54,158,0)');
            context.fillStyle = gradient;
            context.beginPath();
            context.ellipse(0, -18, 11, 23, 0, 0, Math.PI * 2);
            context.fill();
        }

        context.fillStyle = 'rgba(245,205,88,0.96)';
        context.beginPath();
        context.arc(0, 0, 9, 0, Math.PI * 2);
        context.fill();
    }, 1, 1);
}

function createSkyTexture() {
    return makeCanvasTexture(512, 256, function(context, width, height) {
        var gradient = context.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, '#226aa8'); // Vivid bright blue
        gradient.addColorStop(0.35, '#4db6d9'); // Bright cyan
        gradient.addColorStop(0.65, '#f0d06b'); // Warm glowing horizon
        gradient.addColorStop(1, '#cd845c'); // Deep orange/pink lower
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);

        context.fillStyle = 'rgba(255,245,210,0.6)';
        context.beginPath();
        context.arc(width * 0.62, height * 0.43, 62, 0, Math.PI * 2);
        context.fill();

        // Stylized painterly clouds
        context.fillStyle = 'rgba(255,235,240,0.5)'; // Brighter clouds
        for (var i = 0; i < 40; i++) {
            var cx = Math.random() * width;
            var cy = height * 0.1 + Math.random() * height * 0.4;
            var cr = 20 + Math.random() * 50;
            context.beginPath();
            context.ellipse(cx, cy, cr, cr * 0.4, 0, 0, Math.PI * 2);
            context.fill();
        }
    }, 1, 1);
}

function makeCubeFace(top, bottom, sun) {
    var canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    var context = canvas.getContext('2d');
    var gradient = context.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);

    if (sun) {
        var lightGradient = context.createRadialGradient(40, 24, 4, 40, 24, 32);
        lightGradient.addColorStop(0, 'rgba(255,235,150,1)');
        lightGradient.addColorStop(1, 'rgba(255,235,150,0)');
        context.fillStyle = lightGradient;
        context.fillRect(0, 0, 64, 64);
    }

    return canvas;
}

function createEnvironmentMap() {
    var cubeTexture = new THREE.CubeTexture([
        makeCubeFace('#f1c16a', '#6f6f8f', true),
        makeCubeFace('#2d3858', '#15172a', false),
        makeCubeFace('#304465', '#e0ad57', true),
        makeCubeFace('#1c2238', '#0d0f18', false),
        makeCubeFace('#384f74', '#f0c86b', true),
        makeCubeFace('#141522', '#4c4252', false)
    ]);
    if (THREE.SRGBColorSpace) {
        cubeTexture.colorSpace = THREE.SRGBColorSpace;
    }
    cubeTexture.needsUpdate = true;
    return cubeTexture;
}

function createBrushTexture(baseColor, brushColor, width, height) {
    return makeCanvasTexture(width || 512, height || 512, function(context, w, h) {
        // Base coat
        context.fillStyle = baseColor;
        context.fillRect(0, 0, w, h);
        
        // Helper to vary hex color slightly to simulate paint mixing
        function varyColor(hex, variance) {
            var r = parseInt(hex.slice(1, 3), 16);
            var g = parseInt(hex.slice(3, 5), 16);
            var b = parseInt(hex.slice(5, 7), 16);
            r = Math.max(0, Math.min(255, r + (Math.random() - 0.5) * variance));
            g = Math.max(0, Math.min(255, g + (Math.random() - 0.5) * variance));
            b = Math.max(0, Math.min(255, b + (Math.random() - 0.5) * variance));
            return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
        }

        // Layer 1: Broad background strokes (Matisse style flat-ish filling)
        context.lineCap = 'round';
        context.lineJoin = 'round';
        
        for (var l = 0; l < 3; l++) {
            var count = (l === 0) ? 200 : (l === 1 ? 300 : 400); // More strokes for top layers
            var maxLen = (l === 0) ? 150 : (l === 1 ? 100 : 50);
            var maxThick = (l === 0) ? 30 : (l === 1 ? 15 : 6);
            var alpha = (l === 0) ? 0.3 : (l === 1 ? 0.5 : 0.7);
            var colorBase = (l === 0) ? baseColor : brushColor;
            var variance = (l === 0) ? 20 : 40; // More color variety on top

            context.globalAlpha = alpha;

            for (var i = 0; i < count; i++) {
                var x = Math.random() * w;
                var y = Math.random() * h;
                var len = 10 + Math.random() * maxLen;
                var thick = 2 + Math.random() * maxThick;
                
                // Matisse often painted with distinct directional but slightly chaotic strokes
                var angle = (Math.random() - 0.5) * 0.8;
                
                context.save();
                context.translate(x, y);
                context.rotate(angle);
                
                context.strokeStyle = varyColor(colorBase, variance);
                context.lineWidth = thick;
                
                context.beginPath();
                // Curved sweeping brush stroke
                var curveY = (Math.random() - 0.5) * 20;
                context.moveTo(-len/2, 0);
                context.quadraticCurveTo(0, curveY, len/2, 0);
                context.stroke();
                
                context.restore();
            }
        }
        
        // Add minimal canvas texture noise (faint weave)
        context.fillStyle = 'rgba(0,0,0,0.015)';
        for(var nx=0; nx<w; nx+=4) {
            context.fillRect(nx, 0, 1, h);
        }
        for(var ny=0; ny<h; ny+=4) {
            context.fillRect(0, ny, w, 1);
        }
        
        context.globalAlpha = 1.0;
    }, 4, 4);
}

function createDustTexture() {
    return makeCanvasTexture(32, 32, function(context, width, height) {
        var gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, 'rgba(255,240,180,0.8)');
        gradient.addColorStop(0.3, 'rgba(255,240,180,0.2)');
        gradient.addColorStop(1, 'rgba(255,240,180,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
    }, 1, 1);
}

function createProceduralTextures() {
    textures.dust = createDustTexture();


    textures.normal = createNormalTexture();
    textures.woodNormal = createWoodNormalTexture();
    textures.specular = createSpecularTexture();
    textures.leafAlpha = createLeafAlphaTexture();
    textures.flowerSprite = createFlowerSpriteTexture();
    textures.sky = createSkyTexture();
    environmentMap = createEnvironmentMap();
    
    // Matisse style painted textures
    // Wall: pale blue/green with subtle tone variations
    textures.wallPaint = createBrushTexture('#859db5', '#577c95');
    // Floor/windowsill: warm terracotta/coral
    textures.floorPaint = createBrushTexture('#d7836d', '#bc614c');
    // Window frames: bright vivid teal
    textures.framePaint = createBrushTexture('#3e7d8d', '#295b68');
}

function addBox(parent, width, height, depth, x, y, z, material, castShadow, receiveShadow) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow !== false;
    mesh.receiveShadow = receiveShadow !== false;
    parent.add(mesh);
    return mesh;
}

function createSkybox() {
    var skyMaterial = new THREE.MeshBasicMaterial({
        map: textures.sky,
        side: THREE.BackSide,
        fog: false
    });
    skyDome = new THREE.Mesh(new THREE.SphereGeometry(4800, 48, 24), skyMaterial);
    skyDome.position.set(0, 900, 0);
    window.scene.add(skyDome);
    window.scene.background = new THREE.Color(0x11131a);
    window.scene.environment = environmentMap;
}

function fillScene() {
    window.scene.fog = new THREE.Fog(0x151723, 900, 3600);

    createProceduralTextures();
    createSkybox();

    ambientLight = new THREE.AmbientLight(0x3d4565, 0.86);
    window.scene.add(ambientLight);

    light = new THREE.DirectionalLight(0xffeedd, 3.5);
    light.position.set(820, 900, 1220);
    light.castShadow = true;
    light.shadow.mapSize.width = 2048;
    light.shadow.mapSize.height = 2048;
    light.shadow.camera.near = 200;
    light.shadow.camera.far = 4500;
    light.shadow.camera.left = -1200;
    light.shadow.camera.right = 1200;
    light.shadow.camera.top = 1200;
    light.shadow.camera.bottom = -1200;
    light.shadow.bias = -0.0005;

    light.target.position.set(-200, 200, -100);
    window.scene.add(light.target);
    window.scene.add(light);

    var maison = new THREE.Object3D();
    createMaison(maison);
    window.scene.add(maison);

    DrawChest();
    createFlowerBox();
    createFlowers();
    createMirror();
    createDustParticles();
    createHelpers();
}

function init() {
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x11131a, 1.0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    if (THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    camera = new THREE.PerspectiveCamera(48, 1, 1, 20000);
    camera.position.set(-430, 395, -660);

    stats = new Stats();
    if (stats.showPanel) {
        stats.showPanel(0);
    }
    stats.domElement.style.position = 'absolute';
    stats.domElement.style.top = '10px';
    stats.domElement.style.left = '10px';
    stats.domElement.style.zIndex = 100;
    stats.domElement.style.display = 'none';

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(130, 430, 440);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;

    window.addEventListener('resize', resizeRendererToDisplaySize);
}

function createSol(bsol) {
    var floorMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        specular: 0x332c35,
        shininess: 24,
        map: textures.floorPaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.18, 0.18)
    });

    floorMesh = addBox(bsol, 1200, 10, 1200, 0, -5, 0, floorMaterial, false, true);
}

function createMur(bmur) {
    var wallMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        specular: 0x252a42,
        specularMap: textures.specular,
        shininess: 14,
        map: textures.wallPaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.12, 0.12)
    });
    var darkWallMaterial = wallMaterial.clone();
    darkWallMaterial.color.set(0xaaaaaa); // Darker base to darken the paint texture

    addBox(bmur, 25, 1000, 1200, -510, 500, 0, darkWallMaterial, true, true);
    addBox(bmur, 25, 1000, 1200, 520, 500, 0, wallMaterial, true, true);

    addBox(bmur, 540, 1000, 35, -230, 500, 520, wallMaterial, true, true);
    addBox(bmur, 80, 1000, 35, 480, 500, 520, wallMaterial, true, true);
    addBox(bmur, 400, 120, 35, 240, 960, 520, wallMaterial, true, true);
    addBox(bmur, 400, 280, 35, 240, 130, 520, wallMaterial, true, true);
}

function createWindow(bwindow) {
    // Window frames: bright vivid teal
    var windowMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        specular: 0xd5b16a,
        specularMap: textures.specular,
        shininess: 46,
        map: textures.framePaint,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.38, 0.38),
        envMap: environmentMap,
        reflectivity: 0.12
    });

    glassMaterial = new THREE.MeshPhongMaterial({
        color: 0xaaccff, // Cool blue/cyan tint for the glass based on the painting
        specular: 0xffffff,
        specularMap: textures.specular,
        shininess: 110,
        opacity: 0.45,
        transparent: true,
        side: THREE.DoubleSide,
        envMap: environmentMap,
        reflectivity: 0.78,
        depthWrite: false
    });

    addBox(bwindow, 440, 48, 55, 240, 258, 502, windowMaterial, true, true);
    addBox(bwindow, 440, 48, 55, 240, 912, 502, windowMaterial, true, true);
    addBox(bwindow, 52, 650, 55, 30, 585, 502, windowMaterial, true, true);
    addBox(bwindow, 52, 650, 55, 450, 585, 502, windowMaterial, true, true);
    addBox(bwindow, 22, 640, 42, 240, 585, 502, windowMaterial, true, true);
    addBox(bwindow, 400, 20, 42, 240, 480, 502, windowMaterial, true, true);
    addBox(bwindow, 400, 20, 42, 240, 695, 502, windowMaterial, true, true);

    var paneGeometry = new THREE.PlaneGeometry(180, 185);
    var panePositions = [
        [140, 370], [340, 370],
        [140, 585], [340, 585],
        [140, 800], [340, 800]
    ];

    for (var i = 0; i < panePositions.length; i++) {
        var pane = new THREE.Mesh(paneGeometry, glassMaterial);
        pane.position.set(panePositions[i][0], panePositions[i][1], 486);
        pane.receiveShadow = false;
        pane.castShadow = false;
        bwindow.add(pane);
    }

    var glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xffd465,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false
    });
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(430, 650), glowMaterial);
    glow.position.set(240, 585, 482);
    bwindow.add(glow);
}

function createPlafond(bplafond) {
    var ceilingMaterial = new THREE.MeshPhongMaterial({
        color: 0x171824,
        specular: 0x26283a,
        shininess: 10,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.08, 0.08)
    });
    addBox(bplafond, 1200, 24, 1200, 0, 1010, 0, ceilingMaterial, true, true);
}

function createMaison(bmaison) {
    var mur = new THREE.Object3D();
    var sol = new THREE.Object3D();
    var plafond = new THREE.Object3D();
    var windowGroup = new THREE.Object3D();

    createSol(sol);
    createMur(mur);
    createPlafond(plafond);
    createWindow(windowGroup);

    bmaison.add(sol);
    bmaison.add(mur);
    bmaison.add(plafond);
    bmaison.add(windowGroup);
}

function DrawChest() {
    var loader = new THREE.TextureLoader();
    var textureChest = loader.load('Texture/texture_coffre.webp');
    textureChest.wrapS = THREE.ClampToEdgeWrapping;
    textureChest.wrapT = THREE.ClampToEdgeWrapping;
    textureChest.repeat.set(1, 1);
    if (THREE.SRGBColorSpace) {
        textureChest.colorSpace = THREE.SRGBColorSpace;
    }

    var chestMaterial = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        specular: 0x666666,
        shininess: 30,
        map: textureChest,
        normalMap: new THREE.TextureLoader().load('Texture/normal_map_bois.jpeg'),
        normalScale: new THREE.Vector2(0.5, 0.5)
    });

    var ironMaterial = new THREE.MeshPhongMaterial({
        color: 0xb7b1a8,
        specular: 0xffffff,
        specularMap: textures.specular,
        shininess: 120,
        envMap: environmentMap,
        reflectivity: 0.58
    });

    addBox(window.scene, 810, 240, 250, 75, 120, 345, chestMaterial, true, true);
    
    // Overhanging lid to make it look like a real trunk
    addBox(window.scene, 840, 30, 270, 75, 255, 345, chestMaterial, true, true);
    
    // Iron straps / bands wrapping around the chest
    addBox(window.scene, 26, 272, 260, -200, 136, 345, ironMaterial, true, true);
    addBox(window.scene, 26, 272, 260, 350, 136, 345, ironMaterial, true, true);
    


    var lock = addBox(window.scene, 36, 56, 12, 75, 230, 222, ironMaterial, true, false);
    lock.rotation.z = -0.04;

    createBasket(400, 304, 336); // Basket properly on the far left (+X)
}

function createFlowerBox() {
    var flowerBoxMaterial = new THREE.MeshPhongMaterial({
        color: 0x5f3c24,
        specular: 0xb8814b,
        shininess: 44,
        normalMap: new THREE.TextureLoader().load('Texture/normal_map_bois.jpeg'),
        normalScale: new THREE.Vector2(0.45, 0.45)
    });
    var soilMaterial = new THREE.MeshPhongMaterial({ color: 0x21170f, specular: 0x2d2118, shininess: 12 });
    var ironMaterial = new THREE.MeshPhongMaterial({
        color: 0xb7b1a8,
        specular: 0xffffff,
        specularMap: textures.specular,
        shininess: 120,
        envMap: environmentMap,
        reflectivity: 0.58
    });

    addBox(window.scene, 420, 92, 132, 100, 316, 366, flowerBoxMaterial, true, true);
    addBox(window.scene, 380, 14, 86, 100, 365, 366, soilMaterial, false, true);
    
    var fbHandle = new THREE.Mesh(new THREE.TorusGeometry(205, 3.5, 8, 32, Math.PI), ironMaterial);
    fbHandle.position.set(100, 362, 366);
    fbHandle.rotation.x = Math.PI * 0.05;
    fbHandle.castShadow = true;
    window.scene.add(fbHandle);
}

function createBasket(x, y, z) {
    var basketMaterial = new THREE.MeshPhongMaterial({
        color: 0xf1c65b, // More vibrant yellow/ochre
        specular: 0x8a7032,
        shininess: 12,
        normalMap: textures.normal,
        normalScale: new THREE.Vector2(0.5, 0.5), // Accentuated to give woven feel
        side: THREE.DoubleSide
    });
    var insideMaterial = new THREE.MeshPhongMaterial({ color: 0x221a10, specular: 0x1f1711, shininess: 8 });

    var basket = new THREE.Mesh(new THREE.CylinderGeometry(42, 54, 76, 28, 1, true), basketMaterial);
    basket.position.set(x, y, z);
    basket.castShadow = true;
    basket.receiveShadow = true;
    window.scene.add(basket);

    var bottom = new THREE.Mesh(new THREE.CylinderGeometry(38, 48, 8, 28), insideMaterial);
    bottom.position.set(x, y - 34, z);
    bottom.receiveShadow = true;
    window.scene.add(bottom);

    var rim = new THREE.Mesh(new THREE.TorusGeometry(43, 5, 8, 32), basketMaterial);
    rim.position.set(x, y + 39, z);
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    window.scene.add(rim);

    var handle = new THREE.Mesh(new THREE.TorusGeometry(46, 4, 8, 32, Math.PI), basketMaterial);
    handle.position.set(x, y + 36, z); // Adjusted height
    // No rotation.z = Math.PI to keep it upright
    handle.rotation.y = Math.PI / 2;
    handle.castShadow = true;
    window.scene.add(handle);
}

function createPetalMaterial(color) {
    return new THREE.MeshPhongMaterial({
        color: color,
        specular: 0xffefb0,
        shininess: 48,
        specularMap: textures.specular,
        side: THREE.DoubleSide
    });
}

function createLeafMaterial() {
    return new THREE.MeshPhongMaterial({
        color: 0x476d43,
        specular: 0x405c37,
        shininess: 18,
        transparent: true,
        opacity: 0.86,
        alphaMap: textures.leafAlpha,
        side: THREE.DoubleSide,
        depthWrite: false
    });
}

function createFlower(x, z, height, petalColor, phase) {
    var group = new THREE.Group();
    group.position.set(x, 348, z);
    group.rotation.z = (Math.random() - 0.5) * 0.22;
    group.rotation.x = (Math.random() - 0.5) * 0.18;

    var stemMaterial = new THREE.MeshPhongMaterial({ color: 0x315830, specular: 0x273d24, shininess: 18 });
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5, height, 10), stemMaterial);
    stem.position.y = height / 2;
    stem.castShadow = true;
    group.add(stem);

    var head = new THREE.Group();
    head.position.y = height;
    group.add(head);

    var petalMaterial = createPetalMaterial(petalColor);
    var centerMaterial = new THREE.MeshPhongMaterial({ color: 0xf2cb4d, specular: 0xfff0a0, shininess: 60 });
    var petalGeometry = new THREE.SphereGeometry(11, 12, 8);
    var petalCount = 7;

    for (var i = 0; i < petalCount; i++) {
        var angle = i / petalCount * Math.PI * 2;
        var petal = new THREE.Mesh(petalGeometry, petalMaterial);
        petal.scale.set(1.15, 0.5, 0.72);
        petal.position.set(Math.cos(angle) * 15, Math.sin(angle) * 12, 0);
        petal.rotation.z = angle;
        petal.castShadow = true;
        head.add(petal);
    }

    var center = new THREE.Mesh(new THREE.SphereGeometry(8, 14, 10), centerMaterial);
    center.castShadow = true;
    head.add(center);

    var leafMaterial = createLeafMaterial();
    for (var leafIndex = 0; leafIndex < 2; leafIndex++) {
        var leaf = new THREE.Mesh(new THREE.PlaneGeometry(58, 34), leafMaterial);
        leaf.position.set(leafIndex === 0 ? -18 : 18, height * (0.35 + leafIndex * 0.18), leafIndex === 0 ? 5 : -4);
        leaf.rotation.set(0.2, leafIndex === 0 ? -0.8 : 0.8, leafIndex === 0 ? -0.55 : 0.55);
        leaf.castShadow = true;
        group.add(leaf);
    }

    animatedObjects.push({ object: group, baseRotationZ: group.rotation.z, speed: 0.75 + Math.random() * 0.55, phase: phase, amount: 0.045 + Math.random() * 0.025 });
    window.scene.add(group);
    return group;
}

function createFlowers() {
    // Shifting flowers to match the flowerbox at X=-40
    var flowerData = [
        [60, 342, 96, 0xe4bd46],
        [-15, 381, 118, 0xf0cf58],
        [40, 345, 104, 0xd9a23a],
        [95, 382, 112, 0xf4db77],
        [150, 350, 94, 0xd9943e],
        [-6, 392, 78, 0x6c64bf],
        [202, 392, 84, 0x4c66b8]
    ];

    for (var i = 0; i < flowerData.length; i++) {
        createFlower(flowerData[i][0], flowerData[i][1], flowerData[i][2], flowerData[i][3], i * 0.85);
    }

    var spriteMaterial = new THREE.SpriteMaterial({
        map: textures.flowerSprite,
        transparent: true,
        depthWrite: false,
        opacity: 0.95
    });

    for (var spriteIndex = 0; spriteIndex < 22; spriteIndex++) {
        var sprite = new THREE.Sprite(spriteMaterial.clone());
        // Position inside the large flower box (Center X ~ 100, Z ~ 366, width ~ 380)
        var x = -70 + Math.random() * 340; 
        var z = 345 + Math.random() * 40;
        sprite.position.set(x, 370 + Math.random() * 35, z);
        var scale = 24 + Math.random() * 24;
        sprite.scale.set(scale, scale, scale);
        window.scene.add(sprite);
        flowerSprites.push(sprite);
        animatedObjects.push({ object: sprite, baseScale: scale, speed: 1.1 + Math.random(), phase: spriteIndex * 0.4, sprite: true });
    }
}

function createMirror() {
    var mirrorGeometry = new THREE.CircleGeometry(100, 64);
    mirrorGeometry.scale(0.45, 0.65, 1);

    mirrorSurface = new Reflector(mirrorGeometry, {
        clipBias: 0.003,
        textureWidth: Math.min(1024, window.innerWidth * (window.devicePixelRatio || 1)),
        textureHeight: Math.min(1024, window.innerHeight * (window.devicePixelRatio || 1)),
        color: 0x8899aa
    });

    var frameGeometry = new THREE.TorusGeometry(100, 6, 16, 64);
    frameGeometry.scale(0.45, 0.65, 1);
    var frameMaterial = new THREE.MeshPhongMaterial({
        color: 0x111111,
        specular: 0x333333,
        shininess: 15
    });
    var frame = new THREE.Mesh(frameGeometry, frameMaterial);
    frame.position.z = -2;
    mirrorSurface.add(frame);

mirrorSurface.position.set(-135, 335, 350);
mirrorSurface.rotation.set(0.9, -2.0, 0.9);

    window.scene.add(mirrorSurface);
}


function createDustParticles() {
    var dustMaterial = new THREE.SpriteMaterial({
        map: textures.dust,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    for (var i = 0; i < 70; i++) {
        var sprite = new THREE.Sprite(dustMaterial.clone());
        var startX = -100 + Math.random() * 400;
        var startY = 100 + Math.random() * 500;
        var startZ = 200 + Math.random() * 300;
        
        sprite.position.set(startX, startY, startZ);
        var scale = 4 + Math.random() * 8;
        sprite.scale.set(scale, scale, scale);
        
        window.scene.add(sprite);
        animatedObjects.push({ 
            object: sprite, 
            isDust: true, 
            startX: startX,
            speed: 0.5 + Math.random() * 1.5, 
            phase: Math.random() * Math.PI * 2 
        });
    }
}


window.godRaysList = [];

function createGodRays() {
    // 400 is the window width, 630 is height, 2000 is the ray length
    // We only need the side planes of the beam, so we can use 4 planes forms a hollow tube
    var geometry = new THREE.BoxGeometry(390, 620, 2000);
    // Extrude towards +Z so origin is at the window face
    geometry.translate(0, 0, 1000);
    
    var material = new THREE.MeshBasicMaterial({
        color: 0xffeedd,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
    
    // Create a gradient that fades out along the length of the ray
    material.map = makeCanvasTexture(256, 256, function(ctx, w, h) {
        var grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.3, 'rgba(255,255,255,0.4)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0,0,w,h);
    }, 1, 1);
    
    var ray = new THREE.Mesh(geometry, material);
    window.scene.add(ray);
    window.godRaysList.push(ray);
}

function createHelpers() {
    helperGroup = new THREE.Group();
    helperGroup.name = 'Debug helpers';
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

    if (gridX) {
        var gridXZ = new THREE.GridHelper(1200, 24, 0x5d6f99, 0x30364b);
        helperGroup.add(gridXZ);
    }
    if (gridY) {
        var gridYZ = new THREE.GridHelper(1200, 24, 0x8c6ea1, 0x40364b);
        gridYZ.rotation.z = Math.PI / 2;
        helperGroup.add(gridYZ);
    }
    if (gridZ) {
        var gridXY = new THREE.GridHelper(1200, 24, 0x9a8a5a, 0x474038);
        gridXY.rotation.x = Math.PI / 2;
        helperGroup.add(gridXY);
    }
    if (axes) {
        helperGroup.add(new THREE.AxesHelper(260));
    }
}

function addToDOM() {
    var container = document.getElementById('webGL');
    var canvas = container.getElementsByTagName('canvas');
    if (canvas.length > 0) {
        container.removeChild(canvas[0]);
    }
    container.appendChild(renderer.domElement);
    container.appendChild(stats.domElement);
    resizeRendererToDisplaySize();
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

function setCameraPreset(name) {
    var presets = {
        'Vue tableau': {
            position: new THREE.Vector3(-430, 395, -660),
            target: new THREE.Vector3(180, 435, 500)
        },
        'Detail fleurs': {
            position: new THREE.Vector3(-135, 410, -185),
            target: new THREE.Vector3(220, 430, 365)
        },
        'Vue technique': {
            position: new THREE.Vector3(690, 780, -780),
            target: new THREE.Vector3(140, 420, 420)
        }
    };

    var preset = presets[name] || presets['Vue tableau'];
    camera.position.copy(preset.position);
    cameraControls.target.copy(preset.target);
    cameraControls.update();
}

function updateLightFromGui() {
    if (!effectController || !light || !ambientLight) {
        return;
    }

    light.visible = effectController.enableSpot;
    light.intensity = effectController.sunIntensity;
    ambientLight.intensity = effectController.enableSpot ? 0.86 : 2.2;

    var distance = 2400; // Far outside
    var azimuthRad = effectController.azimuth * Math.PI / 180;
    var altitudeRad = effectController.altitude * Math.PI / 180;

    // Window is at X=240, Z=502. 
    // Target the inner LEFT Wall perfectly straight
    var x = -500 + distance * Math.cos(altitudeRad) * Math.sin(azimuthRad);
    var y = 300 + distance * Math.sin(altitudeRad);
    var z = 502 + distance * Math.cos(altitudeRad) * Math.cos(azimuthRad);
    light.position.set(x, y, z);
    
    // Project sharply at the inner LEFT Wall
    light.target.position.set(520, 200, 300);
    light.target.updateMatrixWorld();
    
    if (light.shadow && light.shadow.camera) {
        light.shadow.camera.updateProjectionMatrix();
    }
}

function updateSceneOptions() {
    if (!effectController) {
        return;
    }

    if (floorMesh) {
        floorMesh.visible = effectController.newGround;
    }
    if (glassMaterial) {
        glassMaterial.opacity = effectController.glassOpacity;
    }
    if (mirrorSurface) {
        mirrorSurface.visible = effectController.enableMirror;
    }
    if (skyDome) {
        skyDome.visible = effectController.enableSkybox;
    }
    window.scene.fog = effectController.enableFog ? new THREE.Fog(0x151723, 900, 3600) : null;
    stats.domElement.style.display = effectController.showStats ? 'block' : 'none';

    for (var i = 0; i < flowerSprites.length; i++) {
        flowerSprites[i].visible = effectController.enableSprites;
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

    if (effectController.newGridX !== gridX || effectController.newGridY !== gridY || effectController.newGridZ !== gridZ || effectController.newAxes !== axes) {
        gridX = effectController.newGridX;
        gridY = effectController.newGridY;
        gridZ = effectController.newGridZ;
        axes = effectController.newAxes;
        refreshHelpers();
    }

    ground = effectController.newGround;
    updateLightFromGui();
    updateSceneOptions();

    if (effectController.animateScene) {
        for (var i = 0; i < animatedObjects.length; i++) {
            var item = animatedObjects[i];
            if (item.isDust) {
                item.object.position.y += Math.sin(elapsed * item.speed + item.phase) * 0.1 + 0.3;
                item.object.position.x += Math.cos(elapsed * item.speed * 0.5 + item.phase) * 0.2;
                item.object.material.opacity = 0.2 + Math.sin(elapsed * item.speed * 0.2 + item.phase) * 0.2;

                if (item.object.position.y > 600) {
                    item.object.position.y = 100;
                    item.object.position.x = item.startX + (Math.random() - 0.5) * 50;
                }
            } else if (item.sprite) {
                var scale = item.baseScale + Math.sin(elapsed * item.speed + item.phase) * 3;
                item.object.scale.set(scale, scale, scale);
                item.object.material.opacity = 0.76 + Math.sin(elapsed * item.speed + item.phase) * 0.18;
            } else {
                item.object.rotation.z = item.baseRotationZ + Math.sin(elapsed * item.speed + item.phase) * item.amount;
            }
        }
        if (skyDome) {
            skyDome.rotation.y += delta * 0.012;
        }
    }

    if (effectController.showStats) {
        stats.update();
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
        azimuth: -20, // Perfect angle for lighting the left wall
        altitude: 10, 
        sunIntensity: 5.5,
        glassOpacity: 0.35,
        enableSpot: true,
        enableFog: true,
        enableMirror: true,
        enableSprites: true,
        enableSkybox: true,
        animateScene: true,
        showStats: false,
        cameraPreset: 'Vue tableau'
    };

    var guiContainer = document.getElementById('guiPanel');
    var gui = new dat.GUI({ autoPlace: false, width: 300 });
    if (guiContainer) {
        guiContainer.appendChild(gui.domElement);
    }
    var viewFolder = gui.addFolder('Vue et aides');
    viewFolder.add(effectController, 'cameraPreset', ['Vue tableau', 'Detail fleurs', 'Vue technique']).name('Camera').onChange(setCameraPreset);
    viewFolder.add(effectController, 'newGridX').name('Grille XZ');
    viewFolder.add(effectController, 'newGridY').name('Grille YZ');
    viewFolder.add(effectController, 'newGridZ').name('Grille XY');
    viewFolder.add(effectController, 'newGround').name('Sol/rebord');
    viewFolder.add(effectController, 'newAxes').name('Axes');
    viewFolder.add(effectController, 'showStats').name('Stats FPS');

    var lightFolder = gui.addFolder('Lumiere');
    lightFolder.add(effectController, 'enableSpot').name('Activer soleil');
    lightFolder.add(effectController, 'azimuth', 0.0, 360.0).name('Azimuth');
    lightFolder.add(effectController, 'altitude', -5.0, 80.0).name('Altitude');
    lightFolder.add(effectController, 'sunIntensity', 0.0, 7.0).name('Intensite');

    var effectsFolder = gui.addFolder('Effets');
    effectsFolder.add(effectController, 'glassOpacity', 0.05, 0.75).name('Transparence vitres');
    effectsFolder.add(effectController, 'enableFog').name('Brouillard');
    effectsFolder.add(effectController, 'enableMirror').name('Miroir');
    effectsFolder.add(effectController, 'enableSprites').name('Sprites fleurs');
    effectsFolder.add(effectController, 'enableSkybox').name('Skybox');
    effectsFolder.add(effectController, 'animateScene').name('Animation');

    viewFolder.open();
    lightFolder.open();
    effectsFolder.open();
}

try {
    init();
    fillScene();
    setupGui();
    addToDOM();
    setCameraPreset('Vue tableau');
    animate();
} catch(e) {
    var errorReport = 'Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>';
    $('#webGL').append(errorReport + e);
}
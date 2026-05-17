"use strict";
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

var camera, renderer, scene;
var cameraControls;
var clock = new THREE.Clock();

var texLoader = new THREE.TextureLoader();
var texWood   = texLoader.load('textures/wood.jpg');
texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
texWood.repeat.set(2, 2);

function matWood()  { return new THREE.MeshPhongMaterial({ map: texWood }); }
function matBlack() { return new THREE.MeshPhongMaterial({ color: 0x111111 }); }
function matVideo(tex) {
    return new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
}

/* Paramètres GUI */
var guiParams = {
    flameSpeed:    1.0,
    flameVisible:  true,
    bubbleVisible: true,
    ambientLight:  0.4,
};

function init() {
    var W = window.innerWidth, H = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x1a1a2e, 1.0);
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    scene  = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1a2e, 40, 120);

    camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 500);
    camera.position.set(0, 8, 60);
    camera.lookAt(0, 0, 0);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;

    window.addEventListener('resize', function() {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    });
}

function makePlane(w, h, mat, px, py, pz, rx, ry, rz) {
    var g = new THREE.PlaneGeometry(w, h);
    var m = new THREE.Mesh(g, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.receiveShadow = true;
    scene.add(m);
    return m;
}

function fillScene() {
    /* LUMIERES */
    window._ambient = new THREE.AmbientLight(0xffffff, guiParams.ambientLight);
    scene.add(window._ambient);

    var sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(10, 20, 10);
    sun.castShadow = true;
    scene.add(sun);

    var pointFire = new THREE.PointLight(0xff6633, 2.0, 12);
    pointFire.position.set(-14, 3, 0);
    scene.add(pointFire);

    var pointJuke = new THREE.PointLight(0xaa44ff, 1.5, 12);
    pointJuke.position.set(-4, 3, 0);
    scene.add(pointJuke);

    var pointTV = new THREE.PointLight(0x4488ff, 1.5, 12);
    pointTV.position.set(6, 3, 0);
    scene.add(pointTV);

    makePlane(40, 60, matWood(), 0, -2, 0, -Math.PI / 2, 0, 0);

    /* LAMPE A HUILE */
    var lampBody = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 16),
        new THREE.MeshPhongMaterial({ color: 0x8B6914, shininess: 80 })
    );
    lampBody.position.set(-14, -1.65, 0);
    lampBody.castShadow = true;
    scene.add(lampBody);

    var lampNeck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.11, 0.38, 8),
        new THREE.MeshPhongMaterial({ color: 0x4a3008 })
    );
    lampNeck.position.set(-14, -0.92, 0);
    lampNeck.castShadow = true;
    scene.add(lampNeck);

    var lampWick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.1, 6),
        new THREE.MeshPhongMaterial({ color: 0x2a1a00 })
    );
    lampWick.position.set(-14, -0.67, 0);
    scene.add(lampWick);

    /* PARTICULES FLAMME */
    var PARTICLE_COUNT = 150;
    var flamePositions = new Float32Array(PARTICLE_COUNT * 3);
    var flameSizes     = new Float32Array(PARTICLE_COUNT);
    var flameColors    = new Float32Array(PARTICLE_COUNT * 3);
    var flameData      = [];

    for (var i = 0; i < PARTICLE_COUNT; i++) {
        var life = Math.random();
        flameData.push({
            life:    life,
            maxLife: 0.35 + Math.random() * 0.55,
            vx:      (Math.random() - 0.5) * 0.013,
            vy:      0.022 + Math.random() * 0.028,
            vz:      (Math.random() - 0.5) * 0.013,
            x:       (Math.random() - 0.5) * 0.14,
            y:       -0.62 + Math.random() * 0.05,
            z:       (Math.random() - 0.5) * 0.14
        });
        var p = flameData[i];
        flamePositions[i*3]   = p.x - 14;
        flamePositions[i*3+1] = p.y + p.vy * p.life * p.maxLife * 60;
        flamePositions[i*3+2] = p.z;
        flameSizes[i] = 15;
        flameColors[i*3]   = 1.0;
        flameColors[i*3+1] = 0.4;
        flameColors[i*3+2] = 0.05;
    }

    var flameGeo = new THREE.BufferGeometry();
    flameGeo.setAttribute('position', new THREE.BufferAttribute(flamePositions, 3));
    flameGeo.setAttribute('size',     new THREE.BufferAttribute(flameSizes, 1));
    flameGeo.setAttribute('color',    new THREE.BufferAttribute(flameColors, 3));

    var flameCanvas = document.createElement('canvas');
    flameCanvas.width = flameCanvas.height = 64;
    var ctx  = flameCanvas.getContext('2d');
    var grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.00, 'rgba(255, 255, 210, 1.0)');
    grad.addColorStop(0.18, 'rgba(255, 210,  60, 0.95)');
    grad.addColorStop(0.45, 'rgba(255,  80,  10, 0.55)');
    grad.addColorStop(1.00, 'rgba(255,  20,   0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    var flameTex = new THREE.CanvasTexture(flameCanvas);

    var flameMat = new THREE.PointsMaterial({
        size: 0.38, map: flameTex, vertexColors: true,
        transparent: true, opacity: 0.9, depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    var flameParticles = new THREE.Points(flameGeo, flameMat);
    scene.add(flameParticles);

    var glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 128;
    var gctx  = glowCanvas.getContext('2d');
    var ggrad = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    ggrad.addColorStop(0.0, 'rgba(255, 200, 80, 0.35)');
    ggrad.addColorStop(0.4, 'rgba(255, 100, 20, 0.12)');
    ggrad.addColorStop(1.0, 'rgba(255,  50,  0, 0.0)');
    gctx.fillStyle = ggrad;
    gctx.fillRect(0, 0, 128, 128);
    var glowTex = new THREE.CanvasTexture(glowCanvas);

    var glowMat = new THREE.SpriteMaterial({
        map: glowTex, blending: THREE.AdditiveBlending,
        depthWrite: false, transparent: true, opacity: 0.8
    });
    var glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(1.8, 2.2, 1.0);
    glowSprite.position.set(-14, -0.4, 0);
    scene.add(glowSprite);

    window._flame = {
        particles: flameParticles, data: flameData,
        positions: flamePositions, sizes: flameSizes,
        colors: flameColors, pointFire: pointFire, glow: glowSprite
    };

    /* GUI */
    var gui = new GUI({ title: 'Vanitas — controles' });

    gui.add(guiParams, 'flameSpeed', 0.1, 3.0, 0.1).name('Vitesse flamme');

    gui.add(guiParams, 'flameVisible').name('Flamme visible').onChange(function(v) {
        flameParticles.visible = v;
        glowSprite.visible = v;
        pointFire.visible = v;
    });

    gui.add(guiParams, 'bubbleVisible').name('Bulle visible').onChange(function(v) {
        if (window._bubble) {
            window._bubble.mesh.visible = v;
            window._bubble.spot1.visible = v;
            window._bubble.spot2.visible = v;
        }
    });

    gui.add(guiParams, 'ambientLight', 0.0, 1.0, 0.05).name('Lumiere ambiante').onChange(function(v) {
        window._ambient.intensity = v;
    });
}

function animate() {
    window.requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();
    var t     = clock.elapsedTime;

    cameraControls.update(delta);

    if (window._flame) {
        var f  = window._flame;
        var fd = f.data;
        var fp = f.positions;
        var fs = f.sizes;
        var fc = f.colors;

        for (var i = 0; i < fd.length; i++) {
            var p = fd[i];
            p.life += (delta / p.maxLife) * guiParams.flameSpeed;

            if (p.life >= 1.0) {
                p.life    = 0;
                p.maxLife = 0.35 + Math.random() * 0.55;
                p.x  = (Math.random() - 0.5) * 0.14;
                p.y  = -0.62;
                p.z  = (Math.random() - 0.5) * 0.14;
                p.vx = (Math.random() - 0.5) * 0.013;
                p.vy = 0.022 + Math.random() * 0.028;
                p.vz = (Math.random() - 0.5) * 0.013;
            }

            p.vx += (Math.random() - 0.5) * 0.003;
            p.vz += (Math.random() - 0.5) * 0.003;
            p.vx *= 0.95;
            p.vz *= 0.95;
            p.vy *= 0.998;
            p.x  += p.vx * guiParams.flameSpeed;
            p.y  += p.vy * guiParams.flameSpeed;
            p.z  += p.vz * guiParams.flameSpeed;

            fp[i*3]   = p.x - 14;
            fp[i*3+1] = p.y;
            fp[i*3+2] = p.z;

            var lr = p.life;
            fs[i] = lr < 0.25
                ? THREE.MathUtils.lerp(4,  26, lr / 0.25)
                : THREE.MathUtils.lerp(26,  1, (lr - 0.25) / 0.75);

            if (lr < 0.2) {
                fc[i*3]   = 1.0;
                fc[i*3+1] = THREE.MathUtils.lerp(1.0, 0.65, lr / 0.2);
                fc[i*3+2] = THREE.MathUtils.lerp(0.7, 0.05, lr / 0.2);
            } else if (lr < 0.6) {
                fc[i*3]   = 1.0;
                fc[i*3+1] = THREE.MathUtils.lerp(0.65, 0.25, (lr - 0.2) / 0.4);
                fc[i*3+2] = 0.02;
            } else {
                fc[i*3]   = THREE.MathUtils.lerp(1.0, 0.3, (lr - 0.6) / 0.4);
                fc[i*3+1] = THREE.MathUtils.lerp(0.25, 0.02, (lr - 0.6) / 0.4);
                fc[i*3+2] = 0.0;
            }
        }

        f.particles.geometry.attributes.position.needsUpdate = true;
        f.particles.geometry.attributes.size.needsUpdate     = true;
        f.particles.geometry.attributes.color.needsUpdate    = true;

        f.pointFire.intensity =
            1.7
            + Math.sin(t * 13.7) * 0.28
            + Math.sin(t *  8.1) * 0.16
            + Math.sin(t *  3.3) * 0.08;

        f.glow.material.opacity =
            0.7 + Math.sin(t * 9.4) * 0.12 + Math.sin(t * 5.1) * 0.06;
    }

    renderer.render(scene, camera);
}

init();
fillScene();
animate();

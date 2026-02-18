"use strict";
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

var camera, renderer, scene;
var cameraControls;
var clock = new THREE.Clock();

var bubbleCubeCamera, bubbleCubeRenderTarget;
var bubbleFrameCount = 0;

/* Alias lisibles */
var texLoader = new THREE.TextureLoader();
var texWood   = texLoader.load('textures/wood.jpg');
texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
texWood.repeat.set(2, 2);

function matWood()  { return new THREE.MeshPhongMaterial({ map: texWood }); }

function buildEnvironmentMap() {
    var faceSize = 128;
    var faces = [];

    for (var f = 0; f < 6; f++) {
        var c = document.createElement('canvas');
        c.width = c.height = faceSize;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#3a3a30';
        ctx.fillRect(0, 0, faceSize, faceSize);
        faces.push(c);
    }

    var cubeTexture = new THREE.CubeTexture(faces);
    cubeTexture.needsUpdate = true;
    return cubeTexture;
}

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

    var envMap = buildEnvironmentMap();
    scene.environment = envMap;

    camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 500);
    camera.position.set(0, 8, 60);
    camera.lookAt(0, 0, 0);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;

    // CubeCamera légère (64px) pour les reflets de la bulle
    bubbleCubeRenderTarget = new THREE.WebGLCubeRenderTarget(64, {
        format: THREE.RGBAFormat,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
    });
    bubbleCubeCamera = new THREE.CubeCamera(0.1, 500, bubbleCubeRenderTarget);
    scene.add(bubbleCubeCamera);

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






function makeBubble() {
    var BUBBLE_Y = 14;
    var BUBBLE_X = -2;
    var BUBBLE_Z = -2;
    var BUBBLE_R = 1.35;

    var bubbleMat = new THREE.MeshPhysicalMaterial({
        color:              0xffffff,
        metalness:          0.1,
        roughness:          0.0,
        transmission:       0.95,
        thickness:          0.03,
        transparent:        true,
        opacity:            1.0,
        side:               THREE.DoubleSide,
        envMap:             bubbleCubeRenderTarget.texture,
        envMapIntensity:    1.5,
        iridescence:        1.0,
        iridescenceIOR:     1.45,
        iridescenceThicknessRange: [80, 500],
        reflectivity:       0.9,
        ior:                1.4,
        clearcoat:          1.0,
        clearcoatRoughness: 0.0,
    });

    var bubbleGeo  = new THREE.SphereGeometry(BUBBLE_R, 48, 48);
    var bubbleMesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    bubbleMesh.position.set(BUBBLE_X, BUBBLE_Y, BUBBLE_Z);
    scene.add(bubbleMesh);

    function makeSpecularSpot(ox, oy, oz, scale) {
        var sc = document.createElement('canvas');
        sc.width = sc.height = 64;
        var sctx = sc.getContext('2d');

        var sg = sctx.createRadialGradient(32, 32, 0, 32, 32, 28);
        sg.addColorStop(0.0,  'rgba(255,255,255,0.95)');
        sg.addColorStop(0.35, 'rgba(255,255,255,0.50)');
        sg.addColorStop(0.7,  'rgba(220,235,255,0.15)');
        sg.addColorStop(1.0,  'rgba(255,255,255,0.0)');
        sctx.fillStyle = sg;
        sctx.save();
        sctx.translate(32, 32);
        sctx.rotate(Math.PI / 4);
        sctx.fillRect(-20, -20, 40, 40);
        sctx.restore();

        var spriteTex = new THREE.CanvasTexture(sc);
        var spriteMat = new THREE.SpriteMaterial({
            map:         spriteTex,
            transparent: true,
            opacity:     0.92,
            depthWrite:  false,
            blending:    THREE.AdditiveBlending,
        });
        var sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(scale, scale, 1);
        sprite.position.set(BUBBLE_X + ox, BUBBLE_Y + oy, BUBBLE_Z + oz);
        scene.add(sprite);
        return sprite;
    }

    var spot1 = makeSpecularSpot(-0.45,  0.55, BUBBLE_R * 0.95, 0.55);
    var spot2 = makeSpecularSpot( 0.15,  0.65, BUBBLE_R * 0.9,  0.28);

    window._bubble = {
        mesh:  bubbleMesh,
        mat:   bubbleMat,
        spot1: spot1,
        spot2: spot2,
        x: BUBBLE_X, y: BUBBLE_Y, z: BUBBLE_Z, r: BUBBLE_R,
    };
}












function fillScene() {

    var ambient = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambient);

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


    // Sol
    makePlane(40, 60, matWood(), 0, -2, 0, -Math.PI / 2, 0, 0);

    var rectColors = [
        0xff4422,  // rouge orangé
        0x4488ff,  // bleu

    ];

    var rectPositions = [
        { x: -6,  y: 14, z:  4 },
        { x:  2,  y: 14, z:  4 }
    ];

    rectPositions.forEach(function(pos, idx) {
        var rLight = new THREE.RectAreaLight(rectColors[idx], 4.0, 5.5, 0.8);
        rLight.position.set(pos.x, pos.y, pos.z);
        rLight.lookAt(-2, 14, -2);
        scene.add(rLight);

        var panelGeo = new THREE.PlaneGeometry(1.5, 0.8);
        var panelMat = new THREE.MeshBasicMaterial({
            color: rectColors[idx],
            side:  THREE.DoubleSide,
        });
        var panel = new THREE.Mesh(panelGeo, panelMat);
        panel.position.set(pos.x, pos.y, pos.z);
        panel.lookAt(-2, 14, -2);
        scene.add(panel);
    });

    makeBubble();
}






function animate() {
    window.requestAnimationFrame(animate);
    render();
}













function render() {
    var delta = clock.getDelta();
    var t     = clock.elapsedTime;

    cameraControls.update(delta);



    if (window._bubble) {
        var b = window._bubble;

        var floatY = Math.sin(t * 0.4) * 0.08;
        var floatX = Math.sin(t * 0.27) * 0.04;
        b.mesh.position.y = b.y + floatY;
        b.mesh.position.x = b.x + floatX;

        b.spot1.position.x = b.x + floatX - 0.45;
        b.spot1.position.y = b.y + floatY + 0.55;
        b.spot2.position.x = b.x + floatX + 0.15;
        b.spot2.position.y = b.y + floatY + 0.65;

        // CubeCamera : mise à jour 1 frame sur 3 pour limiter le coût GPU
        bubbleFrameCount++;
        if (bubbleFrameCount % 3 === 0) {
            bubbleCubeCamera.position.copy(b.mesh.position);
            b.mesh.visible = false;
            bubbleCubeCamera.update(renderer, scene);
            b.mesh.visible = true;
            b.mat.envMap = bubbleCubeRenderTarget.texture;
            b.mat.needsUpdate = true;
        }
    }

    renderer.render(scene, camera);
}

init();
fillScene();
animate();
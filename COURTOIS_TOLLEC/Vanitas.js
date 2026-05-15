"use strict";
import * as THREE from 'three';
import { OrbitControls }  from 'three/addons/controls/OrbitControls.js';
import { GUI }            from 'three/addons/libs/lil-gui.module.min.js';
import { GLTFLoader }     from 'three/addons/loaders/GLTFLoader.js';
import { Reflector }      from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { KuwaharaShader } from './shaders/KuwaharaShader.js';

/* ═══════════════════════════════════════════════════
   VANITAS — scène unifiée
   candle.js + bubble.js + crane.glb + truc_chelou.glb
   ═══════════════════════════════════════════════════ */

var camera, renderer, scene;
var cameraControls;
var clock = new THREE.Clock();

/* ── CubeCamera bulle ── */
var bubbleCubeCamera, bubbleCubeRenderTarget, reflectionScene;
var bubbleFrameCount = 0;

/* ── Textures ── */
var texLoader = new THREE.TextureLoader();
var texWood   = texLoader.load('textures/wood.jpg');
texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
texWood.repeat.set(2, 2);

function matWood() { return new THREE.MeshPhongMaterial({ map: texWood }); }

/* ── Paramètres GUI ── */
var guiParams = {
    /* Flamme */
    flameSpeed:    1.0,
    flameVisible:  true,
    /* Bulle */
    bubbleVisible: true,
    bubbleSize: 1.0,
    /* Lumières */
    ambientLight:  0.6,
    sunIntensity:  1.2,
    sunAzimuth:    351,     // degrés, 0 = nord (+z)
    sunAltitude:   9,     // degrés, 0 = horizon, 90 = zénith
    sunShadows:    true,
    /* Brouillard */
    fogEnabled:    true,
    fogNear:       1,
    fogFar:        75,
    /* Caméra */
    freeCamera:    false,
    /* Mirroir */
    mirrorVisible:    false,
    /* Post Processing */
    kuwahara: false,
    kuwaharaRadius: 4,

};

/* ═══════════════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════════════ */
function init() {
    var W = window.innerWidth, H = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x1a1a2e, 1.0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a1a2e, guiParams.fogNear, guiParams.fogFar);

    camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 500);
    camera.position.set(0, 4.7, 13);
    camera.lookAt(0, 4.7, 0);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.08;
    cameraControls.target.set(0, 4.7, 0);
    cameraControls.enabled = false;

    /* ── Scène de reflet pour la bulle (skybox canvas) ── */
    reflectionScene = new THREE.Scene();

    function makeSkyFaceReflect(bgColor, panels) {
        var size = 1024;
        var c = document.createElement('canvas'); c.width = c.height = size;
        var ctx = c.getContext('2d');
        ctx.fillStyle = bgColor; ctx.fillRect(0, 0, size, size);
        panels.forEach(function(p) {
            var grd = ctx.createRadialGradient(p.cx, p.cy, 0, p.cx, p.cy, p.r);
            grd.addColorStop(0, p.glowColor); grd.addColorStop(0.5, p.glowMid); grd.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grd; ctx.fillRect(p.cx-p.r, p.cy-p.r, p.r*2, p.r*2);
            ctx.save();
            ctx.translate(p.x + p.w/2, p.y + p.h/2);
            ctx.rotate(40 * Math.PI / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
            ctx.restore();
        });
        return new THREE.CanvasTexture(c);
    }

    var frontTex = makeSkyFaceReflect('#0d0d1a', [
        { cx:330, cy:350, r:60, glowColor:'rgba(0,0,0,0)', glowMid:'rgba(0,0,0,0)', color:'#ffffff', x:815, y:640, w:204, h:263 },
        { cx:410, cy:350, r:60, glowColor:'rgba(0,0,0,0)', glowMid:'rgba(0,0,0,0)', color:'#ffffff', x:640, y:494, w:161, h:234 },
    ]);

    function makeDarkFace() {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#0d0d1a'; ctx.fillRect(0,0,64,64);
        return new THREE.CanvasTexture(c);
    }

    var skyMatsReflect = [
        new THREE.MeshBasicMaterial({ map: makeDarkFace(), side: THREE.BackSide }),
        new THREE.MeshBasicMaterial({ map: makeDarkFace(), side: THREE.BackSide }),
        new THREE.MeshBasicMaterial({ map: makeDarkFace(), side: THREE.BackSide }),
        new THREE.MeshBasicMaterial({ map: makeDarkFace(), side: THREE.BackSide }),
        new THREE.MeshBasicMaterial({ map: frontTex,       side: THREE.BackSide }),
        new THREE.MeshBasicMaterial({ map: makeDarkFace(), side: THREE.BackSide }),
    ];
    reflectionScene.add(new THREE.Mesh(new THREE.BoxGeometry(200,200,200), skyMatsReflect));

    bubbleCubeRenderTarget = new THREE.WebGLCubeRenderTarget(64, {
        format: THREE.RGBAFormat,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
    });
    bubbleCubeCamera = new THREE.CubeCamera(0.1, 200, bubbleCubeRenderTarget);
    scene.add(bubbleCubeCamera);

    window.addEventListener('resize', function() {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
    });
}

let composer;
let kuwaharaPass;

function buildPostProcessing() {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    kuwaharaPass = new ShaderPass(KuwaharaShader);
    kuwaharaPass.enabled = false;
    composer.addPass(kuwaharaPass);
}

/* ═══════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════ */
function makePlane(w, h, mat, px, py, pz, rx, ry, rz) {
    var g = new THREE.PlaneGeometry(w, h);
    var m = new THREE.Mesh(g, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx||0, ry||0, rz||0);
    m.receiveShadow = true;
    scene.add(m);
    return m;
}

/* ═══════════════════════════════════════════════════
   LUMIÈRES
   ═══════════════════════════════════════════════════ */
function buildLights() {
    window._ambient = new THREE.AmbientLight(0xffeedd, guiParams.ambientLight);
    scene.add(window._ambient);

    var sun = new THREE.DirectionalLight(0xfff5e0, guiParams.sunIntensity);
    sun.castShadow = guiParams.sunShadows;
    sun.shadow.mapSize.width  = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near   = 1;
    sun.shadow.camera.far    = 60;
    sun.shadow.camera.left   = sun.shadow.camera.bottom = -12;
    sun.shadow.camera.right  = sun.shadow.camera.top   =  12;
    sun.shadow.bias = -0.001;
    scene.add(sun);
    window._sun = sun;
    updateSunPosition(); // applique azimut/altitude initiaux

    window._pointFire = new THREE.PointLight(0xff6633, 9.0, 100);
    window._pointFire.position.set(1.9, 2.2, -1.2);
    window._pointFire.castShadow = true;
    scene.add(window._pointFire);
}

/* ═══════════════════════════════════════════════════
   SKYBOX — scène principale (ciel étoilé)
   ═══════════════════════════════════════════════════ */
function buildSkybox() {
    function makeSkyFace(hasMoon) {
        var size = 512;
        var c = document.createElement('canvas'); c.width = c.height = size;
        var ctx = c.getContext('2d');

        var grad = ctx.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0, '#050510');
        grad.addColorStop(1, '#191928');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        /* étoiles */
        for (var i = 0; i < 90; i++) {
            var a = 0.25 + Math.random() * 0.65;
            var r = Math.random() * 1.4 + 0.2;
            ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
            ctx.beginPath();
            ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2);
            ctx.fill();
        }

        if (hasMoon) {
            var mg = ctx.createRadialGradient(390, 80, 0, 390, 80, 38);
            mg.addColorStop(0,   'rgba(255,245,210,1.0)');
            mg.addColorStop(0.55,'rgba(255,245,180,0.5)');
            mg.addColorStop(1,   'rgba(255,245,180,0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(390, 80, 38, 0, Math.PI * 2);
            ctx.fill();
        }
        return new THREE.CanvasTexture(c);
    }

    /* 6 faces : +X -X +Y -Y +Z -Z */
    var skyMats = [
        new THREE.MeshBasicMaterial({ map: makeSkyFace(false), side: THREE.BackSide, fog: false, depthWrite: false }),
        new THREE.MeshBasicMaterial({ map: makeSkyFace(false), side: THREE.BackSide, fog: false, depthWrite: false }),
        new THREE.MeshBasicMaterial({ map: makeSkyFace(false), side: THREE.BackSide, fog: false, depthWrite: false }),
        new THREE.MeshBasicMaterial({ map: makeSkyFace(false), side: THREE.BackSide, fog: false, depthWrite: false }),
        new THREE.MeshBasicMaterial({ map: makeSkyFace(true),  side: THREE.BackSide, fog: false, depthWrite: false }), // lune face +Z
        new THREE.MeshBasicMaterial({ map: makeSkyFace(false), side: THREE.BackSide, fog: false, depthWrite: false }),
    ];

    var skyMesh = new THREE.Mesh(new THREE.BoxGeometry(450, 450, 450), skyMats);
    skyMesh.renderOrder = -1;
    scene.add(skyMesh);
}

/* ═══════════════════════════════════════════════════
   SOL + TABLETTE
   ═══════════════════════════════════════════════════ */
function buildFloor() {
    var shelf = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.15, 3),
        new THREE.MeshPhongMaterial({ color: 0x8a8a7a, shininess: 10 })
    );
    shelf.position.set(0, 0, 0);
    shelf.receiveShadow = true;
    shelf.castShadow = true;
    scene.add(shelf);
}

function buildMirror() {
    var MW = 4.0, MH = 5;
 
    var mirror = new Reflector(new THREE.PlaneGeometry(MW, MH), {
        clipBias:      0.003,
        textureWidth:  1024,
        textureHeight: 1024,
        color:         new THREE.Color(0x8899aa),
    });
    /* Positionné à z=16.5, rotation Y=PI → fait face vers -Z (vers la scène) */
    mirror.position.set(0, 6.5, 0);
    mirror.rotation.set(45, 0, 0);
    mirror.visible = guiParams.mirrorVisible;
    scene.add(mirror);
    window._mirror = mirror;

}

/* ═══════════════════════════════════════════════════
   FLAMME PARTICULES
   ═══════════════════════════════════════════════════ */
function buildFlame() {
    var OX=1.9, OY=2.2, OZ=-1.2;
    var N=150;
    var pos=new Float32Array(N*3), siz=new Float32Array(N), col=new Float32Array(N*3);
    var data=[];

    for (var i=0; i<N; i++) {
        var life=Math.random();
        data.push({
            life:life, maxLife:0.35+Math.random()*0.55,
            vx:(Math.random()-0.5)*0.013, vy:0.022+Math.random()*0.028, vz:(Math.random()-0.5)*0.013,
            x:(Math.random()-0.5)*0.12, y:OY+Math.random()*0.04, z:OZ+(Math.random()-0.5)*0.12
        });
        var p=data[i];
        pos[i*3]=OX+p.x; pos[i*3+1]=p.y; pos[i*3+2]=p.z;
        siz[i]=15; col[i*3]=1; col[i*3+1]=0.4; col[i*3+2]=0.05;
    }

    var geo=new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
    geo.setAttribute('size',     new THREE.BufferAttribute(siz,1));
    geo.setAttribute('color',    new THREE.BufferAttribute(col,3));

    var fc=document.createElement('canvas'); fc.width=fc.height=64;
    var fctx=fc.getContext('2d');
    var fg=fctx.createRadialGradient(32,32,0,32,32,32);
    fg.addColorStop(0,'rgba(255,255,210,1)'); fg.addColorStop(0.18,'rgba(255,210,60,0.95)');
    fg.addColorStop(0.45,'rgba(255,80,10,0.55)'); fg.addColorStop(1,'rgba(255,20,0,0)');
    fctx.fillStyle=fg; fctx.fillRect(0,0,64,64);

    var mat=new THREE.PointsMaterial({
        size:0.32, map:new THREE.CanvasTexture(fc), vertexColors:true,
        transparent:true, opacity:0.9, depthWrite:false, blending:THREE.AdditiveBlending
    });
    var particles=new THREE.Points(geo,mat);
    scene.add(particles);

    var gc=document.createElement('canvas'); gc.width=gc.height=128;
    var gctx=gc.getContext('2d');
    var gg=gctx.createRadialGradient(64,64,0,64,64,64);
    gg.addColorStop(0,'rgba(255,200,80,0.35)'); gg.addColorStop(0.4,'rgba(255,100,20,0.12)');
    gg.addColorStop(1,'rgba(255,50,0,0)');
    gctx.fillStyle=gg; gctx.fillRect(0,0,128,128);
    var glowSprite=new THREE.Sprite(new THREE.SpriteMaterial({
        map:new THREE.CanvasTexture(gc), blending:THREE.AdditiveBlending,
        depthWrite:false, transparent:true, opacity:0.8
    }));
    glowSprite.scale.set(1.4,1.8,1);
    glowSprite.position.set(OX, OY+0.12, OZ);
    scene.add(glowSprite);

    var wickMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.03, 0.3, 8),
        new THREE.MeshPhongMaterial({ color: 0x1a0a00 })
    );
    wickMesh.position.set(OX, OY - 0.05, OZ);
    scene.add(wickMesh);

    window._flame={ particles, data, positions:pos, sizes:siz, colors:col,
                    glow:glowSprite, ox:OX, oy:OY, oz:OZ };
}

/* ═══════════════════════════════════════════════════
   FLEURS (billboard PNG au dessus du vase)
   ═══════════════════════════════════════════════════ */
function buildFlowers() {
    var flowerTex = texLoader.load('textures/flowers.png');
    var flowerMat = new THREE.MeshBasicMaterial({
        map: flowerTex, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    });
    var flowerMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.5), flowerMat);
    flowerMesh.position.set(-0.5, 4.1, -2.2);
    flowerMesh.rotation.y = 0.15;
    scene.add(flowerMesh);

    var blueTex = texLoader.load('textures/flower.png');
    var blueMat = new THREE.MeshBasicMaterial({
        map: blueTex, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    });
    var blueMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), blueMat);
    blueMesh.position.set(-2.6, 0.4, 2.5);
    blueMesh.rotation.y = 0.3;
    scene.add(blueMesh);
}

/* ═══════════════════════════════════════════════════
   BULLE DE SAVON
   ═══════════════════════════════════════════════════ */
function buildBubble() {
    var BX=0, BY=8, BZ=3.5, BR=1.0;

    var bubbleMat=new THREE.MeshPhysicalMaterial({
        color:0xffffff, metalness:0.1, roughness:0.0,
        transmission:0.95, thickness:0.03,
        transparent:true, opacity:0.22,
        side:THREE.DoubleSide,
        envMap:bubbleCubeRenderTarget.texture,
        envMapIntensity:1.5,
        iridescence:1.0, iridescenceIOR:1.45,
        iridescenceThicknessRange:[80,500],
        reflectivity:0.9, ior:1.4,
        clearcoat:1.0, clearcoatRoughness:0.0,
    });

    var bubbleMesh=new THREE.Mesh(new THREE.SphereGeometry(BR,48,48), bubbleMat);
    bubbleMesh.position.set(BX,BY,BZ);
    bubbleMesh.scale.set(guiParams.bubbleSize, guiParams.bubbleSize, guiParams.bubbleSize);
    scene.add(bubbleMesh);


    function makeSpot(ox,oy,oz,scale) {
        var sc=document.createElement('canvas'); sc.width=sc.height=64;
        var sctx=sc.getContext('2d');
        var sg=sctx.createRadialGradient(32,32,0,32,32,28);
        sg.addColorStop(0,'rgba(255,255,255,0.95)'); sg.addColorStop(0.35,'rgba(255,255,255,0.5)');
        sg.addColorStop(0.7,'rgba(220,235,255,0.15)'); sg.addColorStop(1,'rgba(255,255,255,0)');
        sctx.fillStyle=sg; sctx.save(); sctx.translate(32,32); sctx.rotate(Math.PI/4);
        sctx.fillRect(-20,-20,40,40); sctx.restore();
        var sp=new THREE.Sprite(new THREE.SpriteMaterial({
            map:new THREE.CanvasTexture(sc), transparent:true, opacity:0.92,
            depthWrite:false, blending:THREE.AdditiveBlending
        }));
        sp.scale.set(scale,scale,1);
        sp.position.set(BX+ox, BY+oy, BZ+oz);
        scene.add(sp); return sp;
    }

    var spot1=makeSpot(-0.45,0.55,BR*0.95,0.55);
    var spot2=makeSpot( 0.15,0.65,BR*0.9, 0.28);

    window._bubble={ mesh:bubbleMesh, mat:bubbleMat, spot1, spot2, x:BX, y:BY, z:BZ, r:BR };
}

/* ═══════════════════════════════════════════════════
   MODÈLES GLB
   ═══════════════════════════════════════════════════ */
function buildModels() {
    var loader=new GLTFLoader();

    loader.load('models/crane.glb', function(gltf) {
        var model=gltf.scene;
        model.scale.set(10,10,10);
        model.position.set(-2.0, 1.65, 0.2);
        model.rotation.y = -0.4;
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow=true; child.receiveShadow=true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/crane.glb :', err); });

    loader.load('models/fond.glb', function(gltf) {
        var model = gltf.scene;
        model.scale.set(5, 2, 2);
        model.position.set(0, 3.4, 2.3);
        model.rotation.set(0, -Math.PI/2, 0);
        model.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.material = new THREE.MeshPhongMaterial({ color: 0x8a8a7a, shininess: 5 });
            }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/fond.glb :', err); });

    loader.load('models/vase.glb', function(gltf) {
        var model = gltf.scene;
        model.scale.set(0.8, 0.8, 0.8);
        model.position.set(-0.5, 0.08, -2.5);
        model.rotation.set(0, 0.3, 0);
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/vase.glb :', err); });

    loader.load('models/pipe.glb', function(gltf) {
        var model = gltf.scene;
        model.scale.set(0.3, 0.3, 0.3);
        model.position.set(2.9, 0.8, 2.1);
        model.rotation.set(1, -0.2  , 0.45);
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/pipe.glb :', err); });

    loader.load('models/papier.glb', function(gltf) {
        var model = gltf.scene;
        model.position.set(1, 0.74, 2);
        model.rotation.set(0, 0.25, 0);
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/papier.glb :', err); });

    loader.load('models/truc_chelou.glb', function(gltf) {
        var model=gltf.scene;
        model.scale.set(1.85, 1.85, 1.85);
        model.position.set(1.5, 0.55, -1.6);
        model.rotation.set(0, -Math.PI/2 - 0.7 + 1.571, 0);
        model.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow=true;
                child.receiveShadow=true;
                child.material = new THREE.MeshPhongMaterial({
                    color: 0x8B6914, shininess: 90,
                    specular: new THREE.Color(0xaaaa44),
                });
            }
        });
        scene.add(model);
        window._trucChelou=model;
    }, undefined, function(err){ console.error('models/truc_chelou.glb :', err); });

    loader.load('models/baton.glb', function(gltf) {
        var model = gltf.scene;
        model.scale.set(.20, .20, .20);
        model.position.set(1.3, 0.3, -3.5);
        model.rotation.set(1.4, 0, -0.4);
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/baton.glb :', err); });

    loader.load('models/baton.glb', function(gltf) {
        var model = gltf.scene;
        model.scale.set(.20, .20, .20);
        model.position.set(1.3, 0.3, -3.5);
        model.rotation.set(1.3, 0, -0.5);
        model.traverse(function(child) {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
        });
        scene.add(model);
    }, undefined, function(err){ console.error('models/baton.glb :', err); });
}

/* ═══════════════════════════════════════════════════
   SOLEIL — recalcule la position depuis azimut / altitude
   Azimut  : 0° = +Z, 90° = +X, 180° = -Z, 270° = -X
   Altitude: 0° = horizon, 90° = zénith
   ═══════════════════════════════════════════════════ */
function updateSunPosition() {
    if (!window._sun) return;
    var az  = guiParams.sunAzimuth  * Math.PI / 180;
    var alt = guiParams.sunAltitude * Math.PI / 180;
    var d   = 22;
    window._sun.position.set(
        d * Math.cos(alt) * Math.sin(az),
        d * Math.sin(alt),
        d * Math.cos(alt) * Math.cos(az)
    );
}

/* ═══════════════════════════════════════════════════
   GUI — contrôles étendus
   ═══════════════════════════════════════════════════ */
function buildGUI() {
    var gui = new GUI({ title: 'Vanitas — contrôles' });

    /* ── Flamme ── */
    var folder = gui.addFolder('Flamme');
    folder.add(guiParams, 'flameSpeed', 0.1, 3.0, 0.1).name('Vitesse flamme');
    folder.add(guiParams, 'flameVisible').name('Flamme visible').onChange(function(v) {
        if (window._flame) {
            window._flame.particles.visible = v;
            window._flame.glow.visible      = v;
            window._pointFire.visible       = v;
        }
    });

    /* ── Bulle ── */
    var folder = gui.addFolder('Bulle');

    folder.add(guiParams, 'bubbleVisible').name('Bulle visible').onChange(function(v) {
        if (window._bubble) {
            window._bubble.mesh.visible  = v;
            window._bubble.spot1.visible = v;
            window._bubble.spot2.visible = v;
        }
    });
    folder.add(guiParams, 'bubbleSize', 0.1, 3.0, 0.1)
    .name('Taille bulle')
    .onChange(v => {
        if (window._bubble) {
            window._bubble.mesh.scale.set(v, v, v);
        }
    });

    /* ── Éclairage ── */
    var folder = gui.addFolder('Éclairage');
    folder.add(guiParams, 'ambientLight', 0.0, 1.0, 0.05)
        .name('Lumière ambiante')
        .onChange(function(v) { if (window._ambient) window._ambient.intensity = v; });
    folder.add(guiParams, 'sunIntensity', 0.0, 4.0, 0.05)
        .name('Intensité soleil')
        .onChange(function(v) { if (window._sun) window._sun.intensity = v; });
    folder.add(guiParams, 'sunAzimuth', 0, 360, 1)
        .name('Azimut (°)')
        .onChange(updateSunPosition);
    folder.add(guiParams, 'sunAltitude', 0, 90, 1)
        .name('Altitude (°)')
        .onChange(updateSunPosition);
    folder.add(guiParams, 'sunShadows')
        .name('Ombres')
        .onChange(function(v) { if (window._sun) window._sun.castShadow = v; });

    /* ── Brouillard ── */
    var folder = gui.addFolder('Brouillard');
    folder.add(guiParams, 'fogEnabled')
        .name('Activer')
        .onChange(function(v) {
            scene.fog = v ? new THREE.Fog(0x1a1a2e, guiParams.fogNear, guiParams.fogFar) : null;
        });
    folder.add(guiParams, 'fogNear', 1, 150, 1)
        .name('Début')
        .onChange(function(v) { if (scene.fog) scene.fog.near = v; });
    folder.add(guiParams, 'fogFar', 10, 400, 1)
        .name('Fin')
        .onChange(function(v) { if (scene.fog) scene.fog.far = v; });

    /* ── Caméra ── */
    var folder = gui.addFolder('Caméra');
    folder.add(guiParams, 'freeCamera')
        .name('Caméra libre')
        .onChange(function(v) {
            cameraControls.enabled = v;
            if (!v) {
                /* Retour position initiale */
                camera.position.set(0, 4.7, 13);
                cameraControls.target.set(0, 4.7, 0);
                cameraControls.update();
            }
        });

    /* ── Mirroir ── */
    var folder = gui.addFolder('Mirroir');
    folder.add(guiParams, 'mirrorVisible')
        .name('Afficher miroir')
        .onChange(v => {
            if (window._mirror) window._mirror.visible = v;
        });

    /* ── Post processing ── */
    var folder = gui.addFolder('Post processing');
    folder.add(guiParams, 'kuwahara')
    .name('Effet peinture')
    .onChange(v => {
        if (kuwaharaPass) kuwaharaPass.enabled = v;
    });

}

/* ═══════════════════════════════════════════════════
   FILL SCENE
   ═══════════════════════════════════════════════════ */
function fillScene() {
    buildLights();
    buildSkybox();
    buildFloor();
    buildMirror();
    buildFlame();
    buildFlowers();
    buildBubble();
    buildModels();
}

/* ═══════════════════════════════════════════════════
   ANIMATE / RENDER
   ═══════════════════════════════════════════════════ */
function animate() {
    window.requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();
    var t     = clock.elapsedTime;

    cameraControls.update(delta);

    /* Flamme */
    if (window._flame) {
        var f=window._flame, fd=f.data, fp=f.positions, fs=f.sizes, fc=f.colors;
        var OX=f.ox, OY=f.oy, OZ=f.oz;

        for (var i=0; i<fd.length; i++) {
            var p=fd[i];
            p.life += (delta / p.maxLife) * guiParams.flameSpeed;

            if (p.life >= 1.0) {
                p.life=0; p.maxLife=0.35+Math.random()*0.55;
                p.x=(Math.random()-0.5)*0.12; p.y=OY; p.z=OZ+(Math.random()-0.5)*0.12;
                p.vx=(Math.random()-0.5)*0.013; p.vy=0.022+Math.random()*0.028; p.vz=(Math.random()-0.5)*0.013;
            }

            p.vx += (Math.random()-0.5)*0.003; p.vz += (Math.random()-0.5)*0.003;
            p.vx *= 0.95; p.vz *= 0.95; p.vy *= 0.998;
            p.x  += p.vx * guiParams.flameSpeed;
            p.y  += p.vy * guiParams.flameSpeed;
            p.z  += p.vz * guiParams.flameSpeed;

            fp[i*3]=OX+p.x; fp[i*3+1]=p.y; fp[i*3+2]=p.z;

            var lr=p.life;
            fs[i]=lr<0.25 ? THREE.MathUtils.lerp(4,26,lr/0.25) : THREE.MathUtils.lerp(26,1,(lr-0.25)/0.75);

            if (lr < 0.2) {
                fc[i*3]=1; fc[i*3+1]=THREE.MathUtils.lerp(1,0.65,lr/0.2); fc[i*3+2]=THREE.MathUtils.lerp(0.7,0.05,lr/0.2);
            } else if (lr < 0.6) {
                fc[i*3]=1; fc[i*3+1]=THREE.MathUtils.lerp(0.65,0.25,(lr-0.2)/0.4); fc[i*3+2]=0.02;
            } else {
                fc[i*3]=THREE.MathUtils.lerp(1,0.3,(lr-0.6)/0.4); fc[i*3+1]=THREE.MathUtils.lerp(0.25,0.02,(lr-0.6)/0.4); fc[i*3+2]=0;
            }
        }

        f.particles.geometry.attributes.position.needsUpdate = true;
        f.particles.geometry.attributes.size.needsUpdate     = true;
        f.particles.geometry.attributes.color.needsUpdate    = true;

        window._pointFire.intensity =
            1.7 + Math.sin(t*13.7)*0.28 + Math.sin(t*8.1)*0.16 + Math.sin(t*3.3)*0.08;
        f.glow.material.opacity =
            0.7 + Math.sin(t*9.4)*0.12 + Math.sin(t*5.1)*0.06;
    }

    /* Bulle */
    if (window._bubble) {
        var b = window._bubble;
        var fy = Math.sin(t*0.4)*0.08, fx = Math.sin(t*0.27)*0.04;
        b.mesh.position.y = b.y+fy; b.mesh.position.x = b.x+fx;
        b.spot1.position.x = b.x+fx-0.45; b.spot1.position.y = b.y+fy+0.55;
        b.spot2.position.x = b.x+fx+0.15; b.spot2.position.y = b.y+fy+0.65;

        bubbleFrameCount++;
        if (bubbleFrameCount % 3 === 0) {
            bubbleCubeCamera.position.copy(b.mesh.position);
            bubbleCubeCamera.update(renderer, reflectionScene);
            b.mat.envMap      = bubbleCubeRenderTarget.texture;
            b.mat.needsUpdate = true;
        }
    }

    composer.render(scene, camera);
}

init();
fillScene();
buildGUI();
buildPostProcessing();
animate();
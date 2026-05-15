"use strict"; 

import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

import Stats from 'three/addons/libs/stats.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

var camera, renderer; 
var windowScale;

window.scene = new THREE.Scene();

var cameraControls;
var clock = new THREE.Clock();

var stats;
var dustParticles;
var bugSprite; 

var light;
var ambientLight;

var monVaseMesh = null; 

var allLemons = [];
var raycaster = new THREE.Raycaster();
var mouse = new THREE.Vector2();

var cubeCamera, cubeRenderTarget;
var cup; 

function setPivotToBottom(mesh) {
    mesh.geometry.computeBoundingBox();
    var minY = mesh.geometry.boundingBox.min.y;
    mesh.geometry.translate(0, -minY, 0);
}  

function fillscene() {
    window.scene.fog = new THREE.Fog( 0x000000, 3000, 15000 );

    var enviMap = new THREE.CubeTextureLoader()
        .setPath( 'textures/skybox/' )
        .load( ['px2.jpg', 'nx2.jpg',
                'py2.jpg', 'ny2.jpg',
                'pz2.jpg', 'nz2.jpg' ]);

    ambientLight = new THREE.AmbientLight( 0xFFFFFF, 0 ); 
    window.scene.add(ambientLight); 

    var light3 = new THREE.SpotLight( 0xFFFFFF, 1 );
    light3.position.set( 0, 4300, 2500 );
    light3.target.position.set( 0, 0, 0 );
    light3.angle = Math.PI / 16; 
    light3.decay = 0; 
    window.scene.add(light3);
    window.scene.add(light3.target);

    var neonGeo = new THREE.CylinderGeometry(15, 15, 800, 32);
    var neonMat = new THREE.MeshStandardMaterial({ 
        color: 0xffaa00, 
        emissive: 0xffaa00, 
        emissiveIntensity: 5,
    });
    var neonBar = new THREE.Mesh(neonGeo, neonMat);
    
    neonBar.position.set(-800, 0, 3200);
    window.scene.add(neonBar);

    var neonLight = new THREE.PointLight(0xffaa00, 2.0, 6000); 
    neonLight.position.copy(neonBar.position);
    neonLight.decay = 0; 
    window.scene.add(neonLight);

    const roomTextureLoader = new THREE.TextureLoader();
    
    const wallTexture = roomTextureLoader.load('textures/wall.jpg'); 
    wallTexture.wrapS = THREE.RepeatWrapping;
    wallTexture.wrapT = THREE.RepeatWrapping;
    wallTexture.repeat.set(4, 2); 
    wallTexture.mapping = THREE.EquirectangularReflectionMapping;

    const floorTexture = roomTextureLoader.load('textures/plancher.jpg'); 
    floorTexture.wrapS = THREE.RepeatWrapping;
    floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(8, 8); 

    const ceilTexture = roomTextureLoader.load('textures/concrete.jpg'); 
    ceilTexture.wrapS = THREE.RepeatWrapping;
    ceilTexture.wrapT = THREE.RepeatWrapping;
    ceilTexture.repeat.set(8, 8); 

    var copperTexture = new THREE.TextureLoader().load('textures/copper.jpg');

    cubeRenderTarget = new THREE.WebGLCubeRenderTarget(512, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter
    });
    cubeCamera = new THREE.CubeCamera(1, 15000, cubeRenderTarget);
    cubeCamera.position.set(0, 400, 0); 
    window.scene.add(cubeCamera);

    var cupMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xCD7F32, 
        map: copperTexture, 
        envMap: cubeRenderTarget.texture, 
        metalness: 0.9,  
        roughness: 0.2   
    });
    
    var cupHeight = 800;
    var cupGeo = new THREE.CylinderGeometry( 298, 340, cupHeight, 64 );
    cupGeo.translate(0, cupHeight / 2, 0); 

    cup = new THREE.Mesh( cupGeo, cupMaterial );
    cup.position.set(0, 0, 0); 
    cup.castShadow = true;
    cup.receiveShadow = true;
    window.scene.add( cup );

    const vaseLoader = new OBJLoader();
    vaseLoader.load('Vase/vase.obj', function (object) {
        object.traverse(function (child) {
            if (child.isMesh) {
                child.material = new THREE.MeshPhysicalMaterial({
                    color: 0xE5E1E1,       
                    metalness: 0.0,        
                    roughness: 0.05,       
                    transmission: 0.9,     
                    transparent: true,     
                    opacity: 0.8,     
                    envMap: enviMap,       
                    side: THREE.DoubleSide 
                });
                monVaseMesh = child; 
                child.castShadow = true;
                child.receiveShadow = true;
                setPivotToBottom(child);
            }
        });
        object.position.set(500, 0, -400);
        object.scale.set(300, 300, 300);
        window.scene.add(object);
    });

    var floorY = 0; 

    var lemonConfig = [
        { x: -350, y: floorY, z: 200, rot: 0.5 },
        { x: 280, y: floorY, z: 200, rot: 1.2 },  
        { x: 350, y: floorY, z: 50, rot: 2.5 },  
        { x: 320, y: 122, z: 150, rot: 0.8 } 
    ];

    const mtlLoader = new MTLLoader();
    mtlLoader.setPath('Lemon/');
    mtlLoader.load('Lemon_01.mtl', function (materials) {
        materials.preload();
        
        const objLoader = new OBJLoader();
        objLoader.setMaterials(materials);
        objLoader.setPath('Lemon/');
        
        objLoader.load('Lemon_01.obj', function (baseObject) {
            const textureLoader = new THREE.TextureLoader();
            const colorMap = textureLoader.load('Lemon/Lemon.jpg'); 

            baseObject.traverse(function (child) {
                if (child.isMesh) {
                    child.geometry.deleteAttribute('normal');
                    child.geometry = BufferGeometryUtils.mergeVertices(child.geometry, 0.001);
                    child.geometry.computeVertexNormals();
                    child.material.flatShading = false;
                    child.material.map = colorMap;      
                    child.material.shininess = 30;    
                    child.castShadow = true;
                    child.receiveShadow = true;
                    setPivotToBottom(child);
                }
            });

            lemonConfig.forEach(function(pos) {
                let lemonInstance = baseObject.clone();
                lemonInstance.position.set(pos.x, pos.y, pos.z);
                lemonInstance.rotateY(pos.rot);
                lemonInstance.rotateZ(Math.random() * 0.5); 
                window.scene.add(lemonInstance);
                allLemons.push(lemonInstance); 
            });

            var vaseLemonConfig = [
                { x: 500.0, y: 80.0, z: -400.0, rotX: 0.45, rotY: 2.10, rotZ: 1.15 },
                { x: 495.9, y: 82.0, z: -379.6, rotX: 1.20, rotY: 0.45, rotZ: 0.80 },
                { x: 500.0, y: 85.0, z: -400.0, rotX: 1.12, rotY: 0.34, rotZ: 2.50 },
                { x: 512.4, y: 87.0, z: -416.6, rotX: 0.50, rotY: 1.10, rotZ: 2.30 },
                { x: 510.0, y: 90.0, z: -390.0, rotX: 2.34, rotY: 1.89, rotZ: 0.45 },
                { x: 484.3, y: 92.0, z: -391.8, rotX: 1.40, rotY: 2.20, rotZ: 0.10 },
                { x: 464.2, y: 95.0, z: -421.4, rotX: 0.98, rotY: 4.21, rotZ: 1.32 },
                { x: 552.5, y: 98.0, z: -413.1, rotX: 0.30, rotY: 0.80, rotZ: 1.90 },
                { x: 605.4, y: 100.0, z: -396.0, rotX: 1.56, rotY: 0.12, rotZ: 2.11 },
                { x: 424.4, y: 105.0, z: -366.3, rotX: 2.10, rotY: 3.40, rotZ: 0.60 },
                { x: 395.2, y: 110.0, z: -409.3, rotX: 3.10, rotY: 1.23, rotZ: 0.89 },
                { x: 485.0, y: 115.0, z: -425.0, rotX: 1.10, rotY: 0.15, rotZ: 2.40 },
                { x: 513.8, y: 120.0, z: -505.3, rotX: 0.23, rotY: 2.56, rotZ: 1.78 },
                { x: 542.8, y: 125.0, z: -333.3, rotX: 0.70, rotY: 1.40, rotZ: 0.30 },
                { x: 498.0, y: 130.0, z: -340.0, rotX: 1.87, rotY: 0.78, rotZ: 0.12 },
                { x: 567.6, y: 135.0, z: -358.1, rotX: 2.20, rotY: 2.10, rotZ: 1.10 },
                { x: 635.8, y: 140.0, z: -445.7, rotX: 2.45, rotY: 3.14, rotZ: 1.56 },
                { x: 435.2, y: 145.0, z: -408.4, rotX: 0.80, rotY: 0.50, rotZ: 2.10 },
                { x: 350.7, y: 150.0, z: -380.2, rotX: 0.11, rotY: 1.56, rotZ: 2.89 },
                { x: 520.5, y: 155.0, z: -460.8, rotX: 1.30, rotY: 2.80, rotZ: 0.40 },
                { x: 500.0, y: 83.0, z: -400.0, rotX: 1.10, rotY: 0.20, rotZ: 0.50 },
                { x: 528.9, y: 88.0, z: -328.2, rotX: 0.60, rotY: 2.40, rotZ: 1.20 },
                { x: 540.0, y: 94.0, z: -430.0, rotX: 1.90, rotY: 0.30, rotZ: 2.10 },
                { x: 427.2, y: 102.0, z: -263.9, rotX: 0.40, rotY: 1.50, rotZ: 0.80 },
                { x: 482.7, y: 108.0, z: -535.5, rotX: 2.20, rotY: 3.10, rotZ: 0.40 },
                { x: 560.0, y: 114.0, z: -400.0, rotX: 0.70, rotY: 0.90, rotZ: 1.50 },
                { x: 354.8, y: 118.0, z: -445.5, rotX: 1.30, rotY: 2.60, rotZ: 0.20 },
                { x: 500.1, y: 124.0, z: -345.4, rotX: 2.50, rotY: 1.70, rotZ: 1.10 },
                { x: 455.0, y: 128.0, z: -415.7, rotX: 0.10, rotY: 0.40, rotZ: 2.30 },
                { x: 551.0, y: 132.0, z: -468.4, rotX: 1.80, rotY: 2.50, rotZ: 0.90 },
                { x: 595.8, y: 138.0, z: -374.1, rotX: 0.90, rotY: 0.10, rotZ: 1.40 },
                { x: 474.9, y: 142.0, z: -325.1, rotX: 2.40, rotY: 3.50, rotZ: 0.60 },
                { x: 515.8, y: 146.0, z: -400.1, rotX: 1.10, rotY: 1.40, rotZ: 2.20 },
                { x: 390.6, y: 152.0, z: -440.3, rotX: 0.20, rotY: 2.80, rotZ: 1.70 },
                { x: 540.0, y: 154.0, z: -340.0, rotX: 1.50, rotY: 0.60, rotZ: 0.30 },
                { x: 580.3, y: 160.0, z: -320.4, rotX: 1.42, rotY: 0.98, rotZ: 0.45 },
                { x: 530.1, y: 165.0, z: -380.9, rotX: 0.20, rotY: 1.50, rotZ: 2.10 },
                { x: 420.9, y: 170.0, z: -480.1, rotX: 2.11, rotY: 2.10, rotZ: 1.12 },
                { x: 460.5, y: 175.0, z: -420.4, rotX: 1.10, rotY: 0.90, rotZ: 0.30 },
                { x: 505.4, y: 180.0, z: -405.6, rotX: 0.56, rotY: 0.34, rotZ: 3.10 },
                { x: 610.2, y: 185.0, z: -360.5, rotX: 2.40, rotY: 1.20, rotZ: 1.50 },
                { x: 630.2, y: 190.0, z: -410.3, rotX: 1.23, rotY: 4.56, rotZ: 0.23 },
                { x: 400.4, y: 195.0, z: -450.7, rotX: 0.10, rotY: 2.20, rotZ: 0.80 },
                { x: 310.5, y: 200.0, z: -395.8, rotX: 3.14, rotY: 1.12, rotZ: 1.87 },
                { x: 430.8, y: 205.0, z: -320.4, rotX: 0.60, rotY: 0.40, rotZ: 2.20 },
                { x: 520.1, y: 210.0, z: -610.4, rotX: 0.89, rotY: 2.45, rotZ: 0.56 },
                { x: 550.3, y: 215.0, z: -480.9, rotX: 1.50, rotY: 1.80, rotZ: 1.10 },
                { x: 480.7, y: 220.0, z: -190.2, rotX: 1.56, rotY: 0.23, rotZ: 2.45 },
                { x: 620.1, y: 225.0, z: -310.5, rotX: 0.20, rotY: 3.10, rotZ: 0.40 },
                { x: 650.4, y: 230.0, z: -350.6, rotX: 2.10, rotY: 1.87, rotZ: 1.23 },
                { x: 380.5, y: 235.0, z: -420.8, rotX: 1.10, rotY: 0.90, rotZ: 2.80 },
                { x: 270.9, y: 240.0, z: -450.1, rotX: 0.45, rotY: 3.10, rotZ: 0.98 },
                { x: 410.2, y: 245.0, z: -380.4, rotX: 2.30, rotY: 1.40, rotZ: 0.10 },
                { x: 500.0, y: 250.0, z: -400.0, rotX: 1.12, rotY: 0.56, rotZ: 2.11 },
                { x: 580.6, y: 255.0, z: -450.2, rotX: 0.70, rotY: 2.20, rotZ: 1.30 },
                { x: 600.5, y: 260.0, z: -550.3, rotX: 3.14, rotY: 2.11, rotZ: 0.34 },
                { x: 480.1, y: 265.0, z: -310.9, rotX: 1.40, rotY: 0.50, rotZ: 2.50 },
                { x: 400.1, y: 270.0, z: -250.8, rotX: 0.23, rotY: 1.23, rotZ: 1.56 },
                { x: 520.4, y: 275.0, z: -460.5, rotX: 2.10, rotY: 3.40, rotZ: 0.80 },
                { x: 550.8, y: 280.0, z: -400.2, rotX: 2.45, rotY: 4.21, rotZ: 0.89 },
                { x: 440.9, y: 285.0, z: -360.3, rotX: 0.40, rotY: 1.10, rotZ: 2.20 },
                { x: 520.2, y: 162.0, z: -430.4, rotX: 1.30, rotY: 0.20, rotZ: 0.90 },
                { x: 490.5, y: 172.0, z: -330.1, rotX: 0.50, rotY: 2.80, rotZ: 1.40 },
                { x: 560.0, y: 182.0, z: -450.0, rotX: 2.10, rotY: 0.90, rotZ: 0.30 },
                { x: 380.4, y: 192.0, z: -280.2, rotX: 1.10, rotY: 3.40, rotZ: 2.20 },
                { x: 560.8, y: 202.0, z: -400.9, rotX: 0.70, rotY: 1.20, rotZ: 0.50 },
                { x: 440.1, y: 212.0, z: -550.5, rotX: 2.50, rotY: 0.40, rotZ: 1.80 },
                { x: 610.3, y: 222.0, z: -440.7, rotX: 0.40, rotY: 2.10, rotZ: 3.10 },
                { x: 340.9, y: 232.0, z: -360.3, rotX: 1.50, rotY: 0.80, rotZ: 1.10 },
                { x: 530.4, y: 242.0, z: -250.8, rotX: 3.10, rotY: 1.40, rotZ: 0.60 },
                { x: 470.2, y: 252.0, z: -520.1, rotX: 0.90, rotY: 2.60, rotZ: 2.40 },
                { x: 680.1, y: 262.0, z: -390.6, rotX: 1.80, rotY: 0.30, rotZ: 0.90 },
                { x: 410.5, y: 272.0, z: -460.3, rotX: 0.60, rotY: 1.90, rotZ: 0.20 },
                { x: 590.7, y: 278.0, z: -310.1, rotX: 1.20, rotY: 0.50, rotZ: 2.50 },
                { x: 460.3, y: 282.0, z: -380.4, rotX: 2.40, rotY: 3.10, rotZ: 1.30 },
                { x: 540.2, y: 284.0, z: -450.8, rotX: 0.30, rotY: 1.10, rotZ: 0.70 },
                { x: 630.3, y: 290.0, z: -400.5, rotX: 1.87, rotY: 0.12, rotZ: 2.10 },
                { x: 610.5, y: 295.0, z: -340.2, rotX: 0.30, rotY: 2.10, rotZ: 1.50 },
                { x: 250.1, y: 300.0, z: -400.9, rotX: 0.56, rotY: 2.56, rotZ: 0.11 },
                { x: 380.4, y: 305.0, z: -460.1, rotX: 1.50, rotY: 0.80, rotZ: 2.30 },
                { x: 500.4, y: 310.0, z: -120.4, rotX: 2.11, rotY: 0.78, rotZ: 3.14 },
                { x: 530.8, y: 315.0, z: -280.6, rotX: 0.40, rotY: 1.90, rotZ: 0.70 },
                { x: 500.9, y: 320.0, z: -600.2, rotX: 1.23, rotY: 3.14, rotZ: 1.56 },
                { x: 420.2, y: 325.0, z: -510.4, rotX: 2.20, rotY: 0.50, rotZ: 1.10 },
                { x: 664.81, y: 330.0, z: -263.18, rotX: 3.10, rotY: 1.56, rotZ: 0.45 },
                { x: 590.6, y: 335.0, z: -380.9, rotX: 0.80, rotY: 2.40, rotZ: 2.10 },
                { x: 320.5, y: 340.0, z: -550.1, rotX: 0.98, rotY: 0.34, rotZ: 2.56 },
                { x: 410.1, y: 345.0, z: -310.8, rotX: 1.40, rotY: 1.10, rotZ: 0.30 },
                { x: 450.7, y: 350.0, z: -350.8, rotX: 2.45, rotY: 2.10, rotZ: 1.23 },
                { x: 520.4, y: 355.0, z: -410.2, rotX: 0.50, rotY: 3.10, rotZ: 2.50 },
                { x: 550.1, y: 360.0, z: -450.4, rotX: 0.12, rotY: 4.56, rotZ: 0.98 },
                { x: 480.9, y: 365.0, z: -330.6, rotX: 1.90, rotY: 0.70, rotZ: 1.40 },
                { x: 620.4, y: 370.0, z: -400.2, rotX: 1.56, rotY: 1.12, rotZ: 3.10 },
                { x: 500.2, y: 375.0, z: -430.5, rotX: 0.30, rotY: 2.50, rotZ: 0.80 },
                { x: 380.8, y: 380.0, z: -400.6, rotX: 2.11, rotY: 0.23, rotZ: 1.87 },
                { x: 460.5, y: 385.0, z: -370.1, rotX: 1.10, rotY: 1.40, rotZ: 2.20 },
                { x: 540.3, y: 292.0, z: -480.7, rotX: 1.40, rotY: 0.80, rotZ: 2.10 },
                { x: 460.1, y: 298.0, z: -320.5, rotX: 0.60, rotY: 2.30, rotZ: 1.10 },
                { x: 620.8, y: 304.0, z: -430.4, rotX: 1.90, rotY: 0.40, rotZ: 0.30 },
                { x: 360.2, y: 312.0, z: -390.1, rotX: 2.50, rotY: 1.20, rotZ: 0.80 },
                { x: 510.9, y: 318.0, z: -540.6, rotX: 0.40, rotY: 3.10, rotZ: 1.50 },
                { x: 640.4, y: 324.0, z: -360.2, rotX: 1.10, rotY: 0.90, rotZ: 2.40 },
                { x: 430.7, y: 332.0, z: -270.5, rotX: 0.70, rotY: 2.10, rotZ: 0.20 },
                { x: 550.1, y: 338.0, z: -490.8, rotX: 1.50, rotY: 0.50, rotZ: 3.10 },
                { x: 490.6, y: 344.0, z: -310.2, rotX: 2.20, rotY: 1.80, rotZ: 0.60 },
                { x: 570.3, y: 352.0, z: -410.9, rotX: 0.30, rotY: 2.60, rotZ: 1.40 },
                { x: 400.1, y: 358.0, z: -380.4, rotX: 1.80, rotY: 0.10, rotZ: 0.90 },
                { x: 630.9, y: 364.0, z: -340.6, rotX: 0.90, rotY: 1.50, rotZ: 2.30 },
                { x: 520.5, y: 372.0, z: -460.1, rotX: 2.40, rotY: 3.40, rotZ: 1.20 },
                { x: 450.2, y: 378.0, z: -390.5, rotX: 1.10, rotY: 0.70, rotZ: 0.40 },
                { x: 580.4, y: 384.0, z: -320.7, rotX: 0.20, rotY: 2.20, rotZ: 1.70 }
            ];

            vaseLemonConfig.forEach(function(pos) {
                let citronVase = baseObject.clone();
                citronVase.scale.set(0.5, 0.5, 0.5); 
                citronVase.position.set(pos.x, pos.y, pos.z);
                citronVase.rotation.set(pos.rotX, pos.rotY, pos.rotZ);
                window.scene.add(citronVase);
                allLemons.push(citronVase); 
            });
        });
    });

    const tableMtlLoader = new MTLLoader();
    tableMtlLoader.setPath('Table/');
    tableMtlLoader.load('table.mtl', function (materials) {
        materials.preload();
        
        const tableObjLoader = new OBJLoader();
        tableObjLoader.setMaterials(materials);
        tableObjLoader.setPath('Table/');
        
        tableObjLoader.load('table.obj', function (object) {
            const textureLoader = new THREE.TextureLoader();
            const colorMap = textureLoader.load('Table/wood.jpg'); 
            const normalMap = textureLoader.load('Table/wood_Normal.jpg');
            const specularMap = textureLoader.load('Table/wood_Specular.jpg');

            const repeatX = 1; 
            const repeatY = 1; 

            [colorMap, normalMap, specularMap].forEach(function(map) {
                map.wrapS = THREE.RepeatWrapping; 
                map.wrapT = THREE.RepeatWrapping; 
                map.repeat.set(repeatX, repeatY); 
            });

            object.traverse(function (child) {
                if (child.isMesh) {
                    child.material.map = colorMap;
                    child.material.normalMap = normalMap;
                    child.material.specularMap = specularMap;
                    child.material.shininess = 50;
                    if (child.material.color) {
                        child.material.color.setHex(0xFFFFFF);
                    }
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            var scale = 100;
            object.scale.set(scale, scale, scale);
            var box = new THREE.Box3().setFromObject(object);
            var tableTopY = box.max.y; 
            var tableCenter = box.getCenter(new THREE.Vector3());

            object.position.set(0 - tableCenter.x, -tableTopY, 0 - tableCenter.z);
            window.scene.add(object);
        });
    });

    var roomGeo = new THREE.BoxGeometry(12000, 6000, 12000);
    
    var wallMat = new THREE.MeshPhongMaterial({ color: 0xFFFFFF, map: wallTexture, side: THREE.BackSide, shininess: 10 });
    var floorMat = new THREE.MeshPhongMaterial({ color: 0xFFFFFF, map: floorTexture, side: THREE.BackSide, shininess: 10 });
    var ceilMat = new THREE.MeshPhongMaterial({ color: 0xFFFFFF, map: ceilTexture, side: THREE.BackSide, shininess: 10 });

    var roomMaterials = [wallMat, wallMat, ceilMat, floorMat, wallMat, wallMat];

    var room = new THREE.Mesh(roomGeo, roomMaterials);
    room.position.set(0, 1500, 0);
    room.receiveShadow = true;
    window.scene.add(room);

    var mirrorGeo = new THREE.PlaneGeometry(4000, 2000);
    var mirror = new Reflector(mirrorGeo, {
        clipBias: 0.003,
        textureWidth: window.innerWidth * window.devicePixelRatio,
        textureHeight: window.innerHeight * window.devicePixelRatio,
        color: 0x889999
    });
    mirror.position.set(0, 1000, -5900);
    window.scene.add(mirror);

    var dustCount = 400;
    var dustGeo = new THREE.BufferGeometry();
    var dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 11000;
        dustPos[i * 3 + 1] = (Math.random() * 6000) - 1500;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 11000;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    var dustMat = new THREE.PointsMaterial({
        color: 0xFFFFFF,
        size: 25,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    dustParticles = new THREE.Points(dustGeo, dustMat);
    window.scene.add(dustParticles);

    const bugTextureLoader = new THREE.TextureLoader();
    const bugMap = bugTextureLoader.load('textures/bug.png');
    const bugMaterial = new THREE.SpriteMaterial({ 
        map: bugMap, 
        color: 0xffffff,
        transparent: true 
    });
    bugSprite = new THREE.Sprite(bugMaterial);
    bugSprite.scale.set(40, 40, 1); 
    window.scene.add(bugSprite);

    const gui = new GUI();
    const objetsFolder = gui.addFolder('Objets');
    const params = {
        tailleCylindre: 1
    };
    objetsFolder.add(params, 'tailleCylindre', 0.1, 3).name('Hauteur Cylindre').onChange(function(value) {
        cup.scale.set(1, value, 1);
    });

    const cameraFolder = gui.addFolder('Camera');
    cameraFolder.add(camera.position, 'x').name('X').disable().listen();
    cameraFolder.add(camera.position, 'y').name('Y').disable().listen();
    cameraFolder.add(camera.position, 'z').name('Z').disable().listen();
    
    gui.add(ambientLight, 'intensity', 0, 5).name('Intensité générale');
    
    cameraFolder.open(); 
}

function onPointerDown(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    var intersects = raycaster.intersectObjects(allLemons, true);

    if (intersects.length > 0) {
        let hitMesh = intersects[0].object;
        let lemonRoot = hitMesh;

        while (lemonRoot.parent && !allLemons.includes(lemonRoot)) {
            lemonRoot = lemonRoot.parent;
        }

        console.log("Citron clique aux coordonnees :", 
            "X:", lemonRoot.position.x.toFixed(2), 
            "Y:", lemonRoot.position.y.toFixed(2), 
            "Z:", lemonRoot.position.z.toFixed(2)
        );

        hitMesh.material = hitMesh.material.clone();
        hitMesh.material.color.set(0xff0000);
    }
}

function init() {
    var canvasWidth = window.innerWidth;
    var canvasHeight = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(canvasWidth, canvasHeight);
    
    renderer.setClearColor(0x000000, 1.0);
    
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;       

    if (!window.scene) window.scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(45, canvasWidth / canvasHeight, 1, 30000);
    camera.position.set(0, 1500, 3000); 
    camera.lookAt(0, -100, 0);

    cameraControls = new OrbitControls(camera, renderer.domElement);

    stats = new Stats();
    document.body.appendChild(stats.dom);

    window.addEventListener('pointerdown', onPointerDown);
}

function animate() {
    requestAnimationFrame(animate);
    render();
    if (stats) stats.update();
}

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);

    if (cup && cubeCamera) {
        cup.visible = false; 
        cubeCamera.update(renderer, window.scene);
        cup.visible = true; 
    }
    
    if (dustParticles) {
        var positions = dustParticles.geometry.attributes.position.array;
        var particuleCount = dustParticles.geometry.attributes.position.count;
        for (let i = 0; i < particuleCount; i++) {
            positions[i * 3 + 1] -= 20 * delta;
            positions[i * 3] += Math.sin(Date.now() * 0.001 + i) * 15 * delta;
            positions[i * 3 + 2] += Math.cos(Date.now() * 0.002 + i) * 15 * delta;
            if (positions[i * 3 + 1] < -1500) {
                positions[i * 3 + 1] = 4500;
            }
        }
        dustParticles.geometry.attributes.position.needsUpdate = true;
    }

    if (bugSprite) {
        var time = Date.now() * 0.001; 
        var orbitRadius = 1000; 
        var orbitSpeed = 1.2; 
        bugSprite.position.x = Math.cos(time * orbitSpeed) * orbitRadius;
        bugSprite.position.z = Math.sin(time * orbitSpeed) * orbitRadius;
        bugSprite.position.y = 500 + Math.sin(time * 4) * 100;
    }

    renderer.render(window.scene, camera);
}

function addToDOM() {
    var container = document.getElementById("webGL");
    if (container) {
        container.appendChild( renderer.domElement );
    } else {
        document.body.appendChild( renderer.domElement );
    }
}

try {
    init();
    addToDOM();
    fillscene();
    animate();
} catch (e) {
    console.log(e);
}
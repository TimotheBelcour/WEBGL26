"use strict";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Coordinates } from "../lib/Coordinates.js";
import { dat } from "../lib/dat.gui.min.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js"; // pour le miroir

var camera, renderer;
var windowScale;
window.scene = new THREE.Scene();
var cameraControls, effectController;
var clock = new THREE.Clock();
var gridX = false;
var gridY = false;
var gridZ = false;
var axes = false;
var ground = true;
var light;

function fillScene() {
    window.scene.fog = new THREE.Fog(0x050505, 150, 400);

    // Lumières
    // Ambiant sombre
    window.scene.add(new THREE.AmbientLight(0xffffff, 0.15));

    // Lumière directionnelle principale
    light = new THREE.DirectionalLight(0xffe5c7, 3);
    light.position.set(650, 600, 50);
    light.target.position.set(0, 100, -40);

    light.castShadow = true;
    light.shadow.mapSize.width = 4096;
    light.shadow.mapSize.height = 4096;
    light.shadow.intensity = 0.6;

    light.shadow.camera.near = 1;
    light.shadow.camera.far = 1000;
    light.shadow.camera.left = -300;
    light.shadow.camera.right = 300;
    light.shadow.camera.top = 300;
    light.shadow.camera.bottom = -300;

    window.scene.background = new THREE.CubeTextureLoader()
        .setPath("textures/skybox/")
        .load(["px.jpg", "nx.jpg", "py.jpg", "ny.jpg", "pz.jpg", "nz.jpg"]);

    window.scene.environment = window.scene.background;

    window.scene.add(light);
    window.scene.add(light.target);

    var textureLoader = new THREE.TextureLoader();

    //Plancher
    var floorTexture = textureLoader.load("textures/texture_sol.jpg");
    floorTexture.encoding = THREE.sRGBEncoding;
    floorTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    floorTexture.wrapS = THREE.RepeatWrapping;
    floorTexture.wrapT = THREE.RepeatWrapping;
    floorTexture.repeat.set(1, 1);
    var floorMaterial = new THREE.MeshStandardMaterial({
        map: floorTexture,
        side: THREE.DoubleSide,
    });

    var floorGeometry = new THREE.PlaneGeometry(500, 500);
    var floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.position.set(0, 0, 0);
    floorMesh.rotation.x = -Math.PI / 2;
    window.scene.add(floorMesh);

    //mur du fond
    var murfondTexture = textureLoader.load("textures/mur_pierre.jpg");
    murfondTexture.encoding = THREE.sRGBEncoding;
    murfondTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    murfondTexture.wrapS = THREE.RepeatWrapping;
    murfondTexture.wrapT = THREE.RepeatWrapping;
    //murfondTexture.repeat.set(1, 1);
    var murfondMaterial = new THREE.MeshStandardMaterial({
        map: murfondTexture,
        side: THREE.DoubleSide,
    });

    var floorGeometry = new THREE.PlaneGeometry(500, 400);
    var murfondMesh = new THREE.Mesh(floorGeometry, murfondMaterial);
    murfondMesh.position.set(-1, 200, 250);

    window.scene.add(murfondMesh);

    //mur de droite
    var murdroiteTexture = textureLoader.load("textures/mur_pierre.jpg");
    murdroiteTexture.encoding = THREE.sRGBEncoding;
    murdroiteTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    murdroiteTexture.wrapS = THREE.RepeatWrapping;
    murdroiteTexture.wrapT = THREE.RepeatWrapping;
    //murfondTexture.repeat.set(1, 1);
    var murdroiteMaterial = new THREE.MeshStandardMaterial({
        map: murdroiteTexture,
        side: THREE.DoubleSide,
    });

    var floorGeometry = new THREE.PlaneGeometry(500, 400);
    var murdroiteMesh = new THREE.Mesh(floorGeometry, murdroiteMaterial);
    murdroiteMesh.position.set(249, 200, -1);
    murdroiteMesh.rotation.y = -Math.PI / 2;
    window.scene.add(murdroiteMesh);

    //mur de gauche

    var murgaucheTexture = textureLoader.load("textures/mur_pierre.jpg");
    murgaucheTexture.encoding = THREE.sRGBEncoding;
    murgaucheTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    murgaucheTexture.wrapS = THREE.RepeatWrapping;
    murgaucheTexture.wrapT = THREE.RepeatWrapping;
    //murfondTexture.repeat.set(1, 1);
    var murgaucheMaterial = new THREE.MeshStandardMaterial({
        map: murgaucheTexture,
        side: THREE.DoubleSide,
    });

    var floorGeometry = new THREE.PlaneGeometry(500, 400);
    var murgaucheMesh = new THREE.Mesh(floorGeometry, murgaucheMaterial);
    murgaucheMesh.position.set(-249, 200, -1);
    murgaucheMesh.rotation.y = Math.PI / 2;
    window.scene.add(murgaucheMesh);

    //Table
    var tableTexture = textureLoader.load("textures/texture_table.png");
    tableTexture.encoding = THREE.sRGBEncoding;
    tableTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tableTexture.wrapS = THREE.RepeatWrapping;
    tableTexture.wrapT = THREE.RepeatWrapping;
    tableTexture.repeat.set(1, 1);
    var tableMaterial = new THREE.MeshStandardMaterial({
        map: tableTexture,
        side: THREE.DoubleSide,
    });
    var tableGeometry = new THREE.BoxGeometry(180, 300, 10);
    var tableMesh = new THREE.Mesh(tableGeometry, tableMaterial);
    tableMesh.position.set(0, 100, 0);
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.rotation.z = Math.PI / 2;

    tableMesh.receiveShadow = true;

    window.scene.add(tableMesh);

    //pieds de table
    var legGeometry = new THREE.BoxGeometry(15, 100, 15);
    var legMaterial = new THREE.MeshStandardMaterial({ color: 0x654321 });
    var legMesh1 = new THREE.Mesh(legGeometry, legMaterial);
    legMesh1.position.set(-130, 50, -75);
    window.scene.add(legMesh1);

    var legMesh2 = new THREE.Mesh(legGeometry, legMaterial);
    legMesh2.position.set(130, 50, -75);
    window.scene.add(legMesh2);
    var legMesh3 = new THREE.Mesh(legGeometry, legMaterial);
    legMesh3.position.set(-130, 50, 75);
    window.scene.add(legMesh3);
    var legMesh4 = new THREE.Mesh(legGeometry, legMaterial);
    legMesh4.position.set(130, 50, 75);
    window.scene.add(legMesh4);

    //Assiettes
    var loader = new OBJLoader();
    loader.load("object3D/assiette.obj", function(object) {
        object.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                child.material = new THREE.MeshStandardMaterial({
                    envMap: window.scene.environment,
                    metalness: 0.1,

                    roughness: 0.05,
                });
            }
        });
        // Positions pour les 4 assiettes
        const instances = [
            { x: -35, y: 110, z: -15 },
            { x: -35, y: 113, z: -15 },
            { x: -35, y: 116, z: -15 },
            { x: -35, y: 119, z: -15 },
        ];

        instances.forEach((p) => {
            const inst = object.clone(true);
            inst.position.set(p.x, p.y, p.z);
            inst.scale.set(1.5, 1.5, 1.5);
            inst.rotation.x = -Math.PI / 2;
            window.scene.add(inst);
        });
    });

    //Tonneau

    // Fonction pour créer le tonneau
    function createProceduralBarrel(woodTexture) {
        const barrelGroup = new THREE.Group();

        const height = 65;
        const radiusEnds = 20;
        const radiusMiddle = 25;
        const radialSegments = 32;

        //Le corps du tonneau (Cylindre déformé)
        const barrelGeometry = new THREE.CylinderGeometry(
            radiusEnds,
            radiusEnds,
            height,
            radialSegments,
            15,
            true,
        );
        const pos = barrelGeometry.attributes.position;
        const v = new THREE.Vector3();

        // Déformation pour créer le "ventre" du tonneau
        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            const yNorm = v.y / (height / 2); // de -1 à 1
            const bulge = 1 - yNorm * yNorm; // Parabole
            const currentRadius = radiusEnds + (radiusMiddle - radiusEnds) * bulge;

            const angle = Math.atan2(v.z, v.x);
            v.x = Math.cos(angle) * currentRadius;
            v.z = Math.sin(angle) * currentRadius;
            pos.setXYZ(i, v.x, v.y, v.z);
        }
        barrelGeometry.computeVertexNormals();

        const barrelMaterial = new THREE.MeshStandardMaterial({
            map: woodTexture,
            normalMap: woodNormal,
            normalScale: new THREE.Vector2(0.5, 0.5),

            // Brillance (Roughness Map)
            roughnessMap: woodRoughness,
            roughness: 1.0,
            metalness: 0.0,

            side: THREE.DoubleSide,
        });

        const barrelBody = new THREE.Mesh(barrelGeometry, barrelMaterial);
        barrelGroup.add(barrelBody);

        // Le couvercles (Bas)
        const lidGeometry = new THREE.CircleGeometry(
            radiusEnds - 0.5,
            radialSegments,
        );

        const bottomLid = new THREE.Mesh(lidGeometry, barrelMaterial);
        bottomLid.rotation.x = Math.PI / 2;
        bottomLid.position.y = -height / 2;

        barrelGroup.add(bottomLid);

        //Les cerclages en bois/corde tressée
        const hoopMaterial = new THREE.MeshStandardMaterial({
            color: 0x221105,
            roughness: 0.9,
            metalness: 0.0,
        });

        function createHoop(yPos, radiusAtY) {
            const hoopGeo = new THREE.TorusGeometry(
                radiusAtY,
                1.2,
                8,
                radialSegments,
            );
            const hoop = new THREE.Mesh(hoopGeo, hoopMaterial);
            hoop.rotation.x = Math.PI / 2;
            hoop.position.y = yPos;
            return hoop;
        }

        // Ajout de plusieurs cerclages groupés en haut et en bas
        barrelGroup.add(createHoop(20, 18.5));
        barrelGroup.add(createHoop(17, 19.3));
        barrelGroup.add(createHoop(14, 20.0));

        barrelGroup.add(createHoop(-14, 20.0));
        barrelGroup.add(createHoop(-17, 19.3));
        barrelGroup.add(createHoop(-20, 18.5));

        return barrelGroup;
    }

    // --- CHARGEMENT DES TEXTURES DU TONNEAU ---
    const woodTexture = textureLoader.load("textures/texture_barel.png");
    // La Normal Map (Violette) pour le relief des veines du bois
    const woodNormal = textureLoader.load(
        "textures/texture_barel_specular(2).png",
    );
    // La Roughness Map (Grise) pour varier la brillance entre le bois et le métal
    const woodRoughness = textureLoader.load(
        "textures/texture_barel_specular.png",
    );

    woodTexture.encoding = THREE.sRGBEncoding;

    // On applique les réglages à toutes les textures du tonneau
    [woodTexture, woodNormal, woodRoughness].forEach((tex) => {
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 1); // On garde ta répétition pour l'effet planches
    });

    // Création du tonneau via notre fonction
    const proceduralBarrel = createProceduralBarrel(woodTexture);

    // Positionnement
    proceduralBarrel.position.set(0, 130, 20);

    proceduralBarrel.rotation.y = -Math.PI / 5;

    window.scene.add(proceduralBarrel);

    const objLoader = new OBJLoader();

    //bol

    const bolTexture = textureLoader.load("textures/texture_bol.jpg");
    bolTexture.encoding = THREE.sRGBEncoding;
    bolTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    bolTexture.wrapS = THREE.RepeatWrapping;
    bolTexture.wrapT = THREE.RepeatWrapping;
    bolTexture.repeat.set(1, 1);

    objLoader.load("object3D/bowl.obj", function(object) {
        object.traverse(function(child) {
            if (child.isMesh) {
                child.material = new THREE.MeshStandardMaterial({
                    map: bolTexture,
                    roughness: 0.8,
                    side: THREE.DoubleSide,
                });
            }
        });

        object.position.set(55, 102, 60);
        object.rotation.y = -Math.PI / 2;
        object.scale.set(0.2, 0.2, 0.2);

        window.scene.add(object);
    });

    //Pain

    const breadTexture = textureLoader.load("textures/texturepain.png");
    breadTexture.encoding = THREE.sRGBEncoding;
    breadTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    breadTexture.wrapS = THREE.RepeatWrapping;
    breadTexture.wrapT = THREE.RepeatWrapping;
    breadTexture.repeat.set(1, 1);

    objLoader.load("object3D/pain.obj", function(object) {
        object.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                child.material = new THREE.MeshStandardMaterial({
                    map: breadTexture,
                    roughness: 1.0,
                    flatShading: false,
                });
            }
        });

        object.position.set(40, 120, -10);
        object.rotation.y = -Math.PI / 5;
        object.scale.set(12, 20, 18);

        window.scene.add(object);
    });

    //pichet d'eau

    const pichetTexture = textureLoader.load("textures/texture_pichet.jpg");

    // Seule la couleur principale prend l'encodage sRGB
    pichetTexture.encoding = THREE.sRGBEncoding;
    pichetTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    pichetTexture.wrapS = THREE.RepeatWrapping;
    pichetTexture.wrapT = THREE.RepeatWrapping;
    pichetTexture.repeat.set(1, 1);

    objLoader.load("object3D/pichet.obj", function(object) {
        object.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                child.material = new THREE.MeshPhongMaterial({
                    map: pichetTexture,

                    envMap: window.scene.environment,
                    combine: THREE.MultiplyOperation, // Mélange la texture et les reflets
                    reflectivity: 0.5,

                    shininess: 100, // Brillance porcelaine
                    specular: new THREE.Color(0x444444),

                    flatShading: false,
                });
            }
        });

        object.position.set(-25, 105, -50);
        object.rotation.x = -Math.PI / 2;
        object.rotation.z = -Math.PI / 1.2;
        object.scale.set(2, 2, 2);

        window.scene.add(object);
    });

    //Poisson
    const fishTexture = textureLoader.load("textures/fish_texture.png");
    fishTexture.encoding = THREE.sRGBEncoding;
    fishTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    fishTexture.wrapS = THREE.RepeatWrapping;
    fishTexture.wrapT = THREE.RepeatWrapping;
    fishTexture.repeat.set(1, 1);

    objLoader.load("object3D/fish.obj", function(object) {
        object.traverse(function(child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;

                child.material = new THREE.MeshStandardMaterial({
                    map: fishTexture,
                    roughness: 1.0,
                    flatShading: false,
                });
            }
        });

        object.position.set(40, 185, 15); //x,y,z
        object.rotation.x = -Math.PI / 2;
        object.rotation.y = Math.PI / -1.5;
        object.rotation.z = Math.PI / 5;
        object.scale.set(30, 15, 15); //largeur,hauteur ,longeur

        window.scene.add(object);
    });

    //Courges

    const courgTexture = textureLoader.load("textures/courge.png");
    courgTexture.repeat.set(1, 1);
    var figMaterial = new THREE.MeshStandardMaterial({
        map: courgTexture,
        roughness: 0.3,
        metalness: 0.9,
    });

    var figGeometry = new THREE.SphereGeometry(5, 32, 32);
    const courgData = [
        { x: -25, y: 110, z: -80, s: [1.1, 1.5, 1.2], r: [-1.8, -0.5, 1.8] }, // devant
        { x: -36, y: 111, z: -75, s: [0.9, 1.3, 0.9], r: [-0.5, 0, -0.3] }, // au millieu 
        { x: -40, y: 111, z: -80, s: [1.1, 1.5, 1.2], r: [-0.3, 0, 0] }, // à droite
    ];

    courgData.forEach((data) => {
        let fig = new THREE.Mesh(figGeometry, figMaterial);
        fig.castShadow = true;
        fig.receiveShadow = true;

        // Application des transformations
        fig.position.set(data.x, data.y, data.z);
        fig.scale.set(data.s[0], data.s[1], data.s[2]);
        fig.rotation.set(data.r[0], data.r[1], data.r[2]);

        window.scene.add(fig);

        // Ajout d'une petite tige
        const points = [];
        points.push(new THREE.Vector2(0.5, 6)); // Sommet fin
        points.push(new THREE.Vector2(0.5, 5)); // entre
        points.push(new THREE.Vector2(1.4, 4)); // Milieu
        points.push(new THREE.Vector2(2.2, 2));
        points.push(new THREE.Vector2(2.5, 0)); // Base large qui s'enfonce

        const stemGeo = new THREE.LatheGeometry(points, 16);
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x726a28 });
        const stem = new THREE.Mesh(stemGeo, stemMat);
        //enfoncement dans le fruit 
        stem.position.set(0, 3, 0);
        fig.add(stem);
    });

    //Prunes

    var pruneTexture = textureLoader.load("textures/texture_prune.png");
    pruneTexture.encoding = THREE.sRGBEncoding;
    pruneTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    pruneTexture.wrapS = THREE.RepeatWrapping;
    pruneTexture.wrapT = THREE.RepeatWrapping;

    var pruneMaterial = new THREE.MeshStandardMaterial({
        map: pruneTexture,
        roughness: 0.15,
        metalness: 0.1,
    });

    var pruneGeometry = new THREE.SphereGeometry(5, 32, 32);

    const plumData = [
        { x: 65, y: 112.5, z: -45, sx: 1.6, sy: 1.5, sz: 1.4 },
        { x: 55, y: 110.5, z: -35, sx: 1.2, sy: 1.2, sz: 1.2 },
        { x: 55, y: 110.5, z: -55, sx: 1.4, sy: 1.2, sz: 1.4 },
        { x: 55, y: 110.5, z: -80, sx: 1.4, sy: 1.2, sz: 1.4 },
        { x: 40, y: 110.5, z: -45, sx: 1.2, sy: 1, sz: 1 },
        { x: 25, y: 110.5, z: -70, sx: 1.4, sy: 1.2, sz: 1.4 },
        { x: 5, y: 110.5, z: -70, sx: 1.4, sy: 1.2, sz: 1.4 },
        { x: 40, y: 110.5, z: -55, sx: 1.4, sy: 0.6, sz: 1 },
        { x: -50, y: 112.5, z: -35, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 32, y: 112.5, z: -25, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 18, y: 112.5, z: -20, sx: 1.5, sy: 1.5, sz: 1.5 },
        { x: 5, y: 112.5, z: -30, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 25, y: 112.5, z: -40, sx: 1.5, sy: 1.5, sz: 1.5 },
        { x: 12, y: 112.5, z: -45, sx: 1.5, sy: 1.5, sz: 1.5 },
        { x: -5, y: 112.5, z: -40, sx: 1.5, sy: 1.5, sz: 1.5 },
        { x: 28, y: 112.5, z: -60, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 15, y: 112.5, z: -65, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 0, y: 112.5, z: -55, sx: 1.4, sy: 1.4, sz: 1.4 },
        { x: 22, y: 120, z: -55, sx: 1.5, sy: 1.5, sz: 1.5 },
    ];

    plumData.forEach((data) => {
        let prune = new THREE.Mesh(pruneGeometry, pruneMaterial);
        prune.castShadow = true;
        prune.receiveShadow = true;

        prune.position.set(data.x, data.y, data.z);
        prune.scale.set(data.sx, data.sy, data.sz);

        // Tourner un peu la texture aléatoirement (éviter effet clone)
        prune.rotation.x = -Math.PI / 2 + (Math.random() * 0.4 - 0.2);
        prune.rotation.y = Math.random() * Math.PI;
        prune.rotation.z = Math.random() * Math.PI;

        window.scene.add(prune);
    });

    //particule animation
    const particlesCount = 100;
    const pGeometry = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particlesCount * 3);

    for (let i = 0; i < particlesCount; i++) {
        // Répartir surtout autour du pichet et du pain
        pPositions[i * 3] = (Math.random() - 0.5) * 300; // X
        pPositions[i * 3 + 1] = Math.random() * 200 + 100; // Y 
        pPositions[i * 3 + 2] = (Math.random() - 0.5) * 300; // Z
    }

    pGeometry.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));

    // Petit point flou pour chaque particule
    const pMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 2,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    window.dust = new THREE.Points(pGeometry, pMaterial);
    window.scene.add(window.dust);

    // LE RAYON DE LUMIÈRE
    const beamGeom = new THREE.CylinderGeometry(5, 80, 400, 32);
    const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeom, beamMat);
    beam.position.set(170, 250, 100);
    beam.rotation.z = -Math.PI / 4;
    window.scene.add(beam);

    var bougieTexture = textureLoader.load("textures/bougie.png");

    var bougieMaterial = new THREE.SpriteMaterial({
        map: bougieTexture,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
    });

    var bougieSprite = new THREE.Sprite(bougieMaterial);

    bougieSprite.position.set(100, 130, 20);

    bougieSprite.scale.set(30, 60, 1.0);

    window.scene.add(bougieSprite);
}

// Miroir

const mirrorGeometry = new THREE.PlaneGeometry(150, 200);
const mirror = new Reflector(mirrorGeometry, {
    clipBias: 0.003, //marge de sécurité pour le calcul des reflets
    textureWidth: window.innerWidth * window.devicePixelRatio,
    textureHeight: window.innerHeight * window.devicePixelRatio,
});

// Positionnement
mirror.position.set(-248, 200, 0);
mirror.rotation.y = Math.PI / 2; // Orienté vers le centre de la scène
window.scene.add(mirror);

function init() {
    var canvasWidth = 846;
    var canvasHeight = 494;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0x050505, 1.0);

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; //flou des ombres

    camera = new THREE.PerspectiveCamera(35, canvasWidth / canvasHeight, 1, 4000);
    camera.position.set(15, 160, -200);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(15, 120, 10);
}

function drawHelpers() {
    Coordinates.drawGround({ size: 10000 });
    Coordinates.drawGrid({ size: 10000, scale: 0.01 });

    if (ground) {
        Coordinates.drawGround({ size: 10000 });
    }
    if (gridX) {
        Coordinates.drawGrid({ size: 10000, scale: 0.01 });
    }
    if (gridY) {
        Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "y" });
    }
    if (gridZ) {
        Coordinates.drawGrid({ size: 10000, scale: 0.01, orientation: "z" });
    }
    if (axes) {
        Coordinates.drawAllAxes({ axisLength: 200, axisRadius: 1, axisTess: 50 });
    }
}

function addToDOM() {
    var container = document.getElementById("webGL");
    var canvas = container.getElementsByTagName("canvas");
    if (canvas.length > 0) {
        container.removeChild(canvas[0]);
    }
    container.appendChild(renderer.domElement);
}

function animate() {
    function render() {
        var delta = clock.getDelta();
        var elapsed = clock.getElapsedTime();

        // Animation de la poussière
        if (window.dust) {
            // On fait descendre et osciller les grains
            window.dust.position.y = Math.sin(elapsed * 0.5) * 5;
            window.dust.rotation.y += delta * 0.05; // Rotation lente du nuage
        }

        cameraControls.update(delta);
        renderer.render(scene, camera);
    }
    window.requestAnimationFrame(animate);
    render();
}

function render() {
    var delta = clock.getDelta();
    cameraControls.update(delta);

    // Mise à jour du brouillard
    window.scene.fog.near = effectController.fogNear;
    window.scene.fog.far = effectController.fogFar;
    window.scene.fog.color.setHex(effectController.fogColor);
    renderer.setClearColor(effectController.fogColor, 1.0);

    // Mise à jour de la lumière principale
    light.intensity = effectController.lightIntensity;
    light.position.x = effectController.lightPosX;

    // Animation de la poussière
    if (window.dust) {
        window.dust.rotation.y += delta * 0.05;
    }

    if (
        effectController.newGridX !== gridX ||
        effectController.newGridY !== gridY ||
        effectController.newGridZ !== gridZ ||
        effectController.newGround !== ground ||
        effectController.newAxes !== axes
    ) {
        gridX = effectController.newGridX;
        gridY = effectController.newGridY;
        gridZ = effectController.newGridZ;
        ground = effectController.newGround;
        axes = effectController.newAxes;

        fillScene();
        drawHelpers();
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

        fogEnabled: true,
        fogNear: 150,
        fogFar: 400,
        fogColor: 0x050505,

        lightIntensity: 3.0,
        lightPosX: 650,
        pichetLightIntensity: 0.8,
    };

    var gui = new dat.GUI();

    var f1 = gui.addFolder("Aides Visuelles");
    f1.add(effectController, "newGridX").name("Grille XZ");
    f1.add(effectController, "newGridY").name("Grille YZ");
    f1.add(effectController, "newGridZ").name("Grille XY");
    f1.add(effectController, "newGround").name("Sol");
    f1.add(effectController, "newAxes").name("Axes");

    var f2 = gui.addFolder("Brouillard");

    f2.add(effectController, "fogEnabled")
        .name("Activer Brouillard")
        .onChange(function(value) {
            if (value) {
                window.scene.fog = new THREE.Fog(
                    effectController.fogColor,
                    effectController.fogNear,
                    effectController.fogFar,
                );
            } else {
                window.scene.fog = null;
            }
        });
    f2.add(effectController, "fogNear", 0, 500)
        .name("Brouillard Proche")
        .onChange(function(value) {
            window.scene.fog.near = value;
        });
    f2.add(effectController, "fogFar", 200, 1000)
        .name("Brouillard Lointain")
        .onChange(function(value) {
            window.scene.fog.far = value;
        });
    f2.addColor(effectController, "fogColor")
        .name("Couleur Fond")
        .onChange(function(value) {
            window.scene.fog.color.setHex(value);
            renderer.setClearColor(value, 1.0);
        });

    var f3 = gui.addFolder("Lumières");
    f3.add(effectController, "lightIntensity", 0, 10)
        .name("Intensité Dir.")
        .onChange(function(value) {
            light.intensity = value;
        });
    f3.add(effectController, "lightPosX", -1000, 1000)
        .name("Position X")
        .onChange(function(value) {
            light.position.x = value;
        });
}

try {
    init();
    setupGui();
    fillScene();
    drawHelpers();
    addToDOM();
    animate();
} catch (e) {
    var errorReport =
        "Your program encountered an unrecoverable error, can not draw on canvas. Error was:<br/><br/>";
    $("#webGL").append(errorReport + e);
}
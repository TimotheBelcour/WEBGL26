import * as THREE from 'three';
import { OrbitControls } from 'https://unpkg.com/three@0.128.0/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/MTLLoader.js';
import { TGALoader } from 'https://unpkg.com/three@0.128.0/examples/jsm/loaders/TGALoader.js';

// ── Scène / Caméra / Rendu ─────────────────────────────────────────

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xcccccc, 0.002);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// ── Contrôles ───────────────────────────────────────────────────────

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false;
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2.4;
controls.minAzimuthAngle = -0.5;
controls.maxAzimuthAngle = 0.5;
controls.minDistance = 3;
controls.maxDistance = 8;

// On bloque l'angle polaire à la valeur courante pour empêcher le regard de monter/descendre
const target = new THREE.Vector3(0, 0, 0);
const direction = new THREE.Vector3().subVectors(camera.position, target).normalize();
const currentPolarAngle = Math.acos(direction.y);
controls.minPolarAngle = currentPolarAngle;
controls.maxPolarAngle = currentPolarAngle;

// ── Skybox ──────────────────────────────────────────────────────────

const textureLoader = new THREE.TextureLoader();
textureLoader.load('https://axel-l.me/img/italie-winalist.jpg', (tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = tex;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const envMap = pmremGenerator.fromEquirectangular(tex).texture;
    scene.environment = envMap;
});

// ── Sol miroir ──────────────────────────────────────────────────────

const mirrorGeo = new THREE.PlaneGeometry(200, 200);
const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.0,
    envMapIntensity: 1.0
});
const mirrorPlane = new THREE.Mesh(mirrorGeo, mirrorMat);
mirrorPlane.rotation.x = -Math.PI / 2;
mirrorPlane.position.y = -120;
mirrorPlane.receiveShadow = true;
scene.add(mirrorPlane);

// ── Lumières ────────────────────────────────────────────────────────

const ambientLight = new THREE.AmbientLight(0x404060);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 200;
dirLight.shadow.camera.left = -40;
dirLight.shadow.camera.right = 40;
dirLight.shadow.camera.top = 40;
dirLight.shadow.camera.bottom = -40;
scene.add(dirLight);

// ── Infos écran ─────────────────────────────────────────────────────

document.getElementById('info').textContent = 'Kettab-Coe | Schweitzer | Lalaut';

// ── Sprite overlay ──────────────────────────────────────────────────
// Un sprite attaché à la caméra pour faire office d'overlay (vignette, logo...)

let sprite;
const spriteLoader = new THREE.TextureLoader();
spriteLoader.load('https://axel-l.me/img/sprite.png', (tex) => {
    const material = new THREE.SpriteMaterial({ map: tex });
    sprite = new THREE.Sprite(material);
    camera.add(sprite);
    scene.add(camera);

    function positionSprite() {
        if (!sprite) return;
        const dist = -1;
        const vFov = (camera.fov * Math.PI) / 180;
        const viewH = 2 * Math.tan(vFov / 2) * Math.abs(dist);
        const viewW = viewH * camera.aspect;
        sprite.scale.set(viewW, viewH / 2, 1);
        sprite.position.set(0, viewH / 2 - (viewH / 2) / 2, dist);
    }
    positionSprite();
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        positionSprite();
    });
});

// ── Générateur d'UV cylindriques ────────────────────────────────────
// Certains modèles arrivent sans UV (ou avec des UV cassés).
// Cette fonction reconstruit des coordonnées de texture en projetant
// la géométrie sur un cylindre autour de l'axe le plus long.

function generateCylindricalUVs(geometry) {
    const pos = geometry.attributes.position;
    if (!pos) return;
    const positions = pos.array;
    const count = positions.length / 3;

    // On cherche l'étendue sur chaque axe
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i], y = positions[i + 1], z = positions[i + 2];
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;
    const rangeZ = maxZ - minZ;

    let axis;
    if (rangeY >= rangeX && rangeY >= rangeZ) axis = 'y';
    else if (rangeZ >= rangeX && rangeZ >= rangeY) axis = 'z';
    else axis = 'x';

    const uvs = new Float32Array(count * 2);
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i], y = positions[i + 1], z = positions[i + 2];

        let ax, ay, az;
        if (axis === 'y')      { ax = x; ay = y; az = z; }
        else if (axis === 'z') { ax = x; ay = z; az = y; }
        else                   { ax = y; ay = x; az = z; }

        const angle = Math.atan2(az, ax);
        const u = (angle + Math.PI) / (2 * Math.PI);

        let vMin, vMax;
        if (axis === 'y')      { vMin = minY; vMax = maxY; }
        else if (axis === 'z') { vMin = minZ; vMax = maxZ; }
        else                   { vMin = minX; vMax = maxX; }
        const v = (vMax - vMin) > 0 ? (ay - vMin) / (vMax - vMin) : 0.5;

        const idx = (i / 3) * 2;
        uvs[idx]     = u;
        uvs[idx + 1] = v;
    }

    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

// ── Textures par défaut (normal map / specular) ─────────────────────
// Petites textures 1×1 pour éviter les warnings de matérial sans map.

function createPixelTexture(r, g, b) {
    const data = new Uint8Array([r, g, b]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBFormat);
    tex.needsUpdate = true;
    return tex;
}
const normalMapTex = createPixelTexture(128, 128, 255);
const specularMapTex = createPixelTexture(255, 255, 255);

// ── Verre ───────────────────────────────────────────────────────────
// Bouteille simple : un cylindre transparent avec un liquide à l'intérieur.

function createGlass(height) {
    const cupMaterial = new THREE.MeshPhongMaterial({
        color: 0x000000,
        specular: 0xffffff,
        shininess: 100,
        opacity: 0.3,
        transparent: true,
        specularMap: specularMapTex
    });
    const waterMaterial = new THREE.MeshLambertMaterial({ color: 0x1F8BAF });

    const glassGeometry = new THREE.CylinderGeometry(60, 50, height, 32);
    const glassMesh = new THREE.Mesh(glassGeometry, cupMaterial);
    glassMesh.castShadow = true;
    glassMesh.receiveShadow = true;
    const glassObject = new THREE.Object3D();
    glassObject.add(glassMesh);

    const glassWater = new THREE.Mesh(new THREE.CylinderGeometry(60, 50, height, 32), waterMaterial);
    glassWater.scale.set(0.8, 0.8, 0.8);
    glassWater.position.set(0, 0, 0);
    glassWater.castShadow = true;
    glassWater.receiveShadow = true;
    glassObject.add(glassWater);
    return glassObject;
}

// ── Chargement des objets ───────────────────────────────────────────

function fillScene() {
    const objLoader = new OBJLoader();
    const texLoader = new THREE.TextureLoader();

    // ---------- Bouteille ----------

    const mtlLoader = new MTLLoader();
    mtlLoader.load('https://axel-l.me/img/Wine_Bottle_White.mtl', (mtl) => {
        mtl.preload();
        objLoader.setMaterials(mtl);

        const corkTex = texLoader.load('https://axel-l.me/img/Cork_Texture_by_faycop.jpg');
        const labelTex = texLoader.load('https://axel-l.me/img/label_wine_white.png');

        [corkTex, labelTex].forEach(t => {
            t.encoding = THREE.sRGBEncoding;
            t.wrapS = THREE.ClampToEdgeWrapping;
            t.wrapT = THREE.ClampToEdgeWrapping;
        });

        objLoader.load('https://axel-l.me/img/Wine_Bottle_White.obj', (obj) => {
            let meshCount = 0;
            obj.traverse((child) => {
                if (child.isMesh) {
                    meshCount++;
                    const geo = child.geometry;
                    const matName = child.material.name || '';

                    const hasUV = !!geo.attributes.uv;
                    console.log(`[Bouteille] Mesh #${meshCount} "${matName}": ${geo.attributes.position.count}v, ${hasUV ? geo.attributes.uv.count + ' UVs' : 'PAS D\'UV'}`);

                    geo.computeVertexNormals();
                    child.material.side = THREE.DoubleSide;

                    if (matName === 'Cork') {
                        child.material.map = corkTex;
                    } else if (matName === 'Label') {
                        child.material.map = labelTex;
                    } else if (matName === 'Glass') {
                        child.material.transparent = true;
                        child.material.opacity = 0.25;
                    }

                    child.material.needsUpdate = true;
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            console.log(`[Bouteille] Total meshes: ${meshCount}`);
            obj.position.set(20, -85, -100);
            obj.scale.set(150, 150, 150);
            scene.add(obj);
            window.bottle = obj;
        });
    });

    // ---------- Table ----------

    const tableTex = texLoader.load('https://axel-l.me/img/table.jpg');
    objLoader.setMaterials(null);
    objLoader.load('https://axel-l.me/img/table.obj', (obj) => {
        obj.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshStandardMaterial({
                    map: tableTex,
                    roughness: 0.5,
                    metalness: 0.1,
                    normalMap: normalMapTex
                });
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        obj.position.set(0, -100, -100);
        obj.scale.set(150, 30, 40);
        scene.add(obj);
    });

    // ---------- Tonneau ----------
    // Les textures TGA sont chargées en parallèle, l'objet n'est ajouté
    // que quand les 3 maps (diffuse, normale, roughness) sont prêtes.

    const tgaLoader = new TGALoader();
    const tgaBase = 'https://axel-l.me/img/';
    let tgaLoaded = 0;
    const barrelMaps = {};

    function onTGALoaded() {
        tgaLoaded++;
        if (tgaLoaded < 3) return;

        objLoader.setMaterials(null);
        objLoader.load('https://axel-l.me/img/Wine_Barrel.obj', (obj) => {
            obj.traverse((child) => {
                if (child.isMesh) {
                    const geo = child.geometry;
                    geo.computeVertexNormals();

                    child.material = new THREE.MeshStandardMaterial({
                        map: barrelMaps.color,
                        normalMap: barrelMaps.normal,
                        roughnessMap: barrelMaps.roughness,
                        roughness: 0.8,
                        metalness: 0.0,
                        side: THREE.DoubleSide
                    });
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            obj.position.set(-20, -82, -80);
            obj.scale.set(6, 6, 6);
            obj.rotation.x = 0;
            obj.rotation.y = 0.7;
            obj.rotation.z = 0;
            scene.add(obj);
        });
    }

    tgaLoader.load(tgaBase + 'T_Barril_Base_color.tga', (tex) => {
        tex.encoding = THREE.sRGBEncoding;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        barrelMaps.color = tex;
        onTGALoaded();
    });
    tgaLoader.load(tgaBase + 'T_Barril_Normal_OpenGL.tga', (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        barrelMaps.normal = tex;
        onTGALoaded();
    });
    tgaLoader.load(tgaBase + 'T_Barril_Roughness.tga', (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        barrelMaps.roughness = tex;
        onTGALoaded();
    });

    // ---------- Verre dans la scène ----------

    const glass = createGlass(150);
    glass.scale.set(0.1, 0.1, 0.1);
    glass.position.set(-5, -60, -70);
    glass.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });
    scene.add(glass);
    window.glass = glass;
}

fillScene();

// ── GUI ─────────────────────────────────────────────────────────────

const gui = new dat.GUI();
const guiControls = {
    intensiteLumiere: 1.0,
    rotationSpeed: 0.01,
    activerOmbres: true,
    densiteBrouillard: 0.002,
    opaciteVerre: 0.3
};
gui.add(guiControls, 'intensiteLumiere', 0, 2).onChange(val => dirLight.intensity = val);
gui.add(guiControls, 'rotationSpeed', 0, 0.05).step(0.001);
gui.add(guiControls, 'activerOmbres').onChange(val => {
    renderer.shadowMap.enabled = val;
});
gui.add(guiControls, 'densiteBrouillard', 0, 0.01).onChange(val => {
    scene.fog.density = val;
});
gui.add(guiControls, 'opaciteVerre', 0, 1).onChange(val => {
    if (window.glass) {
        window.glass.children[0].material.opacity = val;
    }
});

// ── Boucle de rendu ─────────────────────────────────────────────────

function animate() {
    requestAnimationFrame(animate);

    if (window.bottle) {
        window.bottle.rotation.y += guiControls.rotationSpeed;
    }

    controls.update();
    renderer.render(scene, camera);
}
animate();

// ── Redimensionnement ───────────────────────────────────────────────

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

"use strict";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GUI } from "three/addons/libs/lil-gui.module.min.js";

import { addWall } from "./wall.js";
import { addTable } from "./table.js";
import { addTableProps } from "./props.js";
import { addCandleLight } from "./candle.js";
import { loadHelmet } from "./greathelm.js";
import { loadWineGlass } from "./wine_glass.js";
import { addSword } from "./sword.js";
import { makeSkyboxCubeTexture, makeWoodSet, makeFloorSet } from "./proceduralTextures.js";

let camera, renderer;
let cameraControls;
const scene = new THREE.Scene();
const clock = new THREE.Clock();
const updaters = [];
let candle, fog, ambientLight, directionalLight, stillLifeSpot, rimLight, skyLight, mirrorGroup;
let dustPoints, dustGeom;
let smokePoints, smokeGeom, smokeState;
let dustToggleController; // contrôleur lil-gui à synchroniser avec le bouton HUD
let smokeToggleController;
let vignetteScene, vignetteCamera, vignetteMesh, vignetteUniforms;
let sceneTarget, oilScene, oilCamera, oilMesh, oilUniforms;
let oilToggleController;

const params = {
    candleIntensity: 46,
    fogDensity: 0.030,
    fogColor: "#1a1008",
    ambient: 0.20,
    spotIntensity: 3.2,
    rimIntensity: 0.85,
    skyIntensity: 0.0,
    skyColor: "#7a4c20",
    exposure: 1.35,
    vignetteStrength: 0.60,
    vignetteSoftness: 0.85,
    rotateScene: false,
    showMirror: true,
    showDust: true,
    dustIntensity: 1.0,
    showSmoke: true,
    smokeIntensity: 1.0,
    oilPaint: true,
    oilIntensity: 0.85,
    oilRadius: 4,
    bgColor: "#0a0604"
};

function fillScene() {
    // Skybox procédurale chaude-sombre : sert d'environnement pour les
    // reflets métalliques du casque (tonalités cuivre/brun en lieu et
    // place d'un ciel bleu qui casserait le clair-obscur). Pas de
    // background visible — le fond est la couleur sombre qui se confond
    // avec le brouillard (la peinture de référence noie tout sauf la
    // zone éclairée par la bougie).
    const procSky = makeSkyboxCubeTexture(256);
    scene.environment = procSky;
    scene.environmentIntensity = 0.55;
    scene.background = new THREE.Color(params.bgColor);

    fog = new THREE.FogExp2(new THREE.Color(params.fogColor).getHex(), params.fogDensity);
    scene.fog = fog;

    // Ambiante teintée chaud (cuivre/ambré) pour que les zones d'ombre
    // restent dans la palette du tableau (jamais bleues/grises).
    ambientLight = new THREE.AmbientLight(0xffb060, params.ambient);
    scene.add(ambientLight);

    // Directionnelle très très faible, juste pour que les normales du
    // mur ne tombent pas à plat ; couleur chaude (pas de bleu).
    directionalLight = new THREE.DirectionalLight(0xffb070, 0.06);
    directionalLight.position.set(-6, 14, 8);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.set(2048, 2048);
    directionalLight.shadow.camera.left = -15;
    directionalLight.shadow.camera.right = 15;
    directionalLight.shadow.camera.top = 15;
    directionalLight.shadow.camera.bottom = -5;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 40;
    directionalLight.shadow.bias = -0.0006;
    directionalLight.shadow.normalBias = 0.02;
    // Ombre principale : nette (radius bas) → ombres portées intenses
    // sur le mur et la table comme dans le tableau de référence.
    directionalLight.shadow.radius = 1.5;
    scene.add(directionalLight);

    // Spot principal qui éclaire la nature morte du dessus, façon
    // clair-obscur — chaud et serré, exactement comme la projection
    // de la flamme sur le casque dans le tableau. Position décalée à
    // gauche (côté de la bougie) avec angle plus serré : seul le casque
    // et le parchemin sont franchement éclairés, le reste tombe en
    // pénombre.
    stillLifeSpot = new THREE.SpotLight(0xff9540, params.spotIntensity, 24, Math.PI / 11, 0.50, 1.9);
    stillLifeSpot.position.set(-2.2, 11.0, 3.5);
    stillLifeSpot.target.position.set(0.6, 5.5, -1.6);
    stillLifeSpot.castShadow = true;
    stillLifeSpot.shadow.mapSize.set(2048, 2048);
    stillLifeSpot.shadow.bias = -0.0006;
    // Spot principal : ombre légèrement adoucie en bordure pour que la
    // transition pénombre/ombre du clair-obscur soit naturelle.
    stillLifeSpot.shadow.radius = 4;
    stillLifeSpot.shadow.blurSamples = 16;
    scene.add(stillLifeSpot, stillLifeSpot.target);

    // Rim light orange faible, derrière le casque, pour faire ressortir
    // la silhouette du heaume sur le fond sombre — c'est le "halo"
    // dorsal qui détache l'objet dans une peinture en clair-obscur.
    rimLight = new THREE.SpotLight(0xff5418, params.rimIntensity, 14, Math.PI / 7, 0.7, 1.3);
    rimLight.position.set(2.5, 8.5, -5.0);
    rimLight.target.position.set(0.5, 5.6, -1.6);
    scene.add(rimLight, rimLight.target);

    // Lumière secondaire (anciennement "ciel" bleu) — par défaut
    // éteinte pour rester dans la palette chaude du tableau. Conservée
    // pour permettre à l'utilisateur de la rallumer via le GUI s'il
    // veut casser le mur droit avec une lumière froide façon vitrail.
    skyLight = new THREE.SpotLight(
        new THREE.Color(params.skyColor),
        params.skyIntensity,
        28,
        Math.PI / 5,
        0.55,
        1.3
    );
    skyLight.position.set(13, 10, 3);
    skyLight.target.position.set(2, 5.8, -3);
    skyLight.castShadow = true;
    skyLight.shadow.mapSize.set(1024, 1024);
    skyLight.shadow.bias = -0.0006;
    skyLight.shadow.radius = 6;
    skyLight.shadow.blurSamples = 16;
    scene.add(skyLight, skyLight.target);

    addWall(scene);
    addTable(scene);
    addTableProps(scene);

    candle = addCandleLight(scene);
    if (candle && candle.update) updaters.push(candle.update);
    if (candle && candle.setBaseIntensity) candle.setBaseIntensity(params.candleIntensity);

    loadHelmet(scene, scene.environment);
    loadWineGlass(scene);
    addSword(scene, scene.environment);

    addFloor(scene);
    addMirror(scene);
    addDustParticles(scene);

    // Position réelle de la flamme : la bougie est mise à l'échelle puis
    // posée sur la table, donc on lit la position calculée par candle.js
    // plutôt que de coder en dur (qui dérivait de ~1.5 unité).
    // Origine décalée vers le haut : la fumée doit naître à la pointe
    // visible du sprite flame (+0.65), pas dans le coeur lumineux —
    // sinon les volutes apparaissent au milieu de la flamme et l'effet
    // est cassé.
    const flamePos = candle.pointLight.position;
    addCandleSmoke(scene, flamePos.x, flamePos.y + 0.65, flamePos.z);
}

function addFloor(scene) {
    const floorSet = makeFloorSet(512);
    [floorSet.colorTex, floorSet.normalTex, floorSet.roughTex].forEach(t => t.repeat.set(6, 4));
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 30),
        new THREE.MeshStandardMaterial({
            map: floorSet.colorTex,
            normalMap: floorSet.normalTex,
            normalScale: new THREE.Vector2(0.9, 0.9),
            roughnessMap: floorSet.roughTex,
            roughness: 1.0,
            metalness: 0.0,
            // Sol presque noir : il est sous la table, plongé en pénombre,
            // et ne doit jamais voler la vedette à la nature morte. Le
            // brouillard l'efface complètement passé 6-7 unités.
            color: 0x2a2018,
            envMapIntensity: 0.10
        })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    scene.add(floor);
}

// Sprite circulaire doux pour les particules (gradient radial).
// On le passe en map → chaque point devient un disque flou plutôt
// qu'un carré pixelisé, et l'alpha s'éteint en bordure.
function makeDustSpriteTexture(size = 64) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0.0, "rgba(255, 240, 210, 1.0)");
    grd.addColorStop(0.4, "rgba(255, 220, 170, 0.55)");
    grd.addColorStop(1.0, "rgba(255, 200, 130, 0.0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
}

// Sprite de fumée : pas un disque uniforme. On empile plusieurs blobs
// gaussiens décalés (cumulus chaotique) et on rajoute du bruit fin pour
// casser la symétrie circulaire — sans ça, chaque particule lit comme
// un point lumineux, jamais comme une volute.
function makeSmokeSpriteTexture(size = 128) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    // Empilement de 6 blobs gaussiens autour du centre. Chaque blob
    // utilise lighter pour s'additionner dans le canal alpha sans
    // produire de discontinuités.
    ctx.globalCompositeOperation = "lighter";
    const cx = size / 2, cy = size / 2;
    for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.6;
        const off = (size * 0.10) + Math.random() * (size * 0.18);
        const x = cx + Math.cos(ang) * off;
        const y = cy + Math.sin(ang) * off;
        const r = size * (0.22 + Math.random() * 0.18);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0.0, "rgba(220, 215, 210, 0.55)");
        g.addColorStop(0.5, "rgba(180, 175, 170, 0.18)");
        g.addColorStop(1.0, "rgba(120, 115, 110, 0.0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // Blob central fort pour garantir que l'opacité ne soit jamais nulle
    // au coeur, sinon les particules naissantes (petite taille) sont
    // invisibles.
    ctx.globalCompositeOperation = "lighter";
    const center = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.45);
    center.addColorStop(0.0, "rgba(230, 225, 220, 0.45)");
    center.addColorStop(0.6, "rgba(150, 145, 140, 0.10)");
    center.addColorStop(1.0, "rgba(100, 95, 90, 0.0)");
    ctx.fillStyle = center;
    ctx.fillRect(0, 0, size, size);

    // Grain : on multiplie chaque pixel par un bruit (0.6..1.0) pour
    // hacher légèrement le sprite. Sans ça les volutes paraissent
    // toutes identiques en sortie de WebGL.
    ctx.globalCompositeOperation = "source-over";
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
        const n = 0.65 + Math.random() * 0.35;
        data[i + 3] = Math.min(255, data[i + 3] * n);
    }
    ctx.putImageData(img, 0, 0);

    // Masque circulaire doux : on tue ce qui dépasse pour que le carré
    // du sprite ne soit jamais visible, même sur fond uni.
    ctx.globalCompositeOperation = "destination-in";
    const mask = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
    mask.addColorStop(0.0, "rgba(255,255,255,1)");
    mask.addColorStop(0.7, "rgba(255,255,255,0.85)");
    mask.addColorStop(1.0, "rgba(255,255,255,0)");
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
}

// Poussières ambiantes : flottent dans toute la pièce avec une dérive
// Brownienne. Plus de population « thermique » ici — la fumée de la
// bougie vit dans son propre système (addCandleSmoke) parce qu'elle
// suit une logique radicalement différente : naissance/mort cyclique,
// blending normal (assombrissant) au lieu d'additif (lumineux), et
// expansion non-linéaire avec l'âge.
//
// Tailles et opacités variées par particule via attributs custom →
// ShaderMaterial minimal (PointsMaterial ne supporte pas size/opacity
// par vertex).
// Toggle partagé : maintient en sync le bouton HUD overlay, le checkbox
// du GUI et l'état des params.
function setDustVisible(visible) {
    params.showDust = visible;
    if (dustPoints) dustPoints.visible = visible;
    const btn = document.getElementById("dust-toggle");
    if (btn) {
        btn.classList.toggle("dust-toggle-off", !visible);
        btn.setAttribute("aria-pressed", String(visible));
        btn.textContent = visible ? "Poussières : ON" : "Poussières : OFF";
    }
    if (dustToggleController) dustToggleController.updateDisplay();
}

function setSmokeVisible(visible) {
    params.showSmoke = visible;
    if (smokePoints) smokePoints.visible = visible;
    if (smokeToggleController) smokeToggleController.updateDisplay();
}

function addDustParticles(scene) {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const opacities = new Float32Array(count);
    const seeds = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        positions[i * 3]     = (Math.random() - 0.5) * 13;
        positions[i * 3 + 1] = 4 + Math.random() * 6;
        positions[i * 3 + 2] = -5 + Math.random() * 8;
        sizes[i] = 0.22 + Math.random() * 0.75;
        opacities[i] = 0.18 + Math.random() * 0.42;
        seeds[i] = Math.random() * 100;
        velocities[i * 3]     = (Math.random() - 0.5) * 0.04;
        velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.03;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }

    dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dustGeom.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    dustGeom.setAttribute("aOpacity", new THREE.BufferAttribute(opacities, 1));

    const spriteTex = makeDustSpriteTexture(64);
    const dustMat = new THREE.ShaderMaterial({
        uniforms: {
            uMap:   { value: spriteTex },
            uColor: { value: new THREE.Color(0xffd6a0) },
            uPixelRatio: { value: window.devicePixelRatio || 1 },
            uIntensity: { value: 1.0 }
        },
        vertexShader: `
            attribute float aSize;
            attribute float aOpacity;
            uniform float uPixelRatio;
            varying float vOpacity;
            void main() {
                vOpacity = aOpacity;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = aSize * 90.0 * uPixelRatio / -mv.z;
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform sampler2D uMap;
            uniform vec3 uColor;
            uniform float uIntensity;
            varying float vOpacity;
            void main() {
                vec4 t = texture2D(uMap, gl_PointCoord);
                gl_FragColor = vec4(uColor, t.a * vOpacity * uIntensity);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    dustPoints = new THREE.Points(dustGeom, dustMat);
    dustPoints.renderOrder = 2;
    dustPoints.frustumCulled = false;
    dustPoints.userData.material = dustMat;
    scene.add(dustPoints);

    updaters.push(function (elapsed) {
        const arr = dustGeom.attributes.position.array;
        for (let i = 0; i < count; i++) {
            const s = seeds[i];
            const ix = i * 3, iy = i * 3 + 1, iz = i * 3 + 2;
            // Ambiante : dérive Brownienne avec tournoiements horizontaux
            arr[ix] += velocities[ix] * 0.08 + Math.sin(elapsed * 0.35 + s) * 0.0035;
            arr[iy] += 0.0035 + Math.cos(elapsed * 0.42 + s) * 0.0018;
            arr[iz] += velocities[iz] * 0.08 + Math.cos(elapsed * 0.30 + s * 1.3) * 0.0035;
            if (arr[iy] > 12) arr[iy] = 4;
            if (arr[iy] < 3) arr[iy] = 12;
            if (arr[ix] > 7)  arr[ix] = -7;
            if (arr[ix] < -7) arr[ix] = 7;
            if (arr[iz] > 3)  arr[iz] = -5;
            if (arr[iz] < -5) arr[iz] = 3;
        }
        dustGeom.attributes.position.needsUpdate = true;
    });
}

// Système de fumée de la bougie. Diffère de la poussière sur trois axes :
//   1. Cycle de vie : chaque particule naît à la flamme, vieillit, meurt,
//      respawn. Pas de sea of points statique flottant — un flux.
//   2. Couleur : grise (≠ chaude lumineuse). Blending pré-multiplié
//      (alpha-over) au lieu d'additif → le gris moyen lit comme une
//      volute, pas comme une étincelle.
//   3. Forme dans le temps : la taille croît avec l'âge (expansion par
//      refroidissement et dilution), et l'alpha suit un fade-in court +
//      fade-out long. Côté CPU on ne déplace QUE position ; tout le reste
//      (taille animée, alpha, teinte chaude→cendre) vit dans le shader.
function addCandleSmoke(scene, originX, originY, originZ) {
    const count = 110;
    const positions = new Float32Array(count * 3);
    const lifes = new Float32Array(count);     // 0 = naissance, 1 = mort
    const seeds = new Float32Array(count);
    const sizes = new Float32Array(count);     // facteur de taille de base
    const lifetimes = new Float32Array(count); // durée de vie en secondes
    const lateralAmps = new Float32Array(count);

    function spawn(i, startLife = 0) {
        // Cluster serré au sommet de la flamme — quelques mm de jitter,
        // sinon les particules naissent en pluie alignée et le départ
        // se voit comme une rampe. Ici on veut une seule source ponctuelle.
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.04;
        positions[i * 3]     = originX + Math.cos(ang) * r;
        positions[i * 3 + 1] = originY + Math.random() * 0.05;
        positions[i * 3 + 2] = originZ + Math.sin(ang) * r;
        lifes[i] = startLife;
        seeds[i] = Math.random() * 1000;
        sizes[i] = 0.55 + Math.random() * 0.55;
        lifetimes[i] = 4.0 + Math.random() * 2.5;
        lateralAmps[i] = 0.35 + Math.random() * 0.55;
    }

    // Initialisation décalée : chaque particule démarre à un âge aléatoire
    // pour que le flux soit déjà « rempli » à la frame 0 (sans ça on voit
    // la fumée se construire pendant 5 secondes au démarrage).
    for (let i = 0; i < count; i++) {
        spawn(i, Math.random());
        // Étalement initial le long de la colonne de fumée
        const initialAge = lifes[i];
        positions[i * 3 + 1] += initialAge * 4.0;
        positions[i * 3]     += (Math.random() - 0.5) * initialAge * 0.6;
        positions[i * 3 + 2] += (Math.random() - 0.5) * initialAge * 0.6;
    }

    smokeGeom = new THREE.BufferGeometry();
    smokeGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    smokeGeom.setAttribute("aLife", new THREE.BufferAttribute(lifes, 1));
    smokeGeom.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    smokeGeom.setAttribute("aBaseSize", new THREE.BufferAttribute(sizes, 1));

    const smokeTex = makeSmokeSpriteTexture(128);
    const smokeMat = new THREE.ShaderMaterial({
        uniforms: {
            uMap:        { value: smokeTex },
            uColorWarm:  { value: new THREE.Color(0x6a4a30) }, // base éclairée par flamme
            uColorCool:  { value: new THREE.Color(0x4a4640) }, // cendre froide en altitude
            uPixelRatio: { value: window.devicePixelRatio || 1 },
            uIntensity:  { value: 1.0 },
            uTime:       { value: 0.0 }
        },
        vertexShader: `
            attribute float aLife;
            attribute float aSeed;
            attribute float aBaseSize;
            uniform float uPixelRatio;
            uniform float uTime;
            varying float vLife;
            varying float vSeed;
            void main() {
                vLife = aLife;
                vSeed = aSeed;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                // Taille : démarre petite (jet concentré), explose en
                // milieu de vie, reste large ensuite. Ease-out cubic.
                float growth = 1.0 - pow(1.0 - aLife, 3.0);
                float sizeMul = mix(0.35, 2.6, growth);
                gl_PointSize = aBaseSize * sizeMul * 110.0 * uPixelRatio / -mv.z;
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform sampler2D uMap;
            uniform vec3 uColorWarm;
            uniform vec3 uColorCool;
            uniform float uIntensity;
            uniform float uTime;
            varying float vLife;
            varying float vSeed;

            // Hash pseudo-aléatoire stable par particule, pour casser
            // l'identité des sprites entre eux (rotation, jitter alpha).
            float hash(float n) { return fract(sin(n) * 43758.5453); }

            void main() {
                // Rotation du sprite autour de son centre, vitesse
                // lente individualisée par le seed → les volutes ne
                // tournent pas toutes ensemble.
                float rotSpeed = 0.15 + hash(vSeed) * 0.35;
                float a = uTime * rotSpeed * (hash(vSeed + 7.0) > 0.5 ? 1.0 : -1.0);
                float c = cos(a), s = sin(a);
                vec2 uv = gl_PointCoord - 0.5;
                uv = mat2(c, -s, s, c) * uv + 0.5;

                vec4 t = texture2D(uMap, uv);

                // Profil d'opacité : fade-in court (0→0.10), plateau,
                // fade-out long (0.55→1). Asymétrique car la fumée
                // d'une bougie dure visuellement bien plus longtemps
                // qu'elle ne met à apparaître.
                float fadeIn  = smoothstep(0.0, 0.10, vLife);
                float fadeOut = 1.0 - smoothstep(0.55, 1.0, vLife);
                float alpha = fadeIn * fadeOut;

                // Couleur : chaude (réfléchit la flamme) à la base,
                // glisse vers cendre froide en montant. La transition
                // est rapide (smoothstep court) — au-dessus de 30%
                // de vie, plus aucune lueur orange.
                vec3 col = mix(uColorWarm, uColorCool, smoothstep(0.0, 0.30, vLife));

                // Pre-multiplied alpha pour que le NormalBlending
                // n'éclaircisse pas trop le fond aux bords.
                float finalA = t.a * alpha * uIntensity * 0.85;
                gl_FragColor = vec4(col * finalA, finalA);
            }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.CustomBlending,
        // CustomBlending = ONE * src + (1-srcAlpha) * dst → premultiplied
        // alpha. Sur fond noir, du gris moyen avec finalA ~0.3 lit
        // exactement comme une volute de fumée traversée par la lumière.
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor
    });

    smokePoints = new THREE.Points(smokeGeom, smokeMat);
    smokePoints.renderOrder = 3; // après poussières, avant vignette
    smokePoints.frustumCulled = false;
    smokePoints.userData.material = smokeMat;
    scene.add(smokePoints);

    smokeState = { count, lifetimes, seeds, lateralAmps, originX, originY, originZ };

    let lastElapsed = 0;
    updaters.push(function (elapsed) {
        const dt = Math.min(0.05, elapsed - lastElapsed); // cap dt pour éviter les sauts au focus
        lastElapsed = elapsed;
        smokeMat.uniforms.uTime.value = elapsed;

        const pos = smokeGeom.attributes.position.array;
        const life = smokeGeom.attributes.aLife.array;
        for (let i = 0; i < count; i++) {
            const ix = i * 3, iy = i * 3 + 1, iz = i * 3 + 2;
            life[i] += dt / lifetimes[i];
            if (life[i] >= 1.0) {
                spawn(i, 0);
                continue;
            }
            const s = seeds[i];
            const lat = lateralAmps[i];
            const age = life[i];
            // Vélocité verticale : démarre à 0.55 m/s (jet thermique
            // au-dessus de la mèche encore chaude), ralentit en
            // altitude (la fumée perd sa flottabilité en se refroidissant).
            const vy = 0.55 * (1.0 - age * 0.4);
            // Drift latéral curl-like : somme de sinus à fréquences
            // dissociées. L'amplitude croît avec l'âge → cône qui s'évase.
            const lateralGrowth = age * age * lat;
            const vx = (Math.sin(elapsed * 1.7 + s)
                      + Math.sin(elapsed * 0.6 + s * 1.3) * 0.6) * 0.18 * lateralGrowth
                     + Math.sin(elapsed * 3.3 + s * 2.1) * 0.04;
            const vz = (Math.cos(elapsed * 1.4 + s * 0.7)
                      + Math.cos(elapsed * 0.5 + s * 1.7) * 0.6) * 0.18 * lateralGrowth
                     + Math.cos(elapsed * 3.1 + s * 2.5) * 0.04;
            pos[ix] += vx * dt;
            pos[iy] += vy * dt;
            pos[iz] += vz * dt;
        }
        smokeGeom.attributes.position.needsUpdate = true;
        smokeGeom.attributes.aLife.needsUpdate = true;
    });
}

function addMirror(scene) {
    mirrorGroup = new THREE.Group();

    const mirrorGeom = new THREE.CircleGeometry(1.2, 64);
    const mirror = new Reflector(mirrorGeom, {
        color: 0x6a7078,
        textureWidth: 1024,
        textureHeight: 1024
    });
    mirror.position.set(0, 0, 0.02);
    mirrorGroup.add(mirror);

    const woodSet = makeWoodSet(256);
    const ringGeom = new THREE.TorusGeometry(1.25, 0.15, 24, 64);
    // aoMap lit uv1 sur Three récent
    const ringUv = ringGeom.attributes.uv;
    ringGeom.setAttribute("uv1", new THREE.BufferAttribute(ringUv.array, 2));
    const ring = new THREE.Mesh(
        ringGeom,
        new THREE.MeshStandardMaterial({
            map: woodSet.colorTex,
            normalMap: woodSet.normalTex,
            normalScale: new THREE.Vector2(1.2, 1.2),
            roughnessMap: woodSet.roughTex,
            aoMap: woodSet.aoTex,
            aoMapIntensity: 0.6,
            metalness: 0.2,
            envMap: scene.environment,
            envMapIntensity: 0.4,
            color: 0xb88a52
        })
    );
    ring.castShadow = true;
    mirrorGroup.add(ring);

    // Patine du miroir : taches d'oxydation et taches de poussière
    // procédurales en map (alpha + couleur) → vrai aspect de tain piqué
    // plutôt qu'un disque uniformément assombri.
    const patineCanvas = document.createElement("canvas");
    patineCanvas.width = patineCanvas.height = 256;
    const pCtx = patineCanvas.getContext("2d");
    // Alpha de base très faible (miroir presque propre)
    pCtx.fillStyle = "rgba(64, 52, 42, 0.05)";
    pCtx.fillRect(0, 0, 256, 256);
    // Taches d'oxydation (centre + bords) — tain piqué
    for (let i = 0; i < 35; i++) {
        const x = Math.random() * 256, y = Math.random() * 256;
        const r = 4 + Math.random() * 18;
        const grd = pCtx.createRadialGradient(x, y, 0, x, y, r);
        const oxidation = Math.random() > 0.6;
        if (oxidation) {
            grd.addColorStop(0, "rgba(40, 30, 22, 0.6)");
            grd.addColorStop(1, "rgba(40, 30, 22, 0)");
        } else {
            grd.addColorStop(0, "rgba(180, 160, 120, 0.35)");
            grd.addColorStop(1, "rgba(180, 160, 120, 0)");
        }
        pCtx.fillStyle = grd;
        pCtx.beginPath(); pCtx.arc(x, y, r, 0, Math.PI * 2); pCtx.fill();
    }
    // Anneau d'oxydation près du cadre (humidité par la lisière)
    const ringGrad = pCtx.createRadialGradient(128, 128, 80, 128, 128, 128);
    ringGrad.addColorStop(0, "rgba(40, 30, 22, 0)");
    ringGrad.addColorStop(0.85, "rgba(40, 30, 22, 0.25)");
    ringGrad.addColorStop(1, "rgba(40, 30, 22, 0.45)");
    pCtx.fillStyle = ringGrad;
    pCtx.fillRect(0, 0, 256, 256);

    const patineTex = new THREE.CanvasTexture(patineCanvas);
    patineTex.colorSpace = THREE.SRGBColorSpace;
    const dust = new THREE.Mesh(
        new THREE.CircleGeometry(1.18, 64),
        new THREE.MeshBasicMaterial({
            map: patineTex,
            transparent: true,
            depthWrite: false,
            opacity: 0.85
        })
    );
    dust.position.set(0, 0, 0.025);
    mirrorGroup.add(dust);

    mirrorGroup.position.set(7.0, 9.0, -5.85);
    scene.add(mirrorGroup);
}

// Vignette : passe additionnelle dessinée par-dessus la scène. Un fullscreen
// quad avec un shader minimal qui assombrit les bords de l'image. Conserve
// la précision (pas de texture canvas) et supporte tous les ratios d'écran.
function setupVignette() {
    vignetteScene = new THREE.Scene();
    vignetteCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    vignetteUniforms = {
        uStrength: { value: params.vignetteStrength },
        uSoftness: { value: params.vignetteSoftness },
        uColor:    { value: new THREE.Color(0x000000) }
    };

    const mat = new THREE.ShaderMaterial({
        uniforms: vignetteUniforms,
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position.xy, 0.0, 1.0);
            }
        `,
        fragmentShader: `
            varying vec2 vUv;
            uniform float uStrength;
            uniform float uSoftness;
            uniform vec3 uColor;
            void main() {
                vec2 d = vUv - 0.5;
                d.x *= 1.6; // ellipse un peu plus large que haute
                float r = length(d);
                float v = smoothstep(uSoftness * 0.5, uSoftness, r) * uStrength;
                gl_FragColor = vec4(uColor, v);
            }
        `,
        transparent: true,
        depthTest: false,
        depthWrite: false
    });

    vignetteMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    vignetteScene.add(vignetteMesh);
}

// Effet peinture à l'huile : filtre de Kuwahara en post-process.
// Pour chaque pixel on calcule la moyenne et la variance des 4
// quadrants alentour ; on garde la moyenne du quadrant de plus
// faible variance. Résultat : zones lissées séparées par des arêtes
// nettes — exactement les « coups de pinceau » d'une peinture à l'huile.
function setupOilPaint() {
    const w = renderer.domElement.width;
    const h = renderer.domElement.height;

    // Target en espace linéaire : le tone mapping est appliqué par
    // Three.js au moment du rendu des matériaux ; on garde la sortie
    // en linéaire pour pouvoir traiter dans cet espace, et on applique
    // l'encoding sRGB nous-mêmes à la fin du fragment shader (sans ça,
    // l'image apparaît délavée/trop sombre car le canvas attend du
    // sRGB et Three.js ne re-encode pas la sortie d'un ShaderMaterial
    // custom).
    sceneTarget = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        colorSpace: THREE.LinearSRGBColorSpace
    });

    oilScene = new THREE.Scene();
    oilCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    oilUniforms = {
        uMap: { value: sceneTarget.texture },
        uResolution: { value: new THREE.Vector2(w, h) },
        uIntensity: { value: params.oilIntensity },
        uSaturation: { value: 1.18 }
    };

    const oilMat = new THREE.ShaderMaterial({
        uniforms: oilUniforms,
        vertexShader: `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = vec4(position.xy, 0.0, 1.0);
            }
        `,
        fragmentShader: `
            precision highp float;
            varying vec2 vUv;
            uniform sampler2D uMap;
            uniform vec2 uResolution;
            uniform float uIntensity;
            uniform float uSaturation;

            // Rayon des quadrants. 4 → fenêtre 5×5 par quadrant
            // (100 samples / pixel total). Compromis qualité/perf
            // pour une scène 846×494.
            #define KRADIUS 4

            void main() {
                vec2 px = 1.0 / uResolution;

                vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
                vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);

                // Q0 : NW (i,j ∈ [-KRADIUS, 0])
                for (int j = -KRADIUS; j <= 0; j++) {
                    for (int i = -KRADIUS; i <= 0; i++) {
                        vec3 c = texture2D(uMap, vUv + vec2(float(i), float(j)) * px).rgb;
                        m0 += c; s0 += c * c;
                    }
                }
                // Q1 : NE
                for (int j = -KRADIUS; j <= 0; j++) {
                    for (int i = 0; i <= KRADIUS; i++) {
                        vec3 c = texture2D(uMap, vUv + vec2(float(i), float(j)) * px).rgb;
                        m1 += c; s1 += c * c;
                    }
                }
                // Q2 : SW
                for (int j = 0; j <= KRADIUS; j++) {
                    for (int i = -KRADIUS; i <= 0; i++) {
                        vec3 c = texture2D(uMap, vUv + vec2(float(i), float(j)) * px).rgb;
                        m2 += c; s2 += c * c;
                    }
                }
                // Q3 : SE
                for (int j = 0; j <= KRADIUS; j++) {
                    for (int i = 0; i <= KRADIUS; i++) {
                        vec3 c = texture2D(uMap, vUv + vec2(float(i), float(j)) * px).rgb;
                        m3 += c; s3 += c * c;
                    }
                }

                float n = float((KRADIUS + 1) * (KRADIUS + 1));
                m0 /= n; m1 /= n; m2 /= n; m3 /= n;
                vec3 v0 = abs(s0 / n - m0 * m0);
                vec3 v1 = abs(s1 / n - m1 * m1);
                vec3 v2 = abs(s2 / n - m2 * m2);
                vec3 v3 = abs(s3 / n - m3 * m3);

                // Quadrant gagnant (variance minimale, déroulé sans array)
                float k0 = v0.r + v0.g + v0.b;
                float k1 = v1.r + v1.g + v1.b;
                float k2 = v2.r + v2.g + v2.b;
                float k3 = v3.r + v3.g + v3.b;

                vec3 winner = m0;
                float minK = k0;
                if (k1 < minK) { minK = k1; winner = m1; }
                if (k2 < minK) { minK = k2; winner = m2; }
                if (k3 < minK) { minK = k3; winner = m3; }

                // Boost saturation pour évoquer la palette grasse de l'huile
                float lum = dot(winner, vec3(0.299, 0.587, 0.114));
                vec3 saturated = mix(vec3(lum), winner, uSaturation);

                // Mix avec l'image originale selon uIntensity (0 = brut, 1 = full huile)
                vec3 orig = texture2D(uMap, vUv).rgb;
                vec3 outc = mix(orig, saturated, uIntensity);

                // Encoding linéaire → sRGB (le target est linéaire, le canvas
                // attend du sRGB, Three.js ne le fait pas automatiquement
                // pour un ShaderMaterial custom).
                outc = pow(clamp(outc, 0.0, 1.0), vec3(1.0 / 2.2));

                gl_FragColor = vec4(outc, 1.0);
            }
        `,
        depthTest: false,
        depthWrite: false
    });

    oilMat.toneMapped = false;
    oilMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), oilMat);
    oilScene.add(oilMesh);
}

// Toggle partagé pour l'effet huile (bouton HUD ↔ checkbox GUI).
function setOilEnabled(enabled) {
    params.oilPaint = enabled;
    const btn = document.getElementById("oil-toggle");
    if (btn) {
        btn.classList.toggle("oil-toggle-off", !enabled);
        btn.setAttribute("aria-pressed", String(enabled));
        btn.textContent = enabled ? "Peinture huile : ON" : "Peinture huile : OFF";
    }
    if (oilToggleController) oilToggleController.updateDisplay();
}

function init() {
    const canvasWidth = 846;
    const canvasHeight = 494;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(canvasWidth, canvasHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = params.exposure;

    // Champ légèrement plus serré (35°) et caméra plus proche +
    // remontée → cadrage portrait-friendly où le casque occupe le
    // tiers central de l'image, comme dans la peinture de référence.
    camera = new THREE.PerspectiveCamera(35, canvasWidth / canvasHeight, 0.1, 2000);
    camera.position.set(-0.4, 6.9, 4.6);

    cameraControls = new OrbitControls(camera, renderer.domElement);
    cameraControls.target.set(0.5, 5.8, -1.6);
    cameraControls.minDistance = 3;
    cameraControls.maxDistance = 18;
    cameraControls.enableDamping = true;
    cameraControls.dampingFactor = 0.06;

    window.addEventListener("resize", onWindowResize);
}

function onWindowResize() {
    const container = document.getElementById("webGL");
    if (!container) return;
    const width = container.clientWidth || 846;
    const height = Math.max(360, Math.round(width * 0.58));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);

    if (sceneTarget) {
        const w = renderer.domElement.width;
        const h = renderer.domElement.height;
        sceneTarget.setSize(w, h);
        if (oilUniforms) oilUniforms.uResolution.value.set(w, h);
    }
}

function addToDOM() {
    const container = document.getElementById("webGL");
    if (!container) {
        throw new Error("Le conteneur #webGL est introuvable dans index.html");
    }
    const existingCanvas = container.querySelector("canvas");
    if (existingCanvas) container.removeChild(existingCanvas);
    container.appendChild(renderer.domElement);
    onWindowResize();

    // Boutons HUD overlay : toggles directs accessibles sans ouvrir
    // le panneau lil-gui.
    const dustBtn = document.getElementById("dust-toggle");
    if (dustBtn) {
        dustBtn.addEventListener("click", () => setDustVisible(!params.showDust));
        setDustVisible(params.showDust);
    }
    const oilBtn = document.getElementById("oil-toggle");
    if (oilBtn) {
        oilBtn.addEventListener("click", () => setOilEnabled(!params.oilPaint));
        setOilEnabled(params.oilPaint);
    }
}

function setupGUI() {
    const gui = new GUI({ title: "Réglages", width: 280 });
    const guiContainer = document.getElementById("gui-container");
    if (guiContainer) guiContainer.appendChild(gui.domElement);

    const fLights = gui.addFolder("Éclairage");
    fLights.add(params, "candleIntensity", 0, 50, 0.5)
        .name("Bougie")
        .onChange(v => { if (candle && candle.setBaseIntensity) candle.setBaseIntensity(v); });
    fLights.add(params, "ambient", 0, 0.6, 0.005)
        .name("Ambiante")
        .onChange(v => ambientLight.intensity = v);
    fLights.add(params, "spotIntensity", 0, 5, 0.05)
        .name("Spot principal")
        .onChange(v => stillLifeSpot.intensity = v);
    fLights.add(params, "rimIntensity", 0, 4, 0.05)
        .name("Rim arrière")
        .onChange(v => rimLight.intensity = v);
    fLights.add(params, "skyIntensity", 0, 5, 0.05)
        .name("Lumière ciel (D)")
        .onChange(v => skyLight.intensity = v);
    fLights.addColor(params, "skyColor")
        .name("Couleur ciel")
        .onChange(v => skyLight.color.set(v));

    const fAtmo = gui.addFolder("Atmosphère");
    fAtmo.add(params, "fogDensity", 0, 0.15, 0.001)
        .name("Brouillard")
        .onChange(v => fog.density = v);
    fAtmo.addColor(params, "fogColor")
        .name("Couleur brouillard")
        .onChange(v => fog.color.set(v));
    fAtmo.addColor(params, "bgColor")
        .name("Fond (override)")
        .onChange(v => { scene.background = new THREE.Color(v); });
    dustToggleController = fAtmo.add(params, "showDust").name("Poussières")
        .onChange(v => { setDustVisible(v); });
    fAtmo.add(params, "dustIntensity", 0, 2.5, 0.05).name("Densité poussière")
        .onChange(v => {
            if (dustPoints && dustPoints.userData.material) {
                dustPoints.userData.material.uniforms.uIntensity.value = v;
            }
        });
    smokeToggleController = fAtmo.add(params, "showSmoke").name("Fumée bougie")
        .onChange(v => { setSmokeVisible(v); });
    fAtmo.add(params, "smokeIntensity", 0, 2.5, 0.05).name("Densité fumée")
        .onChange(v => {
            if (smokePoints && smokePoints.userData.material) {
                smokePoints.userData.material.uniforms.uIntensity.value = v;
            }
        });

    const fPost = gui.addFolder("Rendu");
    fPost.add(params, "exposure", 0.3, 1.6, 0.01)
        .name("Exposition")
        .onChange(v => renderer.toneMappingExposure = v);
    fPost.add(params, "vignetteStrength", 0, 1.5, 0.01)
        .name("Vignette force")
        .onChange(v => vignetteUniforms.uStrength.value = v);
    fPost.add(params, "vignetteSoftness", 0.1, 1.0, 0.01)
        .name("Vignette douceur")
        .onChange(v => vignetteUniforms.uSoftness.value = v);
    oilToggleController = fPost.add(params, "oilPaint")
        .name("Peinture à l'huile")
        .onChange(v => setOilEnabled(v));
    fPost.add(params, "oilIntensity", 0, 1, 0.01)
        .name("Intensité huile")
        .onChange(v => { if (oilUniforms) oilUniforms.uIntensity.value = v; });

    const fScene = gui.addFolder("Scène");
    fScene.add(params, "rotateScene").name("Rotation auto");
    fScene.add(params, "showMirror").name("Miroir visible")
        .onChange(v => { mirrorGroup.visible = v; });

    fLights.close();
    fAtmo.close();
    fPost.open();
    fScene.close();
}

function render() {
    const delta = clock.getDelta();
    const elapsed = clock.elapsedTime;

    cameraControls.update(delta);

    for (const fn of updaters) fn(elapsed);

    if (params.rotateScene) {
        // Va-et-vient devant la scène : sin pur sur l'angle. Rayon
        // augmenté à 11 pour reculer la caméra et embrasser tout le U,
        // hauteur relevée pour mieux voir la table.
        const r = 11;
        const targetX = 0.2, targetY = 5.7, targetZ = -1.5;
        const amplitude = THREE.MathUtils.degToRad(55);
        const angle = Math.sin(elapsed * 0.25) * amplitude;
        camera.position.x = targetX + Math.sin(angle) * r;
        camera.position.z = targetZ + Math.cos(angle) * r;
        camera.position.y = 8.0;
        camera.lookAt(targetX, targetY, targetZ);
    }

    if (params.oilPaint && sceneTarget) {
        // Pass 1 : scène → render target
        renderer.setRenderTarget(sceneTarget);
        renderer.autoClear = true;
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        // Pass 2 : Kuwahara → écran
        renderer.autoClear = true;
        renderer.render(oilScene, oilCamera);
    } else {
        renderer.autoClear = true;
        renderer.render(scene, camera);
    }
    // Pass 3 : vignette par-dessus dans tous les cas
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(vignetteScene, vignetteCamera);
    renderer.autoClear = true;
}

function animate() {
    requestAnimationFrame(animate);
    render();
}

try {
    init();
    fillScene();
    setupVignette();
    setupOilPaint();
    addToDOM();
    setupGUI();
    animate();
} catch (e) {
    console.error(e);
}

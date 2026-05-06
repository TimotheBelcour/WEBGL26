"use strict";

import * as THREE from "three";
import { makeWoodSet } from "./proceduralTextures.js";

// Maps PBR pour le bronze : color + roughness + normal (martelage léger)
function makeBronzeSet(size = 128) {
    const cC = document.createElement("canvas"); cC.width = cC.height = size;
    const hC = document.createElement("canvas"); hC.width = hC.height = size;
    const rC = document.createElement("canvas"); rC.width = rC.height = size;
    const cCtx = cC.getContext("2d");
    const hCtx = hC.getContext("2d");
    const rCtx = rC.getContext("2d");

    // Base bronze patiné — vert-brun chaud
    cCtx.fillStyle = "#9a6f2e"; cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#888888"; hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#5a5a5a"; rCtx.fillRect(0, 0, size, size);

    // Patine verte aléatoire (oxydation)
    for (let i = 0; i < 35; i++) {
        const x = Math.random() * size, y = Math.random() * size;
        const r = 5 + Math.random() * 18;
        const grd = cCtx.createRadialGradient(x, y, 0, x, y, r);
        if (Math.random() > 0.55) {
            grd.addColorStop(0, "rgba(60,90,55,0.55)");
            grd.addColorStop(1, "rgba(60,90,55,0)");
        } else {
            grd.addColorStop(0, "rgba(40,25,8,0.55)");
            grd.addColorStop(1, "rgba(40,25,8,0)");
        }
        cCtx.fillStyle = grd;
        cCtx.beginPath(); cCtx.arc(x, y, r, 0, Math.PI * 2); cCtx.fill();

        // Patine = creux légèrement rugueux
        const grdR = rCtx.createRadialGradient(x, y, 0, x, y, r);
        grdR.addColorStop(0, "rgba(255,255,255,0.4)");
        grdR.addColorStop(1, "rgba(255,255,255,0)");
        rCtx.fillStyle = grdR;
        rCtx.beginPath(); rCtx.arc(x, y, r, 0, Math.PI * 2); rCtx.fill();
    }

    // Martelage : petits dômes irréguliers
    const cell = 14;
    for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
            const cx = x + cell / 2 + (Math.random() - 0.5) * 3;
            const cy = y + cell / 2 + (Math.random() - 0.5) * 3;
            const r = cell * 0.45 + Math.random() * 2;
            const grad = hCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
            grad.addColorStop(0, "#c0c0c0");
            grad.addColorStop(0.7, "#888888");
            grad.addColorStop(1, "#404040");
            hCtx.fillStyle = grad;
            hCtx.beginPath(); hCtx.arc(cx, cy, r, 0, Math.PI * 2); hCtx.fill();
        }
    }

    // Normal map dérivée du heightfield
    const nC = document.createElement("canvas"); nC.width = nC.height = size;
    const nCtx = nC.getContext("2d");
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 2.5;
    for (let yy = 0; yy < size; yy++) {
        for (let xx = 0; xx < size; xx++) {
            const xL = (xx - 1 + size) % size, xR = (xx + 1) % size;
            const yU = (yy - 1 + size) % size, yD = (yy + 1) % size;
            const hL = hImg[(yy * size + xL) * 4] / 255;
            const hR = hImg[(yy * size + xR) * 4] / 255;
            const hU = hImg[(yU * size + xx) * 4] / 255;
            const hD = hImg[(yD * size + xx) * 4] / 255;
            let nx = (hL - hR) * strength;
            let ny = (hU - hD) * strength;
            let nz = 1.0;
            const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
            nx *= inv; ny *= inv; nz *= inv;
            const idx = (yy * size + xx) * 4;
            nImg.data[idx]     = Math.floor(128 + nx * 127);
            nImg.data[idx + 1] = Math.floor(128 + ny * 127);
            nImg.data[idx + 2] = Math.floor(128 + nz * 127);
            nImg.data[idx + 3] = 255;
        }
    }
    nCtx.putImageData(nImg, 0, 0);

    const colorTex = new THREE.CanvasTexture(cC);
    const normalTex = new THREE.CanvasTexture(nC);
    const roughTex = new THREE.CanvasTexture(rC);
    [colorTex, normalTex, roughTex].forEach(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
    });
    colorTex.colorSpace = THREE.SRGBColorSpace;
    return { colorTex, normalTex, roughTex };
}

// Construit une épée courte (gladius) posée à plat sur la table.
//
// Convention de construction (avant rotation finale du group) :
//   - Pommeau à l'origine (0, 0, 0) du group local
//   - Manche, garde et lame s'étendent le long de l'axe -X local
//   - Lame en ExtrudeGeometry : forme en feuille dans le plan XY local
//
// Au moment de poser le tout : rotation X = -π/2 pour basculer la lame
// à plat (l'épaisseur Z locale devient la verticale Y de la scène).
//
// Référence : on ne voit que pommeau + manche + garde + base de lame
// dépasser à droite du casque ; la pointe va se loger sous le casque.
export function addSword(scene, envMap) {
    const group = new THREE.Group();

    const bronzeSet = makeBronzeSet(128);
    const bronzeMat = () => new THREE.MeshStandardMaterial({
        map: bronzeSet.colorTex,
        normalMap: bronzeSet.normalTex,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: bronzeSet.roughTex,
        roughness: 0.45,
        metalness: 0.85,
        color: 0xffffff,
        envMap: envMap || null,
        envMapIntensity: 1.1
    });

    // ===== LAME (ExtrudeGeometry) =====
    // Profil de feuille : large à la base, ventre vers le tiers
    // supérieur, effilée en pointe symétrique. Bevel actif → arête
    // centrale qui capte la lumière.
    const bladeLen = 1.65;
    const bladeW = 0.13;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -bladeW * 0.55);
    bladeShape.lineTo(bladeLen * 0.06, -bladeW);
    bladeShape.bezierCurveTo(
        bladeLen * 0.40, -bladeW * 0.95,
        bladeLen * 0.75, -bladeW * 0.65,
        bladeLen * 0.95, -bladeW * 0.18
    );
    bladeShape.lineTo(bladeLen, 0);
    bladeShape.lineTo(bladeLen * 0.95, bladeW * 0.18);
    bladeShape.bezierCurveTo(
        bladeLen * 0.75, bladeW * 0.65,
        bladeLen * 0.40, bladeW * 0.95,
        bladeLen * 0.06, bladeW
    );
    bladeShape.lineTo(0, bladeW * 0.55);
    bladeShape.closePath();

    const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.045,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.014,
        bevelSegments: 3,
        steps: 1,
        curveSegments: 14
    });
    bladeGeom.translate(0, 0, -0.045 / 2); // centre l'épaisseur autour de Z=0

    const blade = new THREE.Mesh(
        bladeGeom,
        new THREE.MeshStandardMaterial({
            color: 0xb8bcc4,
            metalness: 0.95,
            roughness: 0.22,
            envMap: envMap || null,
            envMapIntensity: 1.4
        })
    );
    blade.castShadow = true;
    blade.receiveShadow = true;
    // Lame s'étend depuis la base du manche, vers -X local (pointe à gauche)
    blade.rotation.z = Math.PI; // miroir : la pointe se déplace de +X à -X
    blade.position.x = -0.45;   // base de la lame, juste après la garde
    group.add(blade);

    // ===== GARDE / QUILLONS (croix bronze, perpendiculaire à la lame) =====
    // Posée à plat → s'étend selon l'axe Z local (qui devient Z scène
    // après rotation -π/2 sur X, càd la profondeur de la table).
    const guard = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.07, 0.55),
        bronzeMat()
    );
    guard.position.x = -0.40;
    guard.castShadow = true;
    group.add(guard);

    // Petits embouts arrondis aux extrémités des quillons
    for (const sign of [-1, 1]) {
        const tip = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 16, 12),
            bronzeMat()
        );
        tip.position.set(-0.40, 0, sign * 0.275);
        tip.castShadow = true;
        group.add(tip);
    }

    // ===== MANCHE BOIS =====
    // Cylindre, axe X local. CylinderGeometry est en Y par défaut → on
    // tourne de π/2 sur Z pour aligner sur X.
    const woodSet = makeWoodSet(128);
    [woodSet.colorTex, woodSet.normalTex, woodSet.roughTex].forEach(t => t.repeat.set(1, 2));
    const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 0.32, 20),
        new THREE.MeshStandardMaterial({
            map: woodSet.colorTex,
            normalMap: woodSet.normalTex,
            normalScale: new THREE.Vector2(1.0, 1.0),
            roughnessMap: woodSet.roughTex,
            color: 0x6a3a18,
            roughness: 0.85
        })
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.x = -0.20;
    grip.castShadow = true;
    group.add(grip);

    // Tresse de cuir : trois petits anneaux bronze le long du manche
    for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.048, 0.008, 8, 20),
            bronzeMat()
        );
        // Torus est dans le plan XY par défaut → rotation Y de π/2
        // pour que son disque soit perpendiculaire à l'axe X
        ring.rotation.y = Math.PI / 2;
        ring.position.x = -0.10 - i * 0.10;
        // Pas d'ombre : le tore est trop fin, son ombre projetée
        // produit des artefacts en bandes sur le manche.
        ring.castShadow = false;
        group.add(ring);
    }

    // ===== POMMEAU (sphère bronze) =====
    // À l'origine du group → c'est ce point qu'on positionne dans la scène.
    const pommel = new THREE.Mesh(
        new THREE.SphereGeometry(0.10, 24, 18),
        bronzeMat()
    );
    pommel.castShadow = true;
    group.add(pommel);

    // Petite collerette bronze entre pommeau et manche
    const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.04, 20),
        bronzeMat()
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.x = -0.06;
    collar.castShadow = false;
    group.add(collar);

    // ===== ORIENTATION FINALE =====
    // Bascule à plat (le plan XY local devient XZ scène, l'épaisseur Z
    // devient Y vertical). Léger biais autour de Y pour donner du
    // dynamisme — la pointe pointe vers l'avant-gauche, sous le casque.
    group.rotation.set(-Math.PI / 2, 0.18, 0);
    // Position du pommeau dans la scène : à droite du casque, sur la
    // table. La lame s'étend ensuite vers la gauche (~1.6 unités) et
    // disparaît partiellement sous le casque.
    group.position.set(2.45, 5.07, -1.55);

    scene.add(group);
    return group;
}

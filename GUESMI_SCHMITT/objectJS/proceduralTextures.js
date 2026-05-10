"use strict";

import * as THREE from "three";

// Générateur de textures procédurales (CanvasTexture).
// Pour chaque matériau (pierre, bois) on génère ses TROIS cartes (couleur,
// normale, rugosité) en UNE SEULE PASSE, à partir de la même grille interne.
// Comme ça les joints du relief tombent exactement aux mêmes pixels que les
// joints de la couleur — pas d'offset visuel.

function createCanvas(size) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    return canvas;
}

function mulberry32(seed) {
    return function () {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// =====================================================================
// PIERRE — palette tan/ocre chaude. La couleur, le heightfield, la
// rugosité et l'AO sont calculés ensemble par bloc, puis la normal map
// est dérivée par gradient Sobel sur le heightfield pour obtenir un
// relief micro-bombé réaliste (et pas un simple biseau plat).
// =====================================================================
export function makeStoneSet(size = 512) {
    const colorC = createCanvas(size);
    const heightC = createCanvas(size);
    const roughC = createCanvas(size);
    const aoC = createCanvas(size);
    const cCtx = colorC.getContext("2d");
    const hCtx = heightC.getContext("2d");
    const rCtx = roughC.getContext("2d");
    const aoCtx = aoC.getContext("2d");
    const rand = mulberry32(42);

    cCtx.fillStyle = "#15100a"; cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#000000"; hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#f0f0f0"; rCtx.fillRect(0, 0, size, size);
    aoCtx.fillStyle = "#202020"; aoCtx.fillRect(0, 0, size, size);

    const blocks = [];
    let y = 0;
    let row = 0;
    while (y < size) {
        const baseH = size / (4 + (row % 2) * 0.5);
        const rowH = baseH * (0.85 + rand() * 0.4);
        const offset = (rand() - 0.3) * (size / 5);
        let x = -offset;
        while (x < size) {
            const w = (size / 4.2) + rand() * (size / 6);
            blocks.push({ x, y, w, h: rowH });
            x += w;
        }
        y += rowH;
        row++;
    }

    for (const b of blocks) {
        const family = rand();
        let baseR, baseG, baseB;
        if (family < 0.55) {
            baseR = 165 + rand() * 35; baseG = 140 + rand() * 30; baseB = 105 + rand() * 25;
        } else if (family < 0.85) {
            baseR = 135 + rand() * 30; baseG = 100 + rand() * 25; baseB = 70 + rand() * 20;
        } else {
            baseR = 125 + rand() * 25; baseG = 115 + rand() * 20; baseB = 100 + rand() * 18;
        }

        const grad = cCtx.createLinearGradient(b.x, b.y, b.x + b.w * 0.7, b.y + b.h);
        grad.addColorStop(0, `rgb(${baseR + 20}, ${baseG + 15}, ${baseB + 8})`);
        grad.addColorStop(0.5, `rgb(${baseR}, ${baseG}, ${baseB})`);
        grad.addColorStop(1, `rgb(${baseR - 35}, ${baseG - 28}, ${baseB - 22})`);
        cCtx.fillStyle = grad;
        cCtx.fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);

        // Heightfield : dôme radial doux par bloc → relief bombé naturel
        // (le centre dépasse, les bords plongent dans le joint).
        const hGrad = hCtx.createRadialGradient(
            b.x + b.w / 2, b.y + b.h / 2, 0,
            b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * 0.55
        );
        hGrad.addColorStop(0, `rgb(${200 + Math.floor(rand() * 30)},${200 + Math.floor(rand() * 30)},${200 + Math.floor(rand() * 30)})`);
        hGrad.addColorStop(0.75, "#969696");
        hGrad.addColorStop(1, "#1a1a1a");
        hCtx.fillStyle = hGrad;
        hCtx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);

        if (rand() < 0.5) {
            const tx = b.x + rand() * b.w;
            const ty = b.y + b.h * (0.55 + rand() * 0.4);
            const tr = b.h * (0.3 + rand() * 0.4);
            const tg = cCtx.createRadialGradient(tx, ty, 0, tx, ty, tr);
            tg.addColorStop(0, `rgba(40, 28, 18, 0.55)`);
            tg.addColorStop(1, `rgba(40, 28, 18, 0)`);
            cCtx.fillStyle = tg;
            cCtx.beginPath(); cCtx.arc(tx, ty, tr, 0, Math.PI * 2); cCtx.fill();
        }

        // Pittings : creux + sombres en couleur, creux dans le heightfield aussi
        for (let i = 0; i < 70; i++) {
            const px = b.x + 4 + rand() * (b.w - 8);
            const py = b.y + 4 + rand() * (b.h - 8);
            const rr = rand() * 3.5 + 0.6;
            const lighten = rand() > 0.55;
            cCtx.fillStyle = lighten
                ? `rgba(${baseR + 40}, ${baseG + 30}, ${baseB + 20}, 0.5)`
                : `rgba(${Math.max(0, baseR - 60)}, ${Math.max(0, baseG - 50)}, ${Math.max(0, baseB - 40)}, 0.55)`;
            cCtx.beginPath(); cCtx.arc(px, py, rr, 0, Math.PI * 2); cCtx.fill();

            if (!lighten) {
                hCtx.fillStyle = `rgba(0,0,0,${0.35 + rand() * 0.3})`;
                hCtx.beginPath(); hCtx.arc(px, py, rr, 0, Math.PI * 2); hCtx.fill();
            }
        }

        // Fissures : trace partagée color + height (creux net)
        if (rand() < 0.45) {
            const path = [];
            const sx = b.x + 8 + rand() * (b.w - 16);
            const sy = b.y + 8 + rand() * (b.h - 16);
            path.push([sx, sy]);
            let cx2 = sx, cy2 = sy;
            const nseg = 5 + Math.floor(rand() * 4);
            for (let s = 0; s < nseg; s++) {
                cx2 += (rand() - 0.5) * b.w * 0.3;
                cy2 += (rand() - 0.5) * b.h * 0.3;
                path.push([cx2, cy2]);
            }
            cCtx.strokeStyle = "rgba(20, 12, 6, 0.85)";
            cCtx.lineWidth = 0.8 + rand() * 0.6;
            cCtx.beginPath();
            path.forEach(([px, py], k) => k === 0 ? cCtx.moveTo(px, py) : cCtx.lineTo(px, py));
            cCtx.stroke();

            hCtx.strokeStyle = "rgba(0, 0, 0, 0.85)";
            hCtx.lineWidth = 1.4;
            hCtx.beginPath();
            path.forEach(([px, py], k) => k === 0 ? hCtx.moveTo(px, py) : hCtx.lineTo(px, py));
            hCtx.stroke();
        }

        // Roughness : intérieur du bloc moyennement rugueux
        rCtx.fillStyle = "#7a7a7a";
        rCtx.fillRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8);

        // AO : éclaircit l'intérieur, laisse le joint sombre
        const aoGrad = aoCtx.createRadialGradient(
            b.x + b.w / 2, b.y + b.h / 2, 0,
            b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) * 0.6
        );
        aoGrad.addColorStop(0, "#f0f0f0");
        aoGrad.addColorStop(0.7, "#b0b0b0");
        aoGrad.addColorStop(1, "#404040");
        aoCtx.fillStyle = aoGrad;
        aoCtx.fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
    }

    // Bruit de micro-relief sur tout le heightfield (granulation pierre)
    const grainImg = hCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < grainImg.data.length; i += 4) {
        const n = (rand() - 0.5) * 18;
        grainImg.data[i]     = Math.max(0, Math.min(255, grainImg.data[i]     + n));
        grainImg.data[i + 1] = Math.max(0, Math.min(255, grainImg.data[i + 1] + n));
        grainImg.data[i + 2] = Math.max(0, Math.min(255, grainImg.data[i + 2] + n));
    }
    hCtx.putImageData(grainImg, 0, 0);

    // Normal map : gradient Sobel sur le heightfield → micro-relief 2D
    const normalC = createCanvas(size);
    const nCtx = normalC.getContext("2d");
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 5.0;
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

    const colorTex = new THREE.CanvasTexture(colorC);
    const normalTex = new THREE.CanvasTexture(normalC);
    const roughTex = new THREE.CanvasTexture(roughC);
    const aoTex = new THREE.CanvasTexture(aoC);
    [colorTex, normalTex, roughTex, aoTex].forEach(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
    });
    colorTex.colorSpace = THREE.SRGBColorSpace;
    return { colorTex, normalTex, roughTex, aoTex };
}

// =====================================================================
// BOIS — heightfield 2D avec variation X (veines) + Y (déformation par
// fibre) ; normales dérivées par gradient Sobel comme la pierre. Couleur,
// rugosité et relief restent parfaitement alignés (même grille).
// =====================================================================
export function makeWoodSet(size = 512) {
    const colorC = createCanvas(size);
    const heightC = createCanvas(size);
    const roughC = createCanvas(size);
    const cCtx = colorC.getContext("2d");
    const hCtx = heightC.getContext("2d");
    const rCtx = roughC.getContext("2d");
    const rand = mulberry32(7);

    // Profondeur de veine par colonne — base de la couleur du bois
    const depth = new Float32Array(size);
    for (let x = 0; x < size; x++) {
        const v1 = Math.sin(x * 0.04) * 25;
        const v2 = Math.sin(x * 0.12 + 1.5) * 15;
        const v3 = (rand() - 0.5) * 35;
        depth[x] = v1 + v2 + v3;
    }

    // Couleur de base — bois chaud reddish-brown
    for (let x = 0; x < size; x++) {
        const v = depth[x];
        const r = Math.max(35, 115 + v * 1.1);
        const g = Math.max(22, 68 + v * 0.7);
        const b = Math.max(12, 36 + v * 0.4);
        cCtx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        cCtx.fillRect(x, 0, 1, size);
    }
    // Modulation horizontale (bandes claires/sombres dans le sens de la fibre)
    for (let y = 0; y < size; y += 1) {
        const a = (rand() - 0.5) * 0.12;
        if (a > 0) cCtx.fillStyle = `rgba(140, 80, 40, ${a})`;
        else cCtx.fillStyle = `rgba(20, 10, 4, ${-a})`;
        cCtx.fillRect(0, y, size, 1);
    }

    // Heightfield base — convertit la profondeur de veine en gris
    // (veines sombres = creux, intervalles clairs = saillies).
    for (let x = 0; x < size; x++) {
        const v = depth[x];
        const h = Math.max(40, Math.min(220, 130 + v * 1.6));
        hCtx.fillStyle = `rgb(${h},${h},${h})`;
        hCtx.fillRect(x, 0, 1, size);
    }

    // Roughness alignée sur la veine (sombre = rugueux)
    for (let x = 0; x < size; x++) {
        const v = depth[x];
        const rough = 180 - v * 1.8;
        const cl = Math.max(80, Math.min(230, rough));
        rCtx.fillStyle = `rgb(${cl}, ${cl}, ${cl})`;
        rCtx.fillRect(x, 0, 1, size);
    }

    // Veines noires marquées (color + height creux + rough fort)
    for (let i = 0; i < 16; i++) {
        const cx = rand() * size;
        const w = 1 + rand() * 3;
        const pts = [];
        for (let t = 0; t <= 1; t += 0.012) {
            const py = t * size;
            const px = cx + Math.sin(t * 12 + i) * 8 + Math.sin(t * 4 + i) * 4;
            pts.push([px, py]);
        }
        const drawPath = (ctx, style, lw) => {
            ctx.strokeStyle = style; ctx.lineWidth = lw;
            ctx.beginPath();
            pts.forEach(([px, py], k) => k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
            ctx.stroke();
        };
        drawPath(cCtx, `rgba(15, 8, 3, ${0.5 + rand() * 0.4})`, w);
        drawPath(hCtx, "rgba(20, 20, 20, 0.85)", w + 0.5);
        drawPath(rCtx, "rgba(255, 255, 255, 0.4)", w);
    }

    // Petites stries transversales aléatoires (cassent le côté rayé pur)
    for (let i = 0; i < 25; i++) {
        const cy = rand() * size;
        const cxStart = rand() * size;
        const len = 20 + rand() * 60;
        cCtx.strokeStyle = `rgba(30, 18, 8, ${0.15 + rand() * 0.2})`;
        cCtx.lineWidth = 0.6;
        cCtx.beginPath();
        cCtx.moveTo(cxStart, cy);
        cCtx.lineTo(cxStart + len, cy + (rand() - 0.5) * 4);
        cCtx.stroke();

        hCtx.strokeStyle = `rgba(60, 60, 60, 0.4)`;
        hCtx.lineWidth = 0.6;
        hCtx.beginPath();
        hCtx.moveTo(cxStart, cy);
        hCtx.lineTo(cxStart + len, cy + (rand() - 0.5) * 4);
        hCtx.stroke();
    }

    // Nœuds (color + height + rough)
    for (let i = 0; i < 3; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = 8 + rand() * 14;

        const cgrad = cCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
        cgrad.addColorStop(0, "rgba(25, 12, 5, 0.95)");
        cgrad.addColorStop(0.6, "rgba(50, 25, 12, 0.4)");
        cgrad.addColorStop(1, "rgba(50, 25, 12, 0)");
        cCtx.fillStyle = cgrad;
        cCtx.beginPath(); cCtx.arc(cx, cy, r, 0, Math.PI * 2); cCtx.fill();

        const hgrad = hCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
        hgrad.addColorStop(0, "rgba(0, 0, 0, 0.85)");
        hgrad.addColorStop(0.5, "rgba(60, 60, 60, 0.5)");
        hgrad.addColorStop(1, "rgba(128, 128, 128, 0)");
        hCtx.fillStyle = hgrad;
        hCtx.beginPath(); hCtx.arc(cx, cy, r, 0, Math.PI * 2); hCtx.fill();

        rCtx.fillStyle = `rgba(255, 255, 255, 0.6)`;
        rCtx.beginPath(); rCtx.arc(cx, cy, r, 0, Math.PI * 2); rCtx.fill();
    }

    // Granulation (bruit de micro-relief)
    const grainImg = hCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < grainImg.data.length; i += 4) {
        const n = (rand() - 0.5) * 14;
        grainImg.data[i]     = Math.max(0, Math.min(255, grainImg.data[i]     + n));
        grainImg.data[i + 1] = Math.max(0, Math.min(255, grainImg.data[i + 1] + n));
        grainImg.data[i + 2] = Math.max(0, Math.min(255, grainImg.data[i + 2] + n));
    }
    hCtx.putImageData(grainImg, 0, 0);

    // Normal map dérivée par Sobel sur le heightfield
    const normalC = createCanvas(size);
    const nCtx = normalC.getContext("2d");
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 4.5;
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

    // AO map dérivée du heightfield : creux (veines) → sombres,
    // bosses → claires. On floute légèrement et on remappe la
    // dynamique pour que l'effet soit subtil mais lisible.
    const aoC = createCanvas(size);
    const aoCtx = aoC.getContext("2d");
    const aoImg = aoCtx.createImageData(size, size);
    for (let i = 0; i < hImg.length; i += 4) {
        // h ∈ [0..255] : déjà l'inverse de l'occlusion. On compresse vers 0.55..1.0
        // pour ne pas trop assombrir.
        const h = hImg[i];
        const ao = Math.floor(140 + (h / 255) * 115);
        aoImg.data[i]     = ao;
        aoImg.data[i + 1] = ao;
        aoImg.data[i + 2] = ao;
        aoImg.data[i + 3] = 255;
    }
    aoCtx.putImageData(aoImg, 0, 0);

    const colorTex = new THREE.CanvasTexture(colorC);
    const normalTex = new THREE.CanvasTexture(normalC);
    const roughTex = new THREE.CanvasTexture(roughC);
    const aoTex = new THREE.CanvasTexture(aoC);
    [colorTex, normalTex, roughTex, aoTex].forEach(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
    });
    colorTex.colorSpace = THREE.SRGBColorSpace;
    return { colorTex, normalTex, roughTex, aoTex };
}

// Parchemin — fond crème jauni avec taches d'âge, brûlures de bord,
// écriture manuscrite dense (deux colonnes simulées) et capitales rouges.
export function makeParchmentTexture(size = 512) {
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(99);

    // Fond : dégradé radial crème → ocre → brun aux bords
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.15, size / 2, size / 2, size * 0.75);
    grad.addColorStop(0, "#f3e3b8");
    grad.addColorStop(0.55, "#dcc28a");
    grad.addColorStop(0.85, "#a8854a");
    grad.addColorStop(1, "#6b4a22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Brûlures sur les bords
    for (let i = 0; i < 14; i++) {
        const edge = Math.floor(rand() * 4);
        let bx, by;
        if (edge === 0) { bx = rand() * size; by = rand() * size * 0.08; }
        else if (edge === 1) { bx = size - rand() * size * 0.08; by = rand() * size; }
        else if (edge === 2) { bx = rand() * size; by = size - rand() * size * 0.08; }
        else { bx = rand() * size * 0.08; by = rand() * size; }
        const br = 18 + rand() * 28;
        const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        bg.addColorStop(0, "rgba(60, 30, 10, 0.85)");
        bg.addColorStop(0.6, "rgba(110, 70, 30, 0.5)");
        bg.addColorStop(1, "rgba(110, 70, 30, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    }

    // Taches d'âge brunes
    for (let i = 0; i < 80; i++) {
        const x = rand() * size, y = rand() * size;
        const r = rand() * 25 + 4;
        const a = rand() * 0.22 + 0.05;
        ctx.fillStyle = `rgba(${90 + rand() * 40}, ${55 + rand() * 25}, ${22 + rand() * 18}, ${a})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Petites mouchetures sombres
    for (let i = 0; i < 600; i++) {
        ctx.fillStyle = `rgba(40, 22, 8, ${rand() * 0.3})`;
        ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 1.5, 1 + rand() * 1.5);
    }

    // Lettrine rouge en haut à gauche (carré décoratif)
    const lx = size * 0.13, ly = size * 0.18, ls = size * 0.10;
    ctx.fillStyle = "rgba(120, 25, 18, 0.85)";
    ctx.fillRect(lx, ly, ls, ls);
    ctx.strokeStyle = "rgba(40, 12, 5, 0.95)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(lx, ly, ls, ls);
    // Faux glyphe central
    ctx.fillStyle = "rgba(30, 10, 5, 0.9)";
    ctx.font = `${Math.floor(ls * 0.7)}px serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("E", lx + ls / 2, ly + ls / 2 + 2);

    // Écriture : lignes ondulées de "texte" sur deux colonnes simulées,
    // avec pseudo-mots de longueurs variables.
    const lineColor = "rgba(30, 18, 8, 0.85)";
    const lineH = size * 0.038;
    const startY = size * 0.31;
    const endY = size * 0.92;
    const colMargin = size * 0.13;
    const colGap = size * 0.05;
    const colW = (size - 2 * colMargin - colGap) / 2;

    for (let col = 0; col < 2; col++) {
        const xStart = colMargin + col * (colW + colGap);
        let y2 = startY;
        // La lettrine occupe le haut de la colonne 0
        if (col === 0) y2 = ly + ls + size * 0.025;
        while (y2 < endY) {
            // Texte simulé : suite de petits segments inégaux pour évoquer des mots
            let x2 = xStart;
            const lineEnd = xStart + colW * (0.85 + rand() * 0.15);
            ctx.strokeStyle = lineColor;
            while (x2 < lineEnd) {
                const wordW = 8 + rand() * 26;
                const wordH = lineH * (0.45 + rand() * 0.2);
                ctx.lineWidth = 1.4 + rand() * 0.8;
                ctx.beginPath();
                // Petite ondulation par mot
                for (let s = 0; s < 4; s++) {
                    const sx = x2 + (s / 3) * wordW;
                    const sy = y2 + Math.sin(s * 1.4 + col + rand()) * 1.5;
                    if (s === 0) ctx.moveTo(sx, sy);
                    else ctx.lineTo(sx, sy);
                }
                ctx.stroke();

                // Hampes verticales aléatoires (ascendants/descendants)
                if (rand() < 0.35) {
                    const hx = x2 + rand() * wordW;
                    const up = rand() < 0.6;
                    ctx.beginPath();
                    ctx.moveTo(hx, y2);
                    ctx.lineTo(hx + (rand() - 0.5) * 2, y2 + (up ? -wordH : wordH));
                    ctx.stroke();
                }
                x2 += wordW + 4 + rand() * 4;
            }
            y2 += lineH;
        }
    }

    // Quelques "rubrications" rouges (mots en rouge éparpillés)
    ctx.strokeStyle = "rgba(130, 30, 18, 0.85)";
    for (let i = 0; i < 8; i++) {
        const ry = startY + rand() * (endY - startY);
        const rx = colMargin + rand() * (colW * 0.6);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let s = 0; s < 5; s++) {
            const sx = rx + s * 4;
            const sy = ry + Math.sin(s) * 1.5;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
    }

    // Plis usés : lignes très fines plus claires (effet de relief)
    ctx.strokeStyle = "rgba(255, 230, 180, 0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const sx = rand() * size;
        const sy = rand() * size;
        const ex = sx + (rand() - 0.5) * size * 0.6;
        const ey = sy + (rand() - 0.5) * size * 0.6;
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// Normal map du parchemin : froissures douces (faible amplitude)
export function makeParchmentNormalMap(size = 256) {
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(33);
    ctx.fillStyle = "rgb(128,128,255)";
    ctx.fillRect(0, 0, size, size);

    // Plis : bandes à orientations aléatoires
    for (let i = 0; i < 40; i++) {
        const cx = rand() * size, cy = rand() * size;
        const ang = rand() * Math.PI;
        const len = 30 + rand() * 90;
        const w = 4 + rand() * 8;
        const dx = Math.cos(ang), dy = Math.sin(ang);
        const nx = -dy * 0.6, ny = dx * 0.6; // perpendiculaire
        const r = Math.floor(128 + nx * 90);
        const g = Math.floor(128 + ny * 90);
        ctx.strokeStyle = `rgb(${r},${g},230)`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(cx - dx * len / 2, cy - dy * len / 2);
        ctx.lineTo(cx + dx * len / 2, cy + dy * len / 2);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

// Sprite de flamme — gradient radial transparent
export function makeFlameSpriteTexture(size = 256) {
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const cx = size / 2, cy = size * 0.55;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.45);
    grad.addColorStop(0.0, "rgba(255,255,220,1)");
    grad.addColorStop(0.25, "rgba(255,210,120,0.9)");
    grad.addColorStop(0.55, "rgba(255,140,50,0.6)");
    grad.addColorStop(0.85, "rgba(180,60,20,0.2)");
    grad.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

// =====================================================================
// CASQUE — jeu complet de maps PBR (normal + roughness + metalness +
// displacement + specular) avec ornements structurés (rivets en grille,
// bandes de renfort horizontales/verticales, croix décoratives gravées,
// martelage de fond et griffures). Toutes les cartes dérivent du même
// heightfield → reliefs alignés au pixel près.
// =====================================================================
export function makeHelmetMaps(size = 512) {
    const heightC = createCanvas(size);
    const roughC  = createCanvas(size);
    const metalC  = createCanvas(size);
    const specC   = createCanvas(size);
    const hCtx = heightC.getContext("2d");
    const rCtx = roughC.getContext("2d");
    const mCtx = metalC.getContext("2d");
    const sCtx = specC.getContext("2d");
    const rand = mulberry32(123);

    // Bases : acier moyennement poli, entièrement métallique, spéculaire forte.
    hCtx.fillStyle = "#7a7a7a"; hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#666666"; rCtx.fillRect(0, 0, size, size);
    mCtx.fillStyle = "#f0f0f0"; mCtx.fillRect(0, 0, size, size);
    sCtx.fillStyle = "#cfcfcf"; sCtx.fillRect(0, 0, size, size);

    // ============ FOND : MARTELAGE FORGÉ ============
    // Petites bosses convexes irrégulières — les reliefs majeurs (bandes,
    // rivets, gravures) viendront par-dessus.
    const cell = 22;
    for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
            const cx = x + cell / 2 + (rand() - 0.5) * 5;
            const cy = y + cell / 2 + (rand() - 0.5) * 5;
            const r = cell * 0.42 + rand() * 3;
            const grad = hCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
            grad.addColorStop(0, "#a8a8a8");
            grad.addColorStop(0.7, "#7e7e7e");
            grad.addColorStop(1, "#5a5a5a");
            hCtx.fillStyle = grad;
            hCtx.beginPath(); hCtx.arc(cx, cy, r, 0, Math.PI * 2); hCtx.fill();
        }
    }

    // ============ BANDES DE RENFORT HORIZONTALES ============
    // Trois bandes saillantes (forge soudée) à 25%, 55% et 80% de la hauteur :
    // évoquent les ceintures d'acier qui structurent un grand heaume.
    const bandHeight = 16;
    [0.25, 0.55, 0.80].forEach((yFrac) => {
        const y = yFrac * size;
        // Bande saillante : claire au centre, plus foncée en bordure
        const grad = hCtx.createLinearGradient(0, y - bandHeight / 2, 0, y + bandHeight / 2);
        grad.addColorStop(0, "#7a7a7a");
        grad.addColorStop(0.15, "#c8c8c8");
        grad.addColorStop(0.5, "#e8e8e8");
        grad.addColorStop(0.85, "#c8c8c8");
        grad.addColorStop(1, "#7a7a7a");
        hCtx.fillStyle = grad;
        hCtx.fillRect(0, y - bandHeight / 2, size, bandHeight);

        // Sur la bande : moins rugueux (acier poli par la forge)
        rCtx.fillStyle = "#3a3a3a";
        rCtx.fillRect(0, y - bandHeight / 2 + 2, size, bandHeight - 4);

        // Spéculaire renforcée
        sCtx.fillStyle = "#ffffff";
        sCtx.fillRect(0, y - bandHeight / 2 + 2, size, bandHeight - 4);

        // Métal pur
        mCtx.fillStyle = "#ffffff";
        mCtx.fillRect(0, y - bandHeight / 2 + 1, size, bandHeight - 2);
    });

    // ============ BANDES DE RENFORT VERTICALES ============
    // Deux bandes verticales pour évoquer les "côtes" de renfort axial.
    [0.33, 0.67].forEach((xFrac) => {
        const x = xFrac * size;
        const grad = hCtx.createLinearGradient(x - bandHeight / 2, 0, x + bandHeight / 2, 0);
        grad.addColorStop(0, "#7a7a7a");
        grad.addColorStop(0.15, "#c8c8c8");
        grad.addColorStop(0.5, "#e8e8e8");
        grad.addColorStop(0.85, "#c8c8c8");
        grad.addColorStop(1, "#7a7a7a");
        hCtx.fillStyle = grad;
        hCtx.fillRect(x - bandHeight / 2, 0, bandHeight, size);

        rCtx.fillStyle = "#3a3a3a";
        rCtx.fillRect(x - bandHeight / 2 + 2, 0, bandHeight - 4, size);
        sCtx.fillStyle = "#ffffff";
        sCtx.fillRect(x - bandHeight / 2 + 2, 0, bandHeight - 4, size);
        mCtx.fillStyle = "#ffffff";
        mCtx.fillRect(x - bandHeight / 2 + 1, 0, bandHeight - 2, size);
    });

    // ============ RIVETS EN GRILLE RÉGULIÈRE ============
    // Pose des rivets aux INTERSECTIONS des bandes (points de jonction
    // structurels), comme sur un vrai heaume forgé.
    const rivetXs = [0.33, 0.67].map(f => f * size);
    const rivetYs = [0.25, 0.55, 0.80].map(f => f * size);
    // + rivets supplémentaires sur les bords et au centre des panneaux
    const extraXs = [0.10, 0.50, 0.90].map(f => f * size);
    const extraYs = [0.40, 0.68].map(f => f * size);

    function placeRivet(x, y, r) {
        // Bosse forte
        const hg = hCtx.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r);
        hg.addColorStop(0, "#ffffff");
        hg.addColorStop(0.55, "#c8c8c8");
        hg.addColorStop(1, "#404040");
        hCtx.fillStyle = hg;
        hCtx.beginPath(); hCtx.arc(x, y, r, 0, Math.PI * 2); hCtx.fill();

        // Cerne sombre autour (creux où le rivet rentre dans la plaque)
        hCtx.strokeStyle = "rgba(20, 20, 20, 0.55)";
        hCtx.lineWidth = 1.2;
        hCtx.beginPath(); hCtx.arc(x, y, r + 0.8, 0, Math.PI * 2); hCtx.stroke();

        // Très lisse (rivet poli)
        rCtx.fillStyle = "#1a1a1a";
        rCtx.beginPath(); rCtx.arc(x, y, r, 0, Math.PI * 2); rCtx.fill();

        // Métal pur
        mCtx.fillStyle = "#ffffff";
        mCtx.beginPath(); mCtx.arc(x, y, r, 0, Math.PI * 2); mCtx.fill();

        // Spéculaire max
        sCtx.fillStyle = "#ffffff";
        sCtx.beginPath(); sCtx.arc(x, y, r, 0, Math.PI * 2); sCtx.fill();
    }

    // Rivets aux intersections (gros)
    for (const rx of rivetXs) {
        for (const ry of rivetYs) {
            placeRivet(rx, ry, 6);
        }
    }
    // Rivets le long des bandes verticales (entre les intersections)
    for (const rx of rivetXs) {
        placeRivet(rx, size * 0.10, 4.5);
        placeRivet(rx, size * 0.40, 4.5);
        placeRivet(rx, size * 0.68, 4.5);
        placeRivet(rx, size * 0.92, 4.5);
    }
    // Rivets supplémentaires sur les panneaux (pour densifier)
    for (const ex of extraXs) {
        for (const ey of extraYs) {
            if (rand() > 0.4) placeRivet(ex, ey, 3.5);
        }
    }

    // ============ CROIX DÉCORATIVES GRAVÉES ============
    // Une croix par "panneau" (entre deux bandes verticales et deux
    // bandes horizontales) → motif chrétien typique du heaume.
    function engraveCross(cx, cy, scale) {
        const armLen = 14 * scale;
        const armW = 2.2 * scale;
        // Creux dans le heightfield
        hCtx.fillStyle = "#2a2a2a";
        hCtx.fillRect(cx - armW / 2, cy - armLen, armW, armLen * 2);     // vertical
        hCtx.fillRect(cx - armLen * 0.7, cy - armW / 2, armLen * 1.4, armW); // horizontal
        // Plus rugueux dans le creux
        rCtx.fillStyle = "rgba(255,255,255,0.5)";
        rCtx.fillRect(cx - armW / 2, cy - armLen, armW, armLen * 2);
        rCtx.fillRect(cx - armLen * 0.7, cy - armW / 2, armLen * 1.4, armW);
        // Spéculaire diminuée dans le creux
        sCtx.fillStyle = "rgba(80, 80, 80, 0.7)";
        sCtx.fillRect(cx - armW / 2, cy - armLen, armW, armLen * 2);
        sCtx.fillRect(cx - armLen * 0.7, cy - armW / 2, armLen * 1.4, armW);
    }
    // Une croix dans chaque panneau central
    engraveCross(size * 0.50, size * 0.40, 1.0); // panneau frontal
    engraveCross(size * 0.16, size * 0.40, 0.7); // panneau gauche
    engraveCross(size * 0.84, size * 0.40, 0.7); // panneau droit
    engraveCross(size * 0.50, size * 0.68, 0.8); // panneau bas central

    // ============ GRAVURES DÉCORATIVES LINÉAIRES ============
    // Lignes fines parallèles dans les panneaux (ornement floral
    // stylisé, juste assez pour casser l'uniformité).
    for (const xCenter of [0.16, 0.50, 0.84]) {
        for (const yCenter of [0.40, 0.68]) {
            const cx = xCenter * size;
            const cy = yCenter * size;
            for (let i = 0; i < 4; i++) {
                const angle = (i / 4) * Math.PI;
                const r = 22;
                const x1 = cx + Math.cos(angle) * r * 0.7;
                const y1 = cy + Math.sin(angle) * r * 0.7;
                const x2 = cx + Math.cos(angle + Math.PI) * r * 0.7;
                const y2 = cy + Math.sin(angle + Math.PI) * r * 0.7;
                hCtx.strokeStyle = "rgba(50, 50, 50, 0.5)";
                hCtx.lineWidth = 1.2;
                hCtx.beginPath();
                hCtx.moveTo(x1, y1); hCtx.lineTo(x2, y2);
                hCtx.stroke();
            }
        }
    }

    // ============ GRIFFURES D'USAGE ============
    // Quelques rayures aléatoires (combat) qui passent par-dessus
    // l'ornementation et lui donnent du caractère.
    for (let i = 0; i < 18; i++) {
        const x = rand() * size, y = rand() * size;
        const len = 30 + rand() * 70;
        const ang = rand() * Math.PI;
        const x2 = x + Math.cos(ang) * len;
        const y2 = y + Math.sin(ang) * len;
        const lw = 0.9 + rand() * 1.3;

        hCtx.strokeStyle = "#202020"; hCtx.lineWidth = lw;
        hCtx.beginPath(); hCtx.moveTo(x, y); hCtx.lineTo(x2, y2); hCtx.stroke();

        rCtx.strokeStyle = "#d8d8d8"; rCtx.lineWidth = lw + 0.5;
        rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x2, y2); rCtx.stroke();

        sCtx.strokeStyle = "#808080"; sCtx.lineWidth = lw + 0.5;
        sCtx.beginPath(); sCtx.moveTo(x, y); sCtx.lineTo(x2, y2); sCtx.stroke();
    }

    // ============ NORMAL MAP DÉRIVÉE PAR SOBEL ============
    const normalC = createCanvas(size);
    const nCtx = normalC.getContext("2d");
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 5.0; // un peu plus fort qu'avant pour bien voir le relief
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const xL = (x - 1 + size) % size, xR = (x + 1) % size;
            const yU = (y - 1 + size) % size, yD = (y + 1) % size;
            const hL = hImg[(y * size + xL) * 4] / 255;
            const hR = hImg[(y * size + xR) * 4] / 255;
            const hU = hImg[(yU * size + x) * 4] / 255;
            const hD = hImg[(yD * size + x) * 4] / 255;
            let nx = (hL - hR) * strength;
            let ny = (hU - hD) * strength;
            let nz = 1.0;
            const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
            nx *= inv; ny *= inv; nz *= inv;
            const idx = (y * size + x) * 4;
            nImg.data[idx]     = Math.floor(128 + nx * 127);
            nImg.data[idx + 1] = Math.floor(128 + ny * 127);
            nImg.data[idx + 2] = Math.floor(128 + nz * 127);
            nImg.data[idx + 3] = 255;
        }
    }
    nCtx.putImageData(nImg, 0, 0);

    const normalMap       = new THREE.CanvasTexture(normalC);
    const roughnessMap    = new THREE.CanvasTexture(roughC);
    const metalnessMap    = new THREE.CanvasTexture(metalC);
    const displacementMap = new THREE.CanvasTexture(heightC);
    const specularMap     = new THREE.CanvasTexture(specC);

    [normalMap, roughnessMap, metalnessMap, displacementMap, specularMap].forEach(t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
    });

    return { normalMap, roughnessMap, metalnessMap, displacementMap, specularMap };
}

// =====================================================================
// CASQUE — color map procédurale ALIGNÉE sur les ornements de
// makeHelmetMaps : bandes claires (acier poli), panneaux sombres,
// croix sombres dans les creux, rivets clairs, patine de rouille.
// =====================================================================
export function makeHelmetColorMap(size = 512) {
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(89);

    // Acier sombre de base (panneaux)
    const baseGrad = ctx.createLinearGradient(0, 0, 0, size);
    baseGrad.addColorStop(0, "#5a5560");
    baseGrad.addColorStop(0.5, "#4a4650");
    baseGrad.addColorStop(1, "#3a3640");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // ============ BANDES DE RENFORT — métal plus clair ============
    // Mêmes positions que dans makeHelmetMaps
    const bandHeight = 16;
    [0.25, 0.55, 0.80].forEach((yFrac) => {
        const y = yFrac * size;
        const grad = ctx.createLinearGradient(0, y - bandHeight / 2, 0, y + bandHeight / 2);
        grad.addColorStop(0, "rgba(80, 78, 88, 0)");
        grad.addColorStop(0.3, "rgba(150, 145, 158, 0.8)");
        grad.addColorStop(0.5, "rgba(180, 175, 188, 0.95)");
        grad.addColorStop(0.7, "rgba(150, 145, 158, 0.8)");
        grad.addColorStop(1, "rgba(80, 78, 88, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, y - bandHeight / 2, size, bandHeight);
    });
    [0.33, 0.67].forEach((xFrac) => {
        const x = xFrac * size;
        const grad = ctx.createLinearGradient(x - bandHeight / 2, 0, x + bandHeight / 2, 0);
        grad.addColorStop(0, "rgba(80, 78, 88, 0)");
        grad.addColorStop(0.3, "rgba(150, 145, 158, 0.8)");
        grad.addColorStop(0.5, "rgba(180, 175, 188, 0.95)");
        grad.addColorStop(0.7, "rgba(150, 145, 158, 0.8)");
        grad.addColorStop(1, "rgba(80, 78, 88, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - bandHeight / 2, 0, bandHeight, size);
    });

    // ============ RIVETS CLAIRS aux intersections ============
    function lightRivet(x, y, r) {
        const grd = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r);
        grd.addColorStop(0, "rgba(220, 215, 225, 0.95)");
        grd.addColorStop(0.5, "rgba(170, 165, 175, 0.7)");
        grd.addColorStop(1, "rgba(60, 55, 65, 0.4)");
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const rivetXs = [0.33, 0.67].map(f => f * size);
    const rivetYs = [0.25, 0.55, 0.80].map(f => f * size);
    for (const rx of rivetXs) {
        for (const ry of rivetYs) lightRivet(rx, ry, 6);
    }
    for (const rx of rivetXs) {
        lightRivet(rx, size * 0.10, 4.5);
        lightRivet(rx, size * 0.40, 4.5);
        lightRivet(rx, size * 0.68, 4.5);
        lightRivet(rx, size * 0.92, 4.5);
    }

    // ============ CROIX SOMBRES (creux) ============
    function darkCross(cx, cy, scale) {
        const armLen = 14 * scale;
        const armW = 2.2 * scale;
        ctx.fillStyle = "rgba(15, 10, 8, 0.85)";
        ctx.fillRect(cx - armW / 2, cy - armLen, armW, armLen * 2);
        ctx.fillRect(cx - armLen * 0.7, cy - armW / 2, armLen * 1.4, armW);
    }
    darkCross(size * 0.50, size * 0.40, 1.0);
    darkCross(size * 0.16, size * 0.40, 0.7);
    darkCross(size * 0.84, size * 0.40, 0.7);
    darkCross(size * 0.50, size * 0.68, 0.8);

    // ============ PATINE DE ROUILLE (taches d'oxydation) ============
    for (let i = 0; i < 22; i++) {
        const x = rand() * size, y = rand() * size;
        const r = 18 + rand() * 40;
        const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(110, 55, 25, ${0.35 + rand() * 0.3})`);
        grd.addColorStop(0.6, `rgba(70, 40, 20, ${0.18 + rand() * 0.2})`);
        grd.addColorStop(1, `rgba(70, 40, 20, 0)`);
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Salissures sombres (suie, poussière)
    for (let i = 0; i < 30; i++) {
        const x = rand() * size, y = rand() * size;
        const r = 8 + rand() * 22;
        const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, `rgba(15, 10, 8, ${0.3 + rand() * 0.3})`);
        grd.addColorStop(1, `rgba(15, 10, 8, 0)`);
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Mouchetures de granulation
    for (let i = 0; i < 1500; i++) {
        const a = rand() * 0.25;
        const dark = rand() > 0.5;
        ctx.fillStyle = dark ? `rgba(0,0,0,${a})` : `rgba(220,210,200,${a * 0.6})`;
        ctx.fillRect(rand() * size, rand() * size, 1, 1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

// =====================================================================
// SOL — dalles de pierre sombres usées (color + normal + roughness)
// =====================================================================
export function makeFloorSet(size = 512) {
    const cC = createCanvas(size);
    const hC = createCanvas(size);
    const rC = createCanvas(size);
    const cCtx = cC.getContext("2d");
    const hCtx = hC.getContext("2d");
    const rCtx = rC.getContext("2d");
    const rand = mulberry32(217);

    cCtx.fillStyle = "#0a0805"; cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#000000"; hCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = "#e0e0e0"; rCtx.fillRect(0, 0, size, size);

    // Dalles carrées 4×4 avec décalage en quinconce
    const tilesPerSide = 4;
    const t = size / tilesPerSide;
    for (let row = 0; row < tilesPerSide; row++) {
        const offset = (row % 2) * t * 0.5;
        for (let col = -1; col < tilesPerSide + 1; col++) {
            const x = col * t + offset + 4;
            const y = row * t + 4;
            const w = t - 8 + (rand() - 0.5) * 4;
            const h = t - 8 + (rand() - 0.5) * 4;
            if (x + w < 0 || x > size) continue;

            // Couleur : gris sombre avec variations chaudes
            const tone = 30 + Math.floor(rand() * 25);
            cCtx.fillStyle = `rgb(${tone + 8}, ${tone + 4}, ${tone})`;
            cCtx.fillRect(x, y, w, h);

            // Heightfield : dalle bombée légèrement
            const grad = hCtx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.7);
            grad.addColorStop(0, `rgb(${180 + Math.floor(rand() * 30)},${180 + Math.floor(rand() * 30)},${180 + Math.floor(rand() * 30)})`);
            grad.addColorStop(0.85, "#707070");
            grad.addColorStop(1, "#101010");
            hCtx.fillStyle = grad;
            hCtx.fillRect(x, y, w, h);

            // Roughness — dalles usées au centre, plus rugueuses sur les bords
            rCtx.fillStyle = `rgb(${130 + Math.floor(rand() * 40)},${130 + Math.floor(rand() * 40)},${130 + Math.floor(rand() * 40)})`;
            rCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

            // Pittings sombres sur la couleur
            for (let i = 0; i < 30; i++) {
                const px = x + rand() * w, py = y + rand() * h;
                const rr = rand() * 2 + 0.5;
                cCtx.fillStyle = `rgba(0,0,0,${0.2 + rand() * 0.3})`;
                cCtx.beginPath(); cCtx.arc(px, py, rr, 0, Math.PI * 2); cCtx.fill();
            }
        }
    }

    // Granulation
    const grainImg = hCtx.getImageData(0, 0, size, size);
    for (let i = 0; i < grainImg.data.length; i += 4) {
        const n = (rand() - 0.5) * 14;
        grainImg.data[i]     = Math.max(0, Math.min(255, grainImg.data[i]     + n));
        grainImg.data[i + 1] = Math.max(0, Math.min(255, grainImg.data[i + 1] + n));
        grainImg.data[i + 2] = Math.max(0, Math.min(255, grainImg.data[i + 2] + n));
    }
    hCtx.putImageData(grainImg, 0, 0);

    // Normal map dérivée
    const nC = createCanvas(size);
    const nCtx = nC.getContext("2d");
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 4.0;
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

// =====================================================================
// BOUGIE — normal map de coulures de cire très marquées
// =====================================================================
export function makeCandleNormalMap(size = 512) {
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(57);

    ctx.fillStyle = "rgb(128,128,255)";
    ctx.fillRect(0, 0, size, size);

    // 18 coulures bien séparées sur le tour de la bougie
    const drips = 18;
    for (let i = 0; i < drips; i++) {
        const cx = (i / drips) * size + (rand() - 0.5) * (size / drips) * 0.7;
        const startY = rand() * size * 0.15;
        const length = size * (0.35 + rand() * 0.6);
        const w = 8 + rand() * 18;

        // Corps de la coulure
        for (let y = startY; y < startY + length; y++) {
            const wobble = Math.sin(y * 0.08 + i) * 2.5;
            const localCx = cx + wobble;
            const ww = w * (1 - (y - startY) / length * 0.3);
            for (let dx = -ww; dx <= ww; dx++) {
                const t = dx / ww;
                // Profil cylindrique : nx = sin(angle de la surface)
                const nx = Math.sin(t * Math.PI / 2);
                const r = Math.floor(128 + nx * 110);
                const g = 128;
                const b = Math.floor(255 - Math.abs(nx) * 60);
                ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
                ctx.fillRect(localCx + dx, y, 1, 1);
            }
        }
        // Goutte arrondie en bas
        const dropY = startY + length;
        const dropR = w * 1.1;
        const dropX = cx + Math.sin((dropY) * 0.08 + i) * 2.5;
        for (let py = -dropR; py <= dropR; py++) {
            for (let px = -dropR; px <= dropR; px++) {
                const d = Math.sqrt(px * px + py * py);
                if (d > dropR) continue;
                const nx = px / dropR, ny = py / dropR;
                const r = Math.floor(128 + nx * 100);
                const g = Math.floor(128 + ny * 100);
                const b = Math.floor(255 - (Math.abs(nx) + Math.abs(ny)) * 50);
                ctx.fillStyle = `rgb(${r},${g},${b})`;
                ctx.fillRect(dropX + px, dropY + py, 1, 1);
            }
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

// Skybox cubeTexture — six faces avec gradient crépusculaire chaud
// (ciel un peu plus clair, sol noir profond) + petites étoiles parsemées
// sur les faces hautes pour casser l'uniformité.
export function makeSkyboxCubeTexture(size = 256) {
    const rand = mulberry32(311);

    function face(topColor, bottomColor, withStars) {
        const c = createCanvas(size);
        const g = c.getContext("2d");
        const grad = g.createLinearGradient(0, 0, 0, size);
        grad.addColorStop(0, topColor);
        grad.addColorStop(1, bottomColor);
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        if (withStars) {
            for (let i = 0; i < 20; i++) {
                const a = 0.3 + rand() * 0.5;
                g.fillStyle = `rgba(220, 200, 170, ${a})`;
                g.fillRect(rand() * size, rand() * (size * 0.6), 1, 1);
            }
        }
        return c;
    }

    // px / nx : côtés — transition crépuscule
    // py : haut — sombre étoilé
    // ny : bas — quasi noir
    // pz / nz : avant/arrière — transition douce
    const sideWarm = face("#2a1f17", "#0d0a07", false);
    const sideCold = face("#1a1722", "#0a0a0d", false);
    const top = face("#0e0b18", "#1a1410", true);
    const bottom = face("#050402", "#020100", false);
    const front = face("#221710", "#0a0805", false);
    const back = face("#1a1218", "#0a0506", false);

    const cubeTex = new THREE.CubeTexture([sideWarm, sideCold, top, bottom, front, back]);
    cubeTex.needsUpdate = true;
    cubeTex.colorSpace = THREE.SRGBColorSpace;
    return cubeTex;
}

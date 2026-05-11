"use strict";

import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { normalizeObject, placeObjectOnSurface } from "./utils.js";
import { makeHelmetMaps, makeHelmetColorMap } from "./proceduralTextures.js";

export function loadHelmet(scene, envMap) {
    const loader = new OBJLoader();
    loader.load(
        "object3D/casque_threejs.obj",
        (helmet) => {
            const maps = makeHelmetMaps(512);
            const colorMap = makeHelmetColorMap(512);
            // Tile réduit (1.5 vs 3 avant) pour que les rivets, bandes
            // de renfort et croix décoratives soient assez gros pour
            // être lus sur la surface du casque.
            const tile = 1.5;
            [maps.normalMap, maps.roughnessMap, maps.metalnessMap,
             maps.displacementMap, maps.specularMap, colorMap]
                .forEach(t => t.repeat.set(tile, tile));

            helmet.traverse((child) => {
                if (child.isMesh) {
                    // Lissage : on fusionne uniquement les sommets coïncidents
                    // (tolerance 1e-4 — l'OBJ est dans [-1, 1] donc 0.05
                    // collapserait des sommets distincts et créerait des
                    // crêtes/trous), puis on recalcule des normales lissées
                    // → shading continu sur tout le heaume.
                    let geom = child.geometry;
                    if (!geom.attributes.uv) {
                        generateSphericalUVs(geom);
                    }
                    geom = mergeVertices(geom, 1e-4);
                    geom.computeVertexNormals();
                    child.geometry = geom;

                    // MeshPhysicalMaterial pour avoir specularIntensityMap
                    // en plus du combo metalness/roughness PBR standard.
                    // Tint chaud appliqué via material.color (multiplie le
                    // colorMap) → l'acier prend la patine cuivrée du
                    // tableau de référence sans modifier la texture.
                    child.material = new THREE.MeshPhysicalMaterial({
                        color: 0xb89878,
                        map: colorMap,
                        metalness: 1.0,
                        roughness: 1.0,
                        metalnessMap: maps.metalnessMap,
                        roughnessMap: maps.roughnessMap,
                        normalMap: maps.normalMap,
                        // Normale plus marquée — relief des bandes et rivets
                        normalScale: new THREE.Vector2(1.8, 1.8),
                        displacementMap: maps.displacementMap,
                        // Displacement modéré : on cherche à faire ressortir
                        // les bandes de renfort sans créer de pics aux
                        // coutures UV (la projection sphérique génère un
                        // pôle où les vertices se serrent — un displacement
                        // trop fort crée des crêtes pointues à cet endroit).
                        displacementScale: 0.025,
                        displacementBias: -0.012,
                        specularIntensity: 1.0,
                        specularIntensityMap: maps.specularMap,
                        envMap: envMap || null,
                        envMapIntensity: 1.6,
                        flatShading: false
                    });
                    child.material.needsUpdate = true;
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });

            normalizeObject(helmet, 3.4);
            // Léger angle vers la caméra, comme dans le tableau —
            // la fente du heaume regarde vers l'avant-gauche.
            helmet.rotation.set(-0.10, -0.40, -0.05);
            // Casque posé sur le parchemin, centre légèrement à droite.
            placeObjectOnSurface(helmet, 0.55, -1.85, 5.1);

            scene.add(helmet);

      
        },
        undefined,
        (error) => {
            console.error("Erreur de chargement du casque:", error);
        }
    );
}

// Ajoute des ornements bronze (bande + rivets) autour du heaume.
function addHelmetOrnaments(scene, helmet, envMap) {
    // Force la mise à jour des matrices monde pour que setFromObject
    // retourne le bbox final transformé.
    helmet.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(helmet);
    const size = bbox.getSize(new THREE.Vector3());
    const center = bbox.getCenter(new THREE.Vector3());
    // Rayon : un peu moins que la moitié de la dimension horizontale
    // pour épouser le heaume sans flotter ; hauteur sous la fente.
    const r = Math.max(size.x, size.z) * 0.51;
    const yBand = bbox.min.y + size.y * 0.62;

    // Anneau bronze (Torus mince)
    const band = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.045, 14, 96),
        new THREE.MeshStandardMaterial({
            color: 0x8a6028,
            metalness: 0.9,
            roughness: 0.45,
            envMap: envMap || null,
            envMapIntensity: 1.0
        })
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(center.x, yBand, center.z);
    band.castShadow = true;
    band.receiveShadow = true;
    scene.add(band);

    // Petits rivets bronze régulièrement espacés autour de la bande
    const rivetCount = 18;
    for (let i = 0; i < rivetCount; i++) {
        const ang = (i / rivetCount) * Math.PI * 2;
        const rivet = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 12, 8),
            new THREE.MeshStandardMaterial({
                color: 0xa07238,
                metalness: 0.95,
                roughness: 0.30,
                envMap: envMap || null,
                envMapIntensity: 1.4
            })
        );
        rivet.position.set(
            center.x + Math.cos(ang) * r,
            yBand,
            center.z + Math.sin(ang) * r
        );
        rivet.castShadow = false; // détails fins → ombres dures évitées
        scene.add(rivet);
    }
}

// Projection sphérique des UVs depuis la position de chaque vertex.
function generateSphericalUVs(geom) {
    const pos = geom.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).normalize();
        uvs[i * 2] = 0.5 + Math.atan2(v.z, v.x) / (2 * Math.PI);
        uvs[i * 2 + 1] = 0.5 - Math.asin(v.y) / Math.PI;
    }
    geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

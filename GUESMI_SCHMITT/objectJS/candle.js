"use strict";

import * as THREE from "three";
import { placeObjectOnSurface } from "./utils.js";

export function addCandleLight(scene) {
    const candleGroup = new THREE.Group();

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.28, 0.35, 24),
        new THREE.MeshStandardMaterial({ color: 0x2d2219, roughness: 0.85 })
    );
    base.position.y = 0.175;

    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 1.35, 24),
        new THREE.MeshStandardMaterial({ color: 0xdfcfb0, roughness: 0.7 })
    );
    body.position.y = 1.02;

    candleGroup.add(base, body);

    // Taille de la bougie
    const initialBounds = new THREE.Box3().setFromObject(candleGroup);
    const currentHeight = initialBounds.getSize(new THREE.Vector3()).y || 1;
    const targetHeight = 3.0;
    candleGroup.scale.y = targetHeight / currentHeight;

    placeObjectOnSurface(candleGroup, -3.6, -2.95, 5.03);

    const candleBounds = new THREE.Box3().setFromObject(candleGroup);

    const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffc35c })
    );
    flame.position.set(-3.6, candleBounds.max.y + 0.12, -2.95);

    const pointLight = new THREE.PointLight(0xffb14f, 18, 15, 1.4);
    pointLight.position.copy(flame.position);

    scene.add(candleGroup, flame, pointLight);

    return candleGroup;
}
"use strict";

import * as THREE from "three";

// Ajoute les éléments de décor sur la table
export function addTableProps(scene) {
    const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(7.8, 5.4, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0xcbbca1, roughness: 0.95, side: THREE.DoubleSide })
    );
    cloth.rotation.x = -Math.PI * 0.5;
    cloth.rotation.z = 0.85;
    cloth.position.set(-0.8, 5.03, -1.2);
    scene.add(cloth);

    const rolledPaper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 2.6, 24),
        new THREE.MeshStandardMaterial({ color: 0x5b2c28, roughness: 0.75 })
    );
    rolledPaper.rotation.set(0.15, -0.08, 1.18);
    rolledPaper.position.set(4.2, 5.08, -1.45);
    scene.add(rolledPaper);
}

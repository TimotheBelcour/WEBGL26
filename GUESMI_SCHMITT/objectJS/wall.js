"use strict";

import * as THREE from "three";

// Ajoute le mur de fond à la scène
export function addWall(scene) {
	const wall = new THREE.Mesh(
		new THREE.PlaneGeometry(22, 18),
		new THREE.MeshStandardMaterial({ color: 0x4d3a2d, roughness: 0.95, metalness: 0.0 })
	);
	wall.position.set(0, 10, -6);
	scene.add(wall);

	return wall;
}

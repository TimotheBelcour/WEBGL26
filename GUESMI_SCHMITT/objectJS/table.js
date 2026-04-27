"use strict";

import * as THREE from "three";

// Ajoute la table au centre de la scène
export function addTable(scene) {
	const normalMap = new THREE.TextureLoader().load("textures/NormalMap2.png");
	normalMap.wrapS = THREE.RepeatWrapping;
	normalMap.wrapT = THREE.RepeatWrapping;
	normalMap.repeat.set(2, 1);

	const table = new THREE.Mesh(
		new THREE.BoxGeometry(20, 1, 6),
		new THREE.MeshStandardMaterial({
			color: 0x4f3424,
			normalMap,
			roughness: 0.8,
			metalness: 0.05
		})
	);
	table.position.set(0, 4.5, -2);
	scene.add(table);

	return table;
}

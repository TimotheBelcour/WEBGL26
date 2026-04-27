"use strict";

import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { normalizeObject, placeObjectOnSurface } from "./utils.js";

export function loadHelmet(scene) {
	const loader = new OBJLoader();
	loader.load(
		"object3D/casque_threejs.obj",
		(helmet) => {
			helmet.traverse((child) => {
				if (child.isMesh) {
					child.material = new THREE.MeshStandardMaterial({
						color: 0x6a6a72,
						roughness: 0.45,
						metalness: 0.85,
						side: THREE.DoubleSide
					});
					child.castShadow = true;
					child.receiveShadow = true;
				}
			});

			normalizeObject(helmet, 3.9);

			helmet.rotation.set(-0.33, -0.25, -0.15);
			placeObjectOnSurface(helmet, 0.95, -2.45, 4.58);
			helmet.position.y -= 0.58;
			scene.add(helmet);
		},
		undefined,
		(error) => {
			console.error("Erreur de chargement du casque:", error);
		}
	);
}

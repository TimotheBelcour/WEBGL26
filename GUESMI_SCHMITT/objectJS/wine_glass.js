"use strict";

import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { normalizeObject, placeObjectOnSurface } from "./utils.js";

// Charge et ajoute le verre à vin à la scène
export function loadWineGlass(scene) {
	const loader = new OBJLoader();
	loader.load(
		"object3D/wine_glass2.obj",
		(glass) => {
			glass.traverse((child) => {
				if (child.isMesh) {
					child.material = new THREE.MeshPhongMaterial({
						color: 0xffffff,
						shininess: 95,
						transparent: true,
						opacity: 0.38,
						side: THREE.DoubleSide
					});
					child.castShadow = true;
					child.receiveShadow = true;
				}
			});

			normalizeObject(glass, 2.0);

			glass.rotation.y = -0.22;
			placeObjectOnSurface(glass, -7.8, -1.05, 5.03);
			scene.add(glass);
		},
		undefined,
		(error) => {
			console.error("Erreur de chargement du verre:", error);
		}
	);
}

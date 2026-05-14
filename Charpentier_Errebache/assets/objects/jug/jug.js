import * as THREE from 'three';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function createJug(
    scene,
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0 }
) {

    loader.load(
        './assets/objects/jug/SM_jug.glb',

        function (gltf) {

            const jug = gltf.scene;

            jug.scale.set(0.3, 0.3, 0.3);

            jug.position.set(
                position.x,
                position.y,
                position.z
            );

            jug.rotation.set(
                rotation.x,
                rotation.y,
                rotation.z
            );

            jug.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;

                    if (child.material.name === 'Blue') {
                        child.material = new THREE.MeshStandardMaterial({
                            color: 0x5da9ff,
                            roughness: 0.2,
                            metalness: 0.5
                        });
                    }

                    if (child.material.name === 'Brown') {
                        child.material = new THREE.MeshStandardMaterial({
                            color: 0xb07a50,
                            roughness: 0.2,
                            metalness: 0.5
                        });
                    }
                }
            });


            scene.add(jug);
        }
    );
}
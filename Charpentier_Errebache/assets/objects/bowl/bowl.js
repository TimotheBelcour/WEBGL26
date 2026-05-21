import * as THREE from 'three';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function createBowl(
    scene,
    position = { x: 0, y: 0, z: 0 },
    rotation = { x: 0, y: 0, z: 0 }
) {

    loader.load(
        './assets/objects/bowl/SM_bowl.glb',

        function (gltf) {

            const bowl = gltf.scene;

            bowl.scale.set(0.5, 0.5, 0.5)

            bowl.position.set(
                position.x,
                position.y,
                position.z
            );

            bowl.rotation.set(
                rotation.x,
                rotation.y,
                rotation.z
            );

            bowl.traverse((child) => {

                if (child.isMesh) {

                    child.castShadow = true;
                    child.receiveShadow = true;

                    child.material =
                        new THREE.MeshPhysicalMaterial({

                            color: 0xd6d6d6,

                            transparent: true,
                            opacity: 1,

                            transmission: 0.9,

                            roughness: 0.4,

                            metalness: 0.2
                        });
                }
            });

            scene.add(bowl);
        }
    );
}